-- Phase 17A.16 + 17A.16C: Complete Dual-Mode Cloud Jaap Storage (Anonymous Guest + Registered)
-- Forward-only migration: preserves existing tables, owner data, and prior RPC signatures
-- while enforcing durable batch idempotency (`public.jaap_sync_batches`), zero per-chant rows,
-- strict anonymous-vs-registered JWT boundaries, and race-safe guest transfers.

-- 1. Extend public.jaap_stats with compact synchronization metadata.
alter table public.jaap_stats
  add column if not exists last_synced_at timestamptz,
  add column if not exists sync_version bigint not null default 0,
  add column if not exists recent_sync_ids uuid[] not null default '{}',
  add column if not exists is_anonymous_owner boolean not null default false;

-- 2. Authoritative durable batch idempotency ledger (IDEMP-01 remediation).
--    Guarantees at-most-once batch aggregation regardless of retry delay or subsequent batch volume.
create table if not exists public.jaap_sync_batches (
  user_id uuid not null references auth.users(id) on delete cascade,
  batch_id uuid not null,
  delta integer not null check (delta between 1 and 10000),
  jaap_date date not null,
  processed_at timestamptz not null default now(),
  primary key (user_id, batch_id)
);

create index if not exists jaap_sync_batches_user_processed_idx
  on public.jaap_sync_batches(user_id, processed_at desc);

alter table public.jaap_sync_batches enable row level security;

drop policy if exists "jaap_sync_batches_select_own" on public.jaap_sync_batches;
create policy "jaap_sync_batches_select_own"
  on public.jaap_sync_batches
  for select to authenticated
  using (auth.uid() = user_id);

-- 3. Extend public.guest_jaap_imports for source-tracked guest-to-registered transfers.
alter table public.guest_jaap_imports
  add column if not exists source_guest_user_id uuid,
  add column if not exists resolution_strategy text not null default 'merge'
    check (resolution_strategy in ('merge', 'keep_account'));

create unique index if not exists guest_imports_source_guest_unique
  on public.guest_jaap_imports(source_guest_user_id)
  where source_guest_user_id is not null;

-- 4. Update auth signup trigger to track anonymous vs registered ownership metadata.
create or replace function public.handle_new_ram_jyoti_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles(user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (user_id) do nothing;

  insert into public.jaap_stats(user_id, is_anonymous_owner)
  values (new.id, coalesce(new.is_anonymous, false))
  on conflict (user_id) do update
    set is_anonymous_owner = coalesce(new.is_anonymous, false);

  return new;
end;
$$;

revoke all on function public.handle_new_ram_jyoti_user() from public, anon, authenticated;

-- 5. Align public global totals with privacy wording: exclude ephemeral anonymous guest rows (SQL-01).
create or replace function public.get_global_jaap_totals()
returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'total_jaap', coalesce((
      select sum(s.total_jaap)
      from public.jaap_stats s
      where coalesce(s.is_anonymous_owner, false) = false
    ), 0),
    'total_mala', coalesce((
      select sum(s.total_mala)
      from public.jaap_stats s
      where coalesce(s.is_anonymous_owner, false) = false
    ), 0),
    'total_jyoti', coalesce((
      select sum(s.total_jyoti)
      from public.jaap_stats s
      where coalesce(s.is_anonymous_owner, false) = false
    ), 0),
    'today_jaap', coalesce((
      select sum(d.jaap_count)
      from public.daily_jaap_stats d
      join public.jaap_stats s on s.user_id = d.user_id
      where d.jaap_date = (now() at time zone 'Asia/Kolkata')::date
        and coalesce(s.is_anonymous_owner, false) = false
    ), 0),
    'participants', coalesce((
      select count(*)
      from public.jaap_stats s
      where s.total_jaap > 0
        and coalesce(s.is_anonymous_owner, false) = false
    ), 0)
  );
$$;

revoke all on function public.get_global_jaap_totals() from public;
grant execute on function public.get_global_jaap_totals() to anon, authenticated;

-- 6. Compact idempotent batch Jaap sync RPC (no per-chant rows in jaap_events).
--    Usable by both anonymous guest sessions and registered accounts (`auth.uid()`).
--    Authoritative duplicate prevention is enforced by public.jaap_sync_batches(user_id, batch_id).
create or replace function public.record_jaap_batch(
  p_batch_id uuid,
  p_delta integer default 1,
  p_jaap_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_is_anon boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_target_date date;
  v_stats public.jaap_stats%rowtype;
  v_inserted_batch_id uuid;
  v_prev_mala bigint;
  v_combined integer;
  v_completed_malas integer;
  v_next_current integer;
  v_target_date_jaap bigint := 0;
  v_today_jaap bigint := 0;
  v_synced_at timestamptz := now();
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;
  if p_batch_id is null then
    raise exception 'Batch ID is required';
  end if;
  if p_delta is null or p_delta < 1 or p_delta > 10000 then
    raise exception 'Invalid Jaap delta';
  end if;

  v_target_date := coalesce(p_jaap_date, v_today);
  if v_target_date > (v_today + 1) or v_target_date < (v_today - 365) then
    raise exception 'Invalid Jaap sync date window';
  end if;

  insert into public.jaap_stats(user_id, is_anonymous_owner)
  values (v_user, v_is_anon)
  on conflict (user_id) do nothing;

  select * into v_stats from public.jaap_stats where user_id = v_user for update;

  -- Authoritative durable idempotency ledger insert (atomic with row lock).
  insert into public.jaap_sync_batches(user_id, batch_id, delta, jaap_date, processed_at)
  values (v_user, p_batch_id, p_delta, v_target_date, v_synced_at)
  on conflict (user_id, batch_id) do nothing
  returning batch_id into v_inserted_batch_id;

  if v_inserted_batch_id is null then
    select coalesce(jaap_count, 0) into v_target_date_jaap
    from public.daily_jaap_stats
    where user_id = v_user and jaap_date = v_target_date;

    select coalesce(jaap_count, 0) into v_today_jaap
    from public.daily_jaap_stats
    where user_id = v_user and jaap_date = v_today;

    return jsonb_build_object(
      'duplicate', true,
      'mala_completed', false,
      'malas_completed_count', 0,
      'total_jaap', v_stats.total_jaap,
      'total_mala', v_stats.total_mala,
      'current_mala_count', v_stats.current_mala_count,
      'total_jyoti', v_stats.total_jyoti,
      'sync_version', v_stats.sync_version,
      'last_synced_at', v_stats.last_synced_at,
      'jaap_date', v_target_date,
      'target_date_jaap', coalesce(v_target_date_jaap, 0),
      'today_date', v_today,
      'today_jaap', coalesce(v_today_jaap, 0)
    );
  end if;

  v_prev_mala := v_stats.total_mala;
  v_combined := v_stats.current_mala_count + p_delta;
  v_completed_malas := v_combined / 108;
  v_next_current := v_combined % 108;

  update public.jaap_stats
  set total_jaap = total_jaap + p_delta,
      total_mala = total_mala + v_completed_malas,
      current_mala_count = v_next_current,
      total_jyoti = total_jyoti + v_completed_malas,
      sync_version = sync_version + 1,
      last_synced_at = v_synced_at,
      updated_at = v_synced_at,
      is_anonymous_owner = v_is_anon,
      recent_sync_ids = (array[p_batch_id] || coalesce(recent_sync_ids, '{}'))[1:128]
  where user_id = v_user
  returning * into v_stats;

  insert into public.daily_jaap_stats(user_id, jaap_date, jaap_count, updated_at)
  values (v_user, v_target_date, p_delta, v_synced_at)
  on conflict (user_id, jaap_date)
  do update set jaap_count = public.daily_jaap_stats.jaap_count + excluded.jaap_count,
                updated_at = v_synced_at
  returning jaap_count into v_target_date_jaap;

  if v_target_date = v_today then
    v_today_jaap := v_target_date_jaap;
  else
    select coalesce(jaap_count, 0) into v_today_jaap
    from public.daily_jaap_stats
    where user_id = v_user and jaap_date = v_today;
  end if;

  if v_completed_malas > 0 then
    insert into public.mala_completions(user_id, completion_number, jaap_count, completed_at)
    select v_user, gs, 108, v_synced_at
    from generate_series(v_prev_mala + 1, v_stats.total_mala) as gs
    on conflict (user_id, completion_number) do nothing;
  end if;

  return jsonb_build_object(
    'duplicate', false,
    'mala_completed', v_completed_malas > 0,
    'malas_completed_count', v_completed_malas,
    'total_jaap', v_stats.total_jaap,
    'total_mala', v_stats.total_mala,
    'current_mala_count', v_stats.current_mala_count,
    'total_jyoti', v_stats.total_jyoti,
    'sync_version', v_stats.sync_version,
    'last_synced_at', v_stats.last_synced_at,
    'jaap_date', v_target_date,
    'target_date_jaap', coalesce(v_target_date_jaap, 0),
    'today_date', v_today,
    'today_jaap', coalesce(v_today_jaap, 0)
  );
end;
$$;

revoke all on function public.record_jaap_batch(uuid, integer, date) from public, anon;
grant execute on function public.record_jaap_batch(uuid, integer, date) to authenticated;

-- 7. Update record_one_jaap(uuid) to delegate to compact batch storage (zero per-chant rows).
create or replace function public.record_one_jaap(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  return public.record_jaap_batch(p_request_id, 1, null);
end;
$$;

revoke all on function public.record_one_jaap(uuid) from public, anon;
grant execute on function public.record_one_jaap(uuid) to authenticated;

-- 8. Update reset_current_mala() to advance sync_version and last_synced_at.
create or replace function public.reset_current_mala()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_is_anon boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_stats public.jaap_stats%rowtype;
  v_now timestamptz := now();
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;

  insert into public.jaap_stats(user_id, is_anonymous_owner)
  values (v_user, v_is_anon)
  on conflict (user_id) do nothing;

  update public.jaap_stats
  set current_mala_count = 0,
      sync_version = sync_version + 1,
      last_synced_at = v_now,
      updated_at = v_now,
      is_anonymous_owner = v_is_anon
  where user_id = v_user
  returning * into v_stats;

  return jsonb_build_object(
    'total_jaap', v_stats.total_jaap,
    'total_mala', v_stats.total_mala,
    'current_mala_count', v_stats.current_mala_count,
    'total_jyoti', v_stats.total_jyoti,
    'sync_version', v_stats.sync_version,
    'last_synced_at', v_stats.last_synced_at
  );
end;
$$;

revoke all on function public.reset_current_mala() from public, anon;
grant execute on function public.reset_current_mala() to authenticated;

-- 9. Harden import_guest_jaap_snapshot(uuid, jsonb) (SQL-01 + SQL-02):
--    - Preserves PG17 jsonb_object_keys() count AND strict POSIX date regex ^[0-9]{4}-[0-9]{2}-[0-9]{2}$.
--    - Enforces (v_mala * 108 + v_current) <= v_total invariant.
--    - Limits anonymous users to a single one-time initial device-seed import while preserving
--      idempotent retries of the same migration UUID; updates sync_version and last_synced_at.
create or replace function public.import_guest_jaap_snapshot(
  p_migration_id uuid,
  p_snapshot jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_is_anon boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_total bigint;
  v_mala bigint;
  v_jyoti bigint;
  v_current integer;
  v_daily jsonb;
  v_day record;
  v_existing public.jaap_stats%rowtype;
  v_combined integer;
  v_extra_malas integer;
  v_prev_mala bigint;
  v_imported_id uuid;
  v_now timestamptz := now();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_migration_id is null then raise exception 'Migration ID is required'; end if;
  if jsonb_typeof(p_snapshot) <> 'object' then raise exception 'Snapshot must be an object'; end if;

  v_total := coalesce((p_snapshot ->> 'totalJaap')::bigint, 0);
  v_mala := coalesce((p_snapshot ->> 'totalMala')::bigint, 0);
  v_jyoti := coalesce((p_snapshot ->> 'totalJyoti')::bigint, 0);
  v_current := coalesce((p_snapshot ->> 'currentMalaCount')::integer, 0);
  v_daily := coalesce(p_snapshot -> 'dailyCounts', '{}'::jsonb);

  if v_total < 0 or v_total > 1000000000 or v_mala < 0 or v_jyoti < 0 or v_current < 0 or v_current > 107 then
    raise exception 'Invalid Jaap snapshot values';
  end if;
  if v_mala <> v_jyoti or (v_mala * 108 + v_current) > v_total then
    raise exception 'Inconsistent Mala/Jyoti totals';
  end if;
  if jsonb_typeof(v_daily) <> 'object' then raise exception 'Daily counts must be an object'; end if;
  if (select count(*) from jsonb_object_keys(v_daily)) > 4000 then raise exception 'Daily history is too large'; end if;
  if exists (select 1 from jsonb_each(v_daily) e where e.key !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or jsonb_typeof(e.value) <> 'number' or (e.value::text)::bigint < 0) then
    raise exception 'Invalid daily Jaap entry';
  end if;
  if coalesce((select sum((value::text)::bigint) from jsonb_each(v_daily)), 0) <> v_total then
    raise exception 'Daily Jaap history does not match total Jaap';
  end if;

  insert into public.jaap_stats(user_id, is_anonymous_owner)
  values (v_user, v_is_anon)
  on conflict (user_id) do nothing;

  select * into v_existing from public.jaap_stats where user_id = v_user for update;

  if exists (
    select 1 from public.guest_jaap_imports g
    where g.user_id = v_user and g.migration_id = p_migration_id
  ) then
    return jsonb_build_object(
      'duplicate', true,
      'total_jaap', v_existing.total_jaap,
      'total_mala', v_existing.total_mala,
      'current_mala_count', v_existing.current_mala_count,
      'total_jyoti', v_existing.total_jyoti,
      'sync_version', v_existing.sync_version,
      'last_synced_at', v_existing.last_synced_at
    );
  end if;

  if v_is_anon and (
    v_existing.total_jaap > 0
    or exists (select 1 from public.guest_jaap_imports g where g.user_id = v_user)
  ) then
    raise exception 'Anonymous guest session already initialized; use batch sync' using errcode = '42501';
  end if;

  insert into public.guest_jaap_imports(user_id, migration_id, imported_total_jaap, resolution_strategy)
  values (v_user, p_migration_id, v_total, 'merge')
  on conflict (user_id, migration_id) do nothing
  returning id into v_imported_id;

  if v_imported_id is null then
    return jsonb_build_object(
      'duplicate', true,
      'total_jaap', v_existing.total_jaap,
      'total_mala', v_existing.total_mala,
      'current_mala_count', v_existing.current_mala_count,
      'total_jyoti', v_existing.total_jyoti,
      'sync_version', v_existing.sync_version,
      'last_synced_at', v_existing.last_synced_at
    );
  end if;

  v_prev_mala := v_existing.total_mala;
  v_combined := v_existing.current_mala_count + v_current;
  v_extra_malas := v_combined / 108;

  update public.jaap_stats
  set total_jaap = total_jaap + v_total,
      total_mala = total_mala + v_mala + v_extra_malas,
      total_jyoti = total_jyoti + v_jyoti + v_extra_malas,
      current_mala_count = v_combined % 108,
      sync_version = sync_version + 1,
      last_synced_at = v_now,
      updated_at = v_now,
      is_anonymous_owner = v_is_anon
  where user_id = v_user
  returning * into v_existing;

  for v_day in select key, value from jsonb_each_text(v_daily) loop
    insert into public.daily_jaap_stats(user_id, jaap_date, jaap_count, updated_at)
    values (v_user, v_day.key::date, v_day.value::bigint, v_now)
    on conflict (user_id, jaap_date)
    do update set jaap_count = public.daily_jaap_stats.jaap_count + excluded.jaap_count,
                  updated_at = v_now;
  end loop;

  if (v_mala + v_extra_malas) > 0 then
    insert into public.mala_completions(user_id, completion_number, jaap_count, completed_at)
    select v_user, gs, 108, v_now
    from generate_series(v_prev_mala + 1, v_existing.total_mala) as gs
    on conflict (user_id, completion_number) do nothing;
  end if;

  return jsonb_build_object(
    'duplicate', false,
    'imported_total_jaap', v_total,
    'total_jaap', v_existing.total_jaap,
    'total_mala', v_existing.total_mala,
    'current_mala_count', v_existing.current_mala_count,
    'total_jyoti', v_existing.total_jyoti,
    'sync_version', v_existing.sync_version,
    'last_synced_at', v_existing.last_synced_at
  );
end;
$$;

revoke all on function public.import_guest_jaap_snapshot(uuid, jsonb) from public, anon;
grant execute on function public.import_guest_jaap_snapshot(uuid, jsonb) to authenticated;

-- 10. Safe guest-to-registered transfer & conflict resolution RPC (SQL-02 + TRANSFER-01).
--    - Never merges unrelated registered accounts (`auth.users.is_anonymous` enforced).
--    - Never overwrites registered totals downward; supports explicit 'merge' or 'keep_account'.
--    - Folds unseen guest offline batches cleanly via public.jaap_sync_batches without dropping
--      or duplicating batches even when cloud source_stats.total_jaap > 0.
--    - Handles concurrent guest_imports_source_guest_unique races cleanly without 23505 crashes.
create or replace function public.transfer_guest_jaap_to_account(
  p_migration_id uuid,
  p_source_user_id uuid default null,
  p_snapshot jsonb default null,
  p_strategy text default 'merge',
  p_offline_batches jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_is_anon boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_source_is_anon boolean;
  v_source_stats public.jaap_stats%rowtype;
  v_existing public.jaap_stats%rowtype;
  v_imported_id uuid;
  v_total bigint := 0;
  v_mala bigint := 0;
  v_jyoti bigint := 0;
  v_current integer := 0;
  v_daily jsonb := '{}'::jsonb;
  v_day record;
  v_batch record;
  v_batch_id uuid;
  v_batch_delta integer;
  v_batch_date date;
  v_offline_delta bigint := 0;
  v_unseen_batches jsonb := '[]'::jsonb;
  v_combined integer;
  v_extra_malas integer;
  v_prev_mala bigint;
  v_now timestamptz := now();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_had_conflict boolean := false;
  v_claimed_by_self boolean := false;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;
  if v_is_anon then
    raise exception 'Registered account required for guest transfer' using errcode = '42501';
  end if;
  if p_migration_id is null then
    raise exception 'Migration ID is required';
  end if;
  if p_strategy not in ('merge', 'keep_account') then
    raise exception 'Invalid transfer resolution strategy';
  end if;
  if p_offline_batches is not null and jsonb_typeof(p_offline_batches) <> 'array' then
    raise exception 'Offline batches must be a JSON array';
  end if;
  if p_offline_batches is not null and jsonb_array_length(p_offline_batches) > 500 then
    raise exception 'Offline batch list exceeds maximum size';
  end if;

  if p_source_user_id is not null then
    if p_source_user_id = v_user then
      raise exception 'Source guest account must differ from target account';
    end if;

    select u.is_anonymous into v_source_is_anon
    from auth.users u
    where u.id = p_source_user_id;

    if v_source_is_anon is null then
      raise exception 'Guest session no longer exists';
    end if;
    if v_source_is_anon is distinct from true then
      raise exception 'Only anonymous guest sessions can be transferred' using errcode = '42501';
    end if;
  end if;

  insert into public.jaap_stats(user_id, is_anonymous_owner)
  values (v_user, false)
  on conflict (user_id) do nothing;

  select * into v_existing from public.jaap_stats where user_id = v_user for update;
  v_had_conflict := v_existing.total_jaap > 0;

  if p_source_user_id is not null then
    select * into v_source_stats from public.jaap_stats where user_id = p_source_user_id for update;
  end if;

  -- Check if this migration or anonymous guest user has already been processed for this account.
  if exists (
    select 1 from public.guest_jaap_imports g
    where g.user_id = v_user
      and (g.migration_id = p_migration_id or (p_source_user_id is not null and g.source_guest_user_id = p_source_user_id))
  ) then
    return jsonb_build_object(
      'duplicate', true,
      'strategy', p_strategy,
      'conflict_detected', v_had_conflict,
      'total_jaap', v_existing.total_jaap,
      'total_mala', v_existing.total_mala,
      'current_mala_count', v_existing.current_mala_count,
      'total_jyoti', v_existing.total_jyoti,
      'sync_version', v_existing.sync_version,
      'last_synced_at', v_existing.last_synced_at
    );
  end if;

  if p_source_user_id is not null and v_source_stats.user_id is not null then
    v_total := v_source_stats.total_jaap;
    v_mala := v_source_stats.total_mala;
    v_jyoti := v_source_stats.total_jyoti;
    v_current := v_source_stats.current_mala_count;
    select coalesce(jsonb_object_agg(d.jaap_date::text, d.jaap_count), '{}'::jsonb)
    into v_daily
    from public.daily_jaap_stats d
    where d.user_id = p_source_user_id and d.jaap_count > 0;
  end if;

  -- Fold any pending offline guest batches that have NOT already been recorded in jaap_sync_batches.
  if p_offline_batches is not null and jsonb_array_length(p_offline_batches) > 0 then
    for v_batch in select value from jsonb_array_elements(p_offline_batches) loop
      if jsonb_typeof(v_batch.value) <> 'object' then
        raise exception 'Invalid offline batch entry';
      end if;
      v_batch_id := (v_batch.value ->> 'batchId')::uuid;
      v_batch_delta := coalesce((v_batch.value ->> 'delta')::integer, 1);
      if v_batch_id is null or v_batch_delta < 1 or v_batch_delta > 10000 then
        raise exception 'Invalid offline batch payload';
      end if;
      if coalesce(v_batch.value ->> 'jaapDate', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        v_batch_date := v_today;
      else
        v_batch_date := (v_batch.value ->> 'jaapDate')::date;
        if v_batch_date > (v_today + 1) or v_batch_date < (v_today - 365) then
          raise exception 'Invalid Jaap sync date window';
        end if;
      end if;

      if not exists (
        select 1 from public.jaap_sync_batches b
        where b.batch_id = v_batch_id
          and (b.user_id = v_user or (p_source_user_id is not null and b.user_id = p_source_user_id))
      ) then
        v_offline_delta := v_offline_delta + v_batch_delta;
        v_combined := v_current + v_batch_delta;
        v_extra_malas := v_combined / 108;
        v_total := v_total + v_batch_delta;
        v_mala := v_mala + v_extra_malas;
        v_jyoti := v_jyoti + v_extra_malas;
        v_current := v_combined % 108;
        v_daily := jsonb_set(
          v_daily,
          array[v_batch_date::text],
          to_jsonb(coalesce((v_daily ->> v_batch_date::text)::bigint, 0) + v_batch_delta),
          true
        );
        v_unseen_batches := v_unseen_batches || jsonb_build_array(
          jsonb_build_object('batchId', v_batch_id, 'delta', v_batch_delta, 'jaapDate', v_batch_date)
        );
      end if;
    end loop;
  end if;

  -- If no cloud rows or pending batches existed for source_user_id (or local-only guest fallback), validate p_snapshot.
  if v_total = 0 and p_snapshot is not null then
    if jsonb_typeof(p_snapshot) <> 'object' then
      raise exception 'Snapshot must be an object';
    end if;
    v_total := coalesce((p_snapshot ->> 'totalJaap')::bigint, 0);
    v_mala := coalesce((p_snapshot ->> 'totalMala')::bigint, 0);
    v_jyoti := coalesce((p_snapshot ->> 'totalJyoti')::bigint, 0);
    v_current := coalesce((p_snapshot ->> 'currentMalaCount')::integer, 0);
    v_daily := coalesce(p_snapshot -> 'dailyCounts', '{}'::jsonb);

    if v_total < 0 or v_total > 1000000000 or v_mala < 0 or v_jyoti < 0 or v_current < 0 or v_current > 107 then
      raise exception 'Invalid Jaap snapshot values';
    end if;
    if v_mala <> v_jyoti or (v_mala * 108 + v_current) > v_total then
      raise exception 'Inconsistent Mala/Jyoti totals';
    end if;
    if jsonb_typeof(v_daily) <> 'object' then
      raise exception 'Daily counts must be an object';
    end if;
    if (select count(*) from jsonb_object_keys(v_daily)) > 4000 then
      raise exception 'Daily history is too large';
    end if;
    if exists (
      select 1 from jsonb_each(v_daily) e
      where e.key !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
         or jsonb_typeof(e.value) <> 'number'
         or (e.value::text)::bigint < 0
    ) then
      raise exception 'Invalid daily Jaap entry';
    end if;
    if coalesce((select sum((value::text)::bigint) from jsonb_each(v_daily)), 0) <> v_total then
      raise exception 'Daily Jaap history does not match total Jaap';
    end if;
  end if;

  begin
    insert into public.guest_jaap_imports(
      user_id,
      migration_id,
      imported_total_jaap,
      source_guest_user_id,
      resolution_strategy
    )
    values (
      v_user,
      p_migration_id,
      case when p_strategy = 'keep_account' then 0 else v_total end,
      p_source_user_id,
      p_strategy
    )
    returning id into v_imported_id;
  exception
    when unique_violation then
      v_claimed_by_self := exists (
        select 1 from public.guest_jaap_imports g
        where g.user_id = v_user
          and (g.migration_id = p_migration_id or (p_source_user_id is not null and g.source_guest_user_id = p_source_user_id))
      );
      if v_claimed_by_self then
        return jsonb_build_object(
          'duplicate', true,
          'strategy', p_strategy,
          'conflict_detected', v_had_conflict,
          'total_jaap', v_existing.total_jaap,
          'total_mala', v_existing.total_mala,
          'current_mala_count', v_existing.current_mala_count,
          'total_jyoti', v_existing.total_jyoti,
          'sync_version', v_existing.sync_version,
          'last_synced_at', v_existing.last_synced_at
        );
      end if;
      raise exception 'Guest session has already been transferred to another account' using errcode = '42501';
  end;

  if p_strategy = 'keep_account' then
    return jsonb_build_object(
      'duplicate', false,
      'strategy', 'keep_account',
      'conflict_detected', v_had_conflict,
      'imported_total_jaap', 0,
      'total_jaap', v_existing.total_jaap,
      'total_mala', v_existing.total_mala,
      'current_mala_count', v_existing.current_mala_count,
      'total_jyoti', v_existing.total_jyoti,
      'sync_version', v_existing.sync_version,
      'last_synced_at', v_existing.last_synced_at
    );
  end if;

  -- Record all folded offline batch IDs in durable batch ledger so retries never duplicate.
  if jsonb_array_length(v_unseen_batches) > 0 then
    for v_batch in select value from jsonb_array_elements(v_unseen_batches) loop
      insert into public.jaap_sync_batches(user_id, batch_id, delta, jaap_date, processed_at)
      values (
        v_user,
        (v_batch.value ->> 'batchId')::uuid,
        (v_batch.value ->> 'delta')::integer,
        (v_batch.value ->> 'jaapDate')::date,
        v_now
      )
      on conflict (user_id, batch_id) do nothing;
    end loop;
  end if;

  v_prev_mala := v_existing.total_mala;
  v_combined := v_existing.current_mala_count + v_current;
  v_extra_malas := v_combined / 108;

  update public.jaap_stats
  set total_jaap = total_jaap + v_total,
      total_mala = total_mala + v_mala + v_extra_malas,
      total_jyoti = total_jyoti + v_jyoti + v_extra_malas,
      current_mala_count = v_combined % 108,
      sync_version = sync_version + 1,
      last_synced_at = v_now,
      updated_at = v_now,
      is_anonymous_owner = false
  where user_id = v_user
  returning * into v_existing;

  for v_day in select key, value from jsonb_each_text(v_daily) loop
    insert into public.daily_jaap_stats(user_id, jaap_date, jaap_count, updated_at)
    values (v_user, v_day.key::date, v_day.value::bigint, v_now)
    on conflict (user_id, jaap_date)
    do update set jaap_count = public.daily_jaap_stats.jaap_count + excluded.jaap_count,
                  updated_at = v_now;
  end loop;

  if (v_mala + v_extra_malas) > 0 then
    insert into public.mala_completions(user_id, completion_number, jaap_count, completed_at)
    select v_user, gs, 108, v_now
    from generate_series(v_prev_mala + 1, v_existing.total_mala) as gs
    on conflict (user_id, completion_number) do nothing;
  end if;

  return jsonb_build_object(
    'duplicate', false,
    'strategy', 'merge',
    'conflict_detected', v_had_conflict,
    'imported_total_jaap', v_total,
    'offline_batches_folded', jsonb_array_length(v_unseen_batches),
    'total_jaap', v_existing.total_jaap,
    'total_mala', v_existing.total_mala,
    'current_mala_count', v_existing.current_mala_count,
    'total_jyoti', v_existing.total_jyoti,
    'sync_version', v_existing.sync_version,
    'last_synced_at', v_existing.last_synced_at
  );
end;
$$;

revoke all on function public.transfer_guest_jaap_to_account(uuid, uuid, jsonb, text, jsonb) from public, anon;
grant execute on function public.transfer_guest_jaap_to_account(uuid, uuid, jsonb, text, jsonb) to authenticated;

-- 11. Include jaap_sync_batches in personal data deletion RPC.
create or replace function public.delete_my_personal_seva_data()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  delete from public.ram_wall_submissions where user_id = v_user;
  delete from public.sankalp_plans where user_id = v_user;
  delete from public.guest_jaap_imports where user_id = v_user;
  delete from public.mala_completions where user_id = v_user;
  delete from public.daily_jaap_stats where user_id = v_user;
  delete from public.jaap_sync_batches where user_id = v_user;
  delete from public.jaap_events where user_id = v_user;
  delete from public.jaap_stats where user_id = v_user;
  return jsonb_build_object('deleted', true, 'auth_account_retained', true);
end;
$$;

revoke all on function public.delete_my_personal_seva_data() from public, anon;
grant execute on function public.delete_my_personal_seva_data() to authenticated;

-- 12. Harden Sankalp, Ram Wall, and Admin moderation against anonymous JWTs (`is_anonymous = true`).
create or replace function public.start_my_sankalp(p_daily_target integer)
returns public.sankalp_plans
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_is_anon boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_plan public.sankalp_plans%rowtype;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_baseline bigint;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if v_is_anon then raise exception 'Registered account required' using errcode = '42501'; end if;
  if p_daily_target not in (27, 54, 108, 216) then raise exception 'Invalid daily target'; end if;
  select coalesce(jaap_count, 0) into v_baseline from public.daily_jaap_stats where user_id = v_user and jaap_date = v_today;
  insert into public.sankalp_plans(user_id, started_on, daily_target, baseline_daily_count)
  values (v_user, v_today, p_daily_target, coalesce(v_baseline, 0))
  on conflict (user_id) do update set
    started_on = excluded.started_on,
    daily_target = excluded.daily_target,
    baseline_daily_count = excluded.baseline_daily_count,
    created_at = now(),
    updated_at = now()
  returning * into v_plan;
  return v_plan;
end;
$$;

revoke all on function public.start_my_sankalp(integer) from public, anon;
grant execute on function public.start_my_sankalp(integer) to authenticated;

create or replace function public.end_my_sankalp()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Registered account required' using errcode = '42501';
  end if;
  delete from public.sankalp_plans where user_id = auth.uid();
end;
$$;

revoke all on function public.end_my_sankalp() from public, anon;
grant execute on function public.end_my_sankalp() to authenticated;

create or replace function public.submit_ram_wall_entry(p_entry_text text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_is_anon boolean := coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
  v_text text := btrim(coalesce(p_entry_text, ''));
  v_id uuid;
begin
  if v_user is null or v_is_anon then
    raise exception 'Sign in with a registered account to submit a Ram Naam entry' using errcode = '42501';
  end if;
  if char_length(v_text) < 1 or char_length(v_text) > 80 then
    raise exception 'Entry must be between 1 and 80 characters';
  end if;
  if v_text ~ '[<>]' or v_text ~ '[[:cntrl:]]' then
    raise exception 'Markup and control characters are not allowed';
  end if;
  if (select count(*) from public.ram_wall_submissions where user_id = v_user and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Submission limit reached. Please try later.';
  end if;
  insert into public.ram_wall_submissions(user_id, entry_text) values (v_user, v_text) returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.submit_ram_wall_entry(text) from public, anon;
grant execute on function public.submit_ram_wall_entry(text) to authenticated;

create or replace function public.get_my_ram_wall_submissions()
returns table(id uuid, entry_text text, status text, created_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Registered account required' using errcode = '42501';
  end if;
  return query
    select w.id, w.entry_text, w.status, w.created_at
    from public.ram_wall_submissions w
    where w.user_id = auth.uid()
    order by w.created_at desc
    limit 50;
end;
$$;

revoke all on function public.get_my_ram_wall_submissions() from public, anon;
grant execute on function public.get_my_ram_wall_submissions() to authenticated;

create or replace function public.get_pending_ram_wall_entries()
returns table(id uuid, entry_text text, created_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
     or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return query
    select w.id, w.entry_text, w.created_at
    from public.ram_wall_submissions w
    where w.status = 'pending'
    order by w.created_at asc
    limit 100;
end;
$$;

revoke all on function public.get_pending_ram_wall_entries() from public, anon;
grant execute on function public.get_pending_ram_wall_entries() to authenticated;

create or replace function public.moderate_ram_wall_entry(p_entry_id uuid, p_decision text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rows integer;
begin
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
     or coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') <> 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid moderation decision';
  end if;
  update public.ram_wall_submissions
    set status = p_decision, moderated_at = now()
    where id = p_entry_id and status = 'pending';
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end;
$$;

revoke all on function public.moderate_ram_wall_entry(uuid, text) from public, anon;
grant execute on function public.moderate_ram_wall_entry(uuid, text) to authenticated;

-- Restrictive RLS policies ensuring anonymous sessions cannot read registered-only tables.
drop policy if exists "sankalp_plans_registered_only" on public.sankalp_plans;
create policy "sankalp_plans_registered_only"
  on public.sankalp_plans
  as restrictive
  for all
  to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);

drop policy if exists "ram_wall_registered_only" on public.ram_wall_submissions;
create policy "ram_wall_registered_only"
  on public.ram_wall_submissions
  as restrictive
  for all
  to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);

drop policy if exists "guest_imports_registered_only" on public.guest_jaap_imports;
create policy "guest_imports_registered_only"
  on public.guest_jaap_imports
  as restrictive
  for all
  to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);

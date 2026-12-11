-- MAHARAJ JI RAM JYOTI — global aggregate and safe guest-import foundation
-- Apply after 0001_jaap_foundation.sql in Supabase SQL Editor.

create table if not exists public.guest_jaap_imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  migration_id uuid not null,
  imported_total_jaap bigint not null check (imported_total_jaap >= 0),
  imported_at timestamptz not null default now(),
  unique (user_id, migration_id)
);

alter table public.guest_jaap_imports enable row level security;
create policy "guest_imports_select_own"
  on public.guest_jaap_imports for select to authenticated
  using (auth.uid() = user_id);

-- Create a profile and an empty Jaap summary automatically after signup.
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

  insert into public.jaap_stats(user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

 drop trigger if exists on_auth_user_created_ram_jyoti on auth.users;
create trigger on_auth_user_created_ram_jyoti
  after insert on auth.users
  for each row execute procedure public.handle_new_ram_jyoti_user();

-- Import a guest snapshot once. A stable migration UUID makes retries idempotent.
-- Daily history is merged by date. The guest snapshot is not treated as a verified
-- event-by-event audit trail; it is explicitly an imported personal summary.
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
  v_total bigint;
  v_mala bigint;
  v_jyoti bigint;
  v_current integer;
  v_daily jsonb;
  v_day record;
  v_existing public.jaap_stats%rowtype;
  v_combined integer;
  v_new_mala boolean;
  v_imported_id uuid;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_migration_id is null then raise exception 'Migration ID is required'; end if;
  if jsonb_typeof(p_snapshot) <> 'object' then raise exception 'Snapshot must be an object'; end if;

  v_total := coalesce((p_snapshot ->> 'totalJaap')::bigint, 0);
  v_mala := coalesce((p_snapshot ->> 'totalMala')::bigint, 0);
  v_jyoti := coalesce((p_snapshot ->> 'totalJyoti')::bigint, 0);
  v_current := coalesce((p_snapshot ->> 'currentMalaCount')::integer, 0);
  v_daily := coalesce(p_snapshot -> 'dailyCounts', '{}'::jsonb);

  if v_total < 0 or v_mala < 0 or v_jyoti < 0 or v_current < 0 or v_current > 107 then
    raise exception 'Invalid Jaap snapshot values';
  end if;
  if v_mala <> v_jyoti or v_mala > floor(v_total / 108.0) then
    raise exception 'Inconsistent Mala/Jyoti totals';
  end if;
  if jsonb_typeof(v_daily) <> 'object' then raise exception 'Daily counts must be an object'; end if;
  if coalesce((select sum(value::text::bigint) from jsonb_each(v_daily)), 0) <> v_total then
    raise exception 'Daily Jaap history does not match total Jaap';
  end if;

  insert into public.jaap_stats(user_id) values (v_user) on conflict (user_id) do nothing;
  select * into v_existing from public.jaap_stats where user_id = v_user for update;

  insert into public.guest_jaap_imports(user_id, migration_id, imported_total_jaap)
  values (v_user, p_migration_id, v_total)
  on conflict (user_id, migration_id) do nothing
  returning id into v_imported_id;

  if v_imported_id is null then
    return jsonb_build_object('duplicate', true, 'total_jaap', v_existing.total_jaap,
      'total_mala', v_existing.total_mala, 'current_mala_count', v_existing.current_mala_count,
      'total_jyoti', v_existing.total_jyoti);
  end if;

  v_combined := v_existing.current_mala_count + v_current;
  v_new_mala := v_combined >= 108;

  update public.jaap_stats
  set total_jaap = total_jaap + v_total,
      total_mala = total_mala + v_mala + case when v_new_mala then 1 else 0 end,
      total_jyoti = total_jyoti + v_jyoti + case when v_new_mala then 1 else 0 end,
      current_mala_count = v_combined % 108,
      updated_at = now()
  where user_id = v_user
  returning * into v_existing;

  for v_day in select key, value from jsonb_each_text(v_daily) loop
    if v_day.key !~ '^\d{4}-\d{2}-\d{2}$' or v_day.value !~ '^\d+$' then
      raise exception 'Invalid daily Jaap entry';
    end if;
    insert into public.daily_jaap_stats(user_id, jaap_date, jaap_count)
    values (v_user, v_day.key::date, v_day.value::bigint)
    on conflict (user_id, jaap_date)
    do update set jaap_count = public.daily_jaap_stats.jaap_count + excluded.jaap_count,
                  updated_at = now();
  end loop;

  if v_new_mala then
    insert into public.mala_completions(user_id, completion_number, jaap_count)
    values (v_user, v_existing.total_mala, 108);
  end if;

  return jsonb_build_object('duplicate', false, 'imported_total_jaap', v_total,
    'total_jaap', v_existing.total_jaap, 'total_mala', v_existing.total_mala,
    'current_mala_count', v_existing.current_mala_count, 'total_jyoti', v_existing.total_jyoti);
end;
$$;

revoke all on function public.import_guest_jaap_snapshot(uuid, jsonb) from public;
grant execute on function public.import_guest_jaap_snapshot(uuid, jsonb) to authenticated;

-- Expose aggregate-only community information. No names, emails, or individual records.
create or replace function public.get_global_jaap_totals()
returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'total_jaap', coalesce((select sum(total_jaap) from public.jaap_stats), 0),
    'total_mala', coalesce((select sum(total_mala) from public.jaap_stats), 0),
    'total_jyoti', coalesce((select sum(total_jyoti) from public.jaap_stats), 0),
    'today_jaap', coalesce((select sum(jaap_count) from public.daily_jaap_stats
      where jaap_date = (now() at time zone 'Asia/Kolkata')::date), 0),
    'participants', coalesce((select count(*) from public.jaap_stats where total_jaap > 0), 0)
  );
$$;

revoke all on function public.get_global_jaap_totals() from public;
grant execute on function public.get_global_jaap_totals() to anon, authenticated;

create index if not exists daily_jaap_stats_date_idx on public.daily_jaap_stats(jaap_date);

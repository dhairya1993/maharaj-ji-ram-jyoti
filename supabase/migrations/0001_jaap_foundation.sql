-- MAHARAJ JI RAM JYOTI — secure Jaap data foundation
-- Review and run only after creating a Supabase project and configuring its keys.
-- This migration does not enable client-side writes to private Jaap tables.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'en' check (preferred_language in ('en','hi','gu')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.jaap_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_jaap bigint not null default 0 check (total_jaap >= 0),
  total_mala bigint not null default 0 check (total_mala >= 0),
  current_mala_count smallint not null default 0 check (current_mala_count between 0 and 107),
  total_jyoti bigint not null default 0 check (total_jyoti >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.jaap_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  jaap_count smallint not null default 1 check (jaap_count = 1),
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);

create index if not exists jaap_events_user_created_idx on public.jaap_events(user_id, created_at desc);

create table if not exists public.daily_jaap_stats (
  user_id uuid not null references auth.users(id) on delete cascade,
  jaap_date date not null,
  jaap_count bigint not null default 0 check (jaap_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, jaap_date)
);

create table if not exists public.mala_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  completion_number bigint not null,
  jaap_count smallint not null default 108 check (jaap_count = 108),
  completed_at timestamptz not null default now(),
  unique (user_id, completion_number)
);

create table if not exists public.sankalp_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_on date not null,
  target_jaap_per_day integer not null default 108 check (target_jaap_per_day > 0),
  ended_on date,
  created_at timestamptz not null default now(),
  check (ended_on is null or ended_on >= started_on)
);

alter table public.profiles enable row level security;
alter table public.jaap_stats enable row level security;
alter table public.jaap_events enable row level security;
alter table public.daily_jaap_stats enable row level security;
alter table public.mala_completions enable row level security;
alter table public.sankalp_progress enable row level security;

-- Users can read only their own personal records.
create policy "profiles_select_own" on public.profiles for select to authenticated using (auth.uid() = user_id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (auth.uid() = user_id);
create policy "profiles_update_own" on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "jaap_stats_select_own" on public.jaap_stats for select to authenticated using (auth.uid() = user_id);
create policy "jaap_events_select_own" on public.jaap_events for select to authenticated using (auth.uid() = user_id);
create policy "daily_stats_select_own" on public.daily_jaap_stats for select to authenticated using (auth.uid() = user_id);
create policy "mala_select_own" on public.mala_completions for select to authenticated using (auth.uid() = user_id);
create policy "sankalp_select_own" on public.sankalp_progress for select to authenticated using (auth.uid() = user_id);

-- No direct client INSERT/UPDATE policies are intentionally granted for Jaap records.
-- Writes must go through this SECURITY DEFINER function, which derives the user from auth.uid().
create or replace function public.record_one_jaap(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_inserted_id uuid;
  v_stats public.jaap_stats%rowtype;
  v_next_current integer;
  v_completed boolean;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;
  if p_request_id is null then
    raise exception 'Request ID is required';
  end if;

  insert into public.jaap_stats(user_id) values (v_user) on conflict (user_id) do nothing;
  select * into v_stats from public.jaap_stats where user_id = v_user for update;

  insert into public.jaap_events(user_id, request_id)
  values (v_user, p_request_id)
  on conflict (user_id, request_id) do nothing
  returning id into v_inserted_id;

  -- Idempotent retry: if this request was already recorded, return current totals unchanged.
  if v_inserted_id is null then
    return jsonb_build_object(
      'duplicate', true,
      'total_jaap', v_stats.total_jaap,
      'total_mala', v_stats.total_mala,
      'current_mala_count', v_stats.current_mala_count,
      'total_jyoti', v_stats.total_jyoti
    );
  end if;

  v_next_current := v_stats.current_mala_count + 1;
  v_completed := (v_next_current = 108);

  update public.jaap_stats
  set total_jaap = total_jaap + 1,
      total_mala = total_mala + case when v_completed then 1 else 0 end,
      current_mala_count = case when v_completed then 0 else v_next_current end,
      total_jyoti = total_jyoti + case when v_completed then 1 else 0 end,
      updated_at = now()
  where user_id = v_user
  returning * into v_stats;

  insert into public.daily_jaap_stats(user_id, jaap_date, jaap_count)
  values (v_user, v_today, 1)
  on conflict (user_id, jaap_date)
  do update set jaap_count = public.daily_jaap_stats.jaap_count + 1, updated_at = now();

  if v_completed then
    insert into public.mala_completions(user_id, completion_number, jaap_count)
    values (v_user, v_stats.total_mala, 108);
  end if;

  return jsonb_build_object(
    'duplicate', false,
    'mala_completed', v_completed,
    'total_jaap', v_stats.total_jaap,
    'total_mala', v_stats.total_mala,
    'current_mala_count', v_stats.current_mala_count,
    'total_jyoti', v_stats.total_jyoti
  );
end;
$$;

revoke all on function public.record_one_jaap(uuid) from public;
grant execute on function public.record_one_jaap(uuid) to authenticated;

-- Aggregate-only community totals. Do not expose individual users or their histories.
create or replace function public.get_global_jaap_totals()
returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'total_jaap', coalesce(sum(total_jaap), 0),
    'total_mala', coalesce(sum(total_mala), 0),
    'total_jyoti', coalesce(sum(total_jyoti), 0)
  ) from public.jaap_stats;
$$;
revoke all on function public.get_global_jaap_totals() from public;
grant execute on function public.get_global_jaap_totals() to anon, authenticated;

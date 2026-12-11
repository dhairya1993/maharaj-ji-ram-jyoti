-- MAHARAJ JI RAM JYOTI — Phase 5: cloud Sankalp, moderated Ram Naam Wall, privacy controls
-- Apply after migrations 0001–0003 in a DEVELOPMENT Supabase project first.

create table if not exists public.sankalp_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  started_on date not null,
  daily_target integer not null check (daily_target in (27, 54, 108, 216)),
  baseline_daily_count bigint not null default 0 check (baseline_daily_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.sankalp_plans enable row level security;
drop policy if exists sankalp_plans_select_own on public.sankalp_plans;
create policy sankalp_plans_select_own on public.sankalp_plans
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.start_my_sankalp(p_daily_target integer)
returns public.sankalp_plans
language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_user uuid := auth.uid(); v_plan public.sankalp_plans%rowtype; v_today date := (now() at time zone 'Asia/Kolkata')::date; v_baseline bigint;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_daily_target not in (27,54,108,216) then raise exception 'Invalid daily target'; end if;
  select coalesce(jaap_count,0) into v_baseline from public.daily_jaap_stats where user_id=v_user and jaap_date=v_today;
  insert into public.sankalp_plans(user_id,started_on,daily_target,baseline_daily_count)
  values(v_user,v_today,p_daily_target,coalesce(v_baseline,0))
  on conflict(user_id) do update set started_on=excluded.started_on,daily_target=excluded.daily_target,
    baseline_daily_count=excluded.baseline_daily_count,created_at=now(),updated_at=now()
  returning * into v_plan;
  return v_plan;
end $$;
revoke all on function public.start_my_sankalp(integer) from public;
grant execute on function public.start_my_sankalp(integer) to authenticated;

create or replace function public.end_my_sankalp()
returns void language plpgsql security definer set search_path = public, pg_temp
as $$ begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  delete from public.sankalp_plans where user_id=auth.uid();
end $$;
revoke all on function public.end_my_sankalp() from public;
grant execute on function public.end_my_sankalp() to authenticated;

create table if not exists public.ram_wall_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_text text not null check (char_length(entry_text) between 1 and 80),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  moderated_at timestamptz
);
create index if not exists ram_wall_approved_created_idx on public.ram_wall_submissions(created_at desc) where status='approved';
create index if not exists ram_wall_user_created_idx on public.ram_wall_submissions(user_id,created_at desc);
alter table public.ram_wall_submissions enable row level security;
drop policy if exists ram_wall_select_own on public.ram_wall_submissions;
create policy ram_wall_select_own on public.ram_wall_submissions for select to authenticated using(auth.uid()=user_id);
-- No direct INSERT/UPDATE/DELETE policies. Submissions and moderation use narrowly scoped RPCs.

create or replace function public.submit_ram_wall_entry(p_entry_text text)
returns uuid language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_user uuid := auth.uid(); v_text text := btrim(coalesce(p_entry_text,'')); v_id uuid;
begin
  if v_user is null then raise exception 'Sign in to submit a Ram Naam entry'; end if;
  if char_length(v_text)<1 or char_length(v_text)>80 then raise exception 'Entry must be between 1 and 80 characters'; end if;
  if v_text ~ '[<>]' or v_text ~ '[[:cntrl:]]' then
    raise exception 'Markup and control characters are not allowed';
  end if;
  if (select count(*) from public.ram_wall_submissions where user_id=v_user and created_at > now()-interval '1 hour') >= 10 then
    raise exception 'Submission limit reached. Please try later.';
  end if;
  insert into public.ram_wall_submissions(user_id,entry_text) values(v_user,v_text) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.submit_ram_wall_entry(text) from public;
grant execute on function public.submit_ram_wall_entry(text) to authenticated;

create or replace function public.get_approved_ram_wall()
returns table(id uuid, entry_text text, created_at timestamptz)
language sql security definer set search_path = public, pg_temp
as $$
  select w.id,w.entry_text,w.created_at from public.ram_wall_submissions w
  where w.status='approved' order by w.created_at desc limit 100;
$$;
revoke all on function public.get_approved_ram_wall() from public;
grant execute on function public.get_approved_ram_wall() to anon, authenticated;

create or replace function public.get_my_ram_wall_submissions()
returns table(id uuid, entry_text text, status text, created_at timestamptz)
language sql security definer set search_path = public, pg_temp
as $$
  select w.id,w.entry_text,w.status,w.created_at from public.ram_wall_submissions w
  where w.user_id=auth.uid() order by w.created_at desc limit 50;
$$;
revoke all on function public.get_my_ram_wall_submissions() from public;
grant execute on function public.get_my_ram_wall_submissions() to authenticated;

-- Manual moderation is intentionally restricted to the project owner via Supabase SQL Editor.
-- Example approval: update public.ram_wall_submissions set status='approved', moderated_at=now() where id='<submission-uuid>' and status='pending';

create or replace function public.delete_my_personal_seva_data()
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  delete from public.ram_wall_submissions where user_id=v_user;
  delete from public.sankalp_plans where user_id=v_user;
  delete from public.guest_jaap_imports where user_id=v_user;
  delete from public.mala_completions where user_id=v_user;
  delete from public.daily_jaap_stats where user_id=v_user;
  delete from public.jaap_events where user_id=v_user;
  delete from public.jaap_stats where user_id=v_user;
  return jsonb_build_object('deleted',true,'auth_account_retained',true);
end $$;
revoke all on function public.delete_my_personal_seva_data() from public;
grant execute on function public.delete_my_personal_seva_data() to authenticated;

comment on function public.delete_my_personal_seva_data() is 'Deletes this user personal seva data but deliberately does not delete the Supabase Auth account. Auth account deletion requires a separately secured server-side admin workflow.';

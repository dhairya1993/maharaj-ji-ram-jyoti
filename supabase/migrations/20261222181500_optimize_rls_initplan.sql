-- Phase 17A.24: forward-only RLS performance optimization (`0003_auth_rls_initplan`).
-- Wraps `auth.uid()` and `auth.jwt()` calls in scalar subselects `(select auth.uid())` /
-- `(select auth.jwt())` so Postgres evaluates JWT context once per statement (InitPlan)
-- instead of per scanned row. Preserves every existing PERMISSIVE/RESTRICTIVE mode, role
-- scope (`authenticated`), command scope, USING condition, and WITH CHECK condition verbatim.

-- 1. public.profiles (SELECT, INSERT, UPDATE)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. public.jaap_stats, jaap_events, daily_jaap_stats, mala_completions, jaap_sync_batches
drop policy if exists "jaap_stats_select_own" on public.jaap_stats;
create policy "jaap_stats_select_own"
  on public.jaap_stats
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "jaap_events_select_own" on public.jaap_events;
create policy "jaap_events_select_own"
  on public.jaap_events
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "daily_stats_select_own" on public.daily_jaap_stats;
create policy "daily_stats_select_own"
  on public.daily_jaap_stats
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "mala_select_own" on public.mala_completions;
create policy "mala_select_own"
  on public.mala_completions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "jaap_sync_batches_select_own" on public.jaap_sync_batches;
create policy "jaap_sync_batches_select_own"
  on public.jaap_sync_batches
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. public.sankalp_progress, guest_jaap_imports, sankalp_plans, ram_wall_submissions
drop policy if exists "sankalp_select_own" on public.sankalp_progress;
create policy "sankalp_select_own"
  on public.sankalp_progress
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "guest_imports_select_own" on public.guest_jaap_imports;
create policy "guest_imports_select_own"
  on public.guest_jaap_imports
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "sankalp_plans_select_own" on public.sankalp_plans;
create policy "sankalp_plans_select_own"
  on public.sankalp_plans
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ram_wall_select_own" on public.ram_wall_submissions;
create policy "ram_wall_select_own"
  on public.ram_wall_submissions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Restrictive registered-only policies: wrap auth.jwt() directly in (select auth.jwt())
drop policy if exists "sankalp_plans_registered_only" on public.sankalp_plans;
create policy "sankalp_plans_registered_only"
  on public.sankalp_plans
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false);

drop policy if exists "ram_wall_registered_only" on public.ram_wall_submissions;
create policy "ram_wall_registered_only"
  on public.ram_wall_submissions
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false);

drop policy if exists "guest_imports_registered_only" on public.guest_jaap_imports;
create policy "guest_imports_registered_only"
  on public.guest_jaap_imports
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false);

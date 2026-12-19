-- Phase 11.4: tighten schema-default EXECUTE grants on SECURITY DEFINER functions.
-- Supabase default privileges in schema `public` grant EXECUTE to `anon` and `authenticated`
-- even when earlier migrations ran `REVOKE ALL ... FROM PUBLIC`.

-- Auth trigger function must never be directly executable via API roles.
revoke all on function public.handle_new_ram_jyoti_user() from public, anon, authenticated;

-- Authenticated user-scoped RPCs must not be executable by `anon`.
revoke all on function public.record_one_jaap(uuid) from public, anon;
grant execute on function public.record_one_jaap(uuid) to authenticated;

revoke all on function public.import_guest_jaap_snapshot(uuid, jsonb) from public, anon;
grant execute on function public.import_guest_jaap_snapshot(uuid, jsonb) to authenticated;

revoke all on function public.reset_current_mala() from public, anon;
grant execute on function public.reset_current_mala() to authenticated;

revoke all on function public.start_my_sankalp(integer) from public, anon;
grant execute on function public.start_my_sankalp(integer) to authenticated;

revoke all on function public.end_my_sankalp() from public, anon;
grant execute on function public.end_my_sankalp() to authenticated;

revoke all on function public.submit_ram_wall_entry(text) from public, anon;
grant execute on function public.submit_ram_wall_entry(text) to authenticated;

revoke all on function public.get_my_ram_wall_submissions() from public, anon;
grant execute on function public.get_my_ram_wall_submissions() to authenticated;

revoke all on function public.delete_my_personal_seva_data() from public, anon;
grant execute on function public.delete_my_personal_seva_data() to authenticated;

-- Moderation mutation RPC must not be executable by `anon` (authenticated callers still require JWT app_metadata.role = 'admin').
revoke all on function public.moderate_ram_wall_entry(uuid, text) from public, anon;
grant execute on function public.moderate_ram_wall_entry(uuid, text) to authenticated;

-- Intentionally retained grants:
-- - `get_global_jaap_totals()` and `get_approved_ram_wall()`: public read-only aggregate/approved RPCs (`anon, authenticated`).
-- - `get_pending_ram_wall_entries()`: retains `anon` schema visibility solely so `/api/health` distinguishes deployed
--   migration 0005 (`401`/`42501`) from missing migration (`404`); execution remains blocked unless `app_metadata.role = 'admin'`.

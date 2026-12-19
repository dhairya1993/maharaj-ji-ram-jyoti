-- Phase 11.4: complete anon EXECUTE revocation on admin moderation queue RPC.
-- Verified compatible with lib/supabase-health.js (PostgREST returns 401/42501 when
-- function exists without anon EXECUTE grant, vs 404 when migration 0005 is missing).

revoke all on function public.get_pending_ram_wall_entries() from public, anon;
grant execute on function public.get_pending_ram_wall_entries() to authenticated;

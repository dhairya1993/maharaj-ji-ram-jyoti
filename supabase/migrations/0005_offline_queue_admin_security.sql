-- Phase 6: idempotent offline sync support and server-verified moderation role.
-- Apply after migrations 0001-0004. Admin role must be set in auth.users.app_metadata
-- by a trusted Supabase service-role process; never use user-editable user_metadata.

create or replace function public.get_pending_ram_wall_entries()
returns table(id uuid, entry_text text, created_at timestamptz)
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return query select w.id, w.entry_text, w.created_at
    from public.ram_wall_submissions w where w.status='pending'
    order by w.created_at asc limit 100;
end $$;
revoke all on function public.get_pending_ram_wall_entries() from public;
grant execute on function public.get_pending_ram_wall_entries() to authenticated;

create or replace function public.moderate_ram_wall_entry(p_entry_id uuid, p_decision text)
returns boolean language plpgsql security definer set search_path = public, pg_temp
as $$
declare v_rows integer;
begin
  if coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'Invalid moderation decision';
  end if;
  update public.ram_wall_submissions
    set status=p_decision, moderated_at=now()
    where id=p_entry_id and status='pending';
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end $$;
revoke all on function public.moderate_ram_wall_entry(uuid,text) from public;
grant execute on function public.moderate_ram_wall_entry(uuid,text) to authenticated;

comment on function public.get_pending_ram_wall_entries() is 'Lists pending community submissions only for JWT app_metadata role=admin.';
comment on function public.moderate_ram_wall_entry(uuid,text) is 'Approves or rejects one pending community submission only for JWT app_metadata role=admin.';

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../supabase/migrations/0002_global_community_and_guest_import.sql', import.meta.url), 'utf8');

test('global RPC exposes aggregate totals only', () => {
  assert.match(migration, /create or replace function public\.get_global_jaap_totals\(\)/i);
  for (const field of ['total_jaap', 'total_mala', 'total_jyoti', 'today_jaap', 'participants']) {
    assert.match(migration, new RegExp(`'${field}'`));
  }
  assert.doesNotMatch(migration, /'email'\s*,|'display_name'\s*,|'user_id'\s*,/i);
  assert.match(migration, /grant execute on function public\.get_global_jaap_totals\(\) to anon, authenticated/i);
});

test('guest snapshot import is idempotent and restricted to authenticated users', () => {
  assert.match(migration, /unique \(user_id, migration_id\)/i);
  assert.match(migration, /on conflict \(user_id, migration_id\) do nothing/i);
  assert.match(migration, /auth\.uid\(\)/i);
  assert.match(migration, /revoke all on function public\.import_guest_jaap_snapshot\(uuid, jsonb\) from public/i);
  assert.match(migration, /grant execute on function public\.import_guest_jaap_snapshot\(uuid, jsonb\) to authenticated/i);
});

test('guest import and profile bootstrap are protected by database ownership/RLS patterns', () => {
  assert.match(migration, /alter table public\.guest_jaap_imports enable row level security/i);
  assert.match(migration, /security definer/i);
  assert.match(migration, /set search_path = public, pg_temp/i);
  assert.match(migration, /after insert on auth\.users/i);
});

test('Phase 5 migration protects Sankalp and moderated Ram Naam Wall data', async () => {
  const sql = await readFile(new URL('../supabase/migrations/0004_sankalp_wall_privacy.sql', import.meta.url), 'utf8');
  assert.match(sql, /create table if not exists public\.sankalp_plans/i);
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /start_my_sankalp/i);
  assert.match(sql, /submit_ram_wall_entry/i);
  assert.match(sql, /default 'pending'/i);
  assert.match(sql, /get_approved_ram_wall/i);
  assert.match(sql, /where w\.status='approved'/i);
  assert.match(sql, /delete_my_personal_seva_data/i);
  assert.match(sql, /auth_account_retained',true/i);
});

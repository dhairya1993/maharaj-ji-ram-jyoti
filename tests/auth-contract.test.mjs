import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const authClient = await readFile(new URL('../lib/supabase-browser.ts', import.meta.url), 'utf8');
const authUi = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');
const app = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const migration = await readFile(new URL('../supabase/migrations/0003_authenticated_jaap_controls.sql', import.meta.url), 'utf8');

test('authentication uses the official Supabase browser client and PKCE flow', () => {
  assert.match(authClient, /createClient/);
  assert.match(authClient, /flowType:\s*'pkce'/);
  assert.match(authClient, /autoRefreshToken:\s*true/);
  assert.match(authClient, /signInWithOAuth/);
  assert.match(authClient, /signInWithPassword/);
  assert.match(authClient, /signUp/);
});

test('account access remains optional and guest mode remains visible', () => {
  assert.match(authUi, /Guest Jaap remains available/);
  assert.match(authUi, /Continue with Google/);
  assert.match(authUi, /Create account/);
  assert.match(app, /if \(ready && !session\) localStorage\.setItem/);
});

test('authenticated Jaap writes use secure idempotent RPC and cloud stats', () => {
  assert.match(authClient, /record_one_jaap/);
  assert.match(authClient, /import_guest_jaap_snapshot/);
  assert.match(authClient, /loadCloudJaapStats/);
  assert.match(app, /crypto\.randomUUID\(\)/);
  assert.match(app, /importGuestSnapshot/);
});

test('authenticated current-Mala reset is server-side and does not erase lifetime totals', () => {
  assert.match(migration, /create or replace function public\.reset_current_mala\(\)/i);
  assert.match(migration, /set current_mala_count = 0, updated_at = now\(\)/i);
  assert.match(migration, /grant execute on function public\.reset_current_mala\(\) to authenticated/i);
  assert.match(authClient, /reset_current_mala/);
});

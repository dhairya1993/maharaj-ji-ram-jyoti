import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseAuthCallbackState, validateRecoveryPassword } from '../lib/auth-recovery.js';

const authClient = await readFile(new URL('../lib/supabase-browser.ts', import.meta.url), 'utf8');
const authUi = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');
const app = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');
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

test('Google OAuth is feature-flagged off by default when external.google is disabled', () => {
  assert.match(authClient, /isGoogleOAuthEnabled\(\)/);
  assert.match(authClient, /NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === 'true'/);
  assert.match(authUi, /googleOAuthEnabled && activeMode !== 'forgot'/);
});

test('password reset and recovery flows use Supabase resetPasswordForEmail, updateUser, and PASSWORD_RECOVERY', () => {
  assert.match(authClient, /resetPasswordForEmail/);
  assert.match(authClient, /auth\.updateUser\(\{\s*password\s*\}\)/);
  assert.match(authClient, /onAuthStateChange/);
  assert.match(app, /PASSWORD_RECOVERY/);
  assert.match(authUi, /Forgot password\?/);
  assert.match(authUi, /Set a new password/);
});

test('recovery callback parser detects errors, recovery hints, and password validation constraints', () => {
  const expired = parseAuthCallbackState('?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', '');
  assert.equal(expired.hasError, true);
  assert.equal(expired.errorCode, 'otp_expired');

  const recoveryHash = parseAuthCallbackState('', '#access_token=tok&type=recovery');
  assert.equal(recoveryHash.hasError, false);
  assert.equal(recoveryHash.isRecoveryHint, true);
  assert.equal(recoveryHash.hasAccessToken, true);

  const clean = parseAuthCallbackState('', '');
  assert.equal(clean.hasAuthParams, false);

  assert.deepEqual(validateRecoveryPassword('short', 'short'), { valid: false, reason: 'too_short' });
  assert.deepEqual(validateRecoveryPassword('password123', 'different123'), { valid: false, reason: 'mismatch' });
  assert.deepEqual(validateRecoveryPassword('password123', 'password123'), { valid: true, reason: null });
});

test('accessibility and narrow-viewport overflow safeguards are wired in UI and CSS', () => {
  assert.match(authUi, /aria-label=\{triggerAriaLabel\}/);
  assert.doesNotMatch(app, /aria-label="Maharaj Ji Ram Jyoti — Dedicated to Neem Karoli Baba Maharaj Ji"/);
  assert.match(css, /@media\(max-width:370px\)/);
  assert.match(css, /min\(340px,85vw\)/);
});

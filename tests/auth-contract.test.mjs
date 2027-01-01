import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseAuthCallbackState, validateAuthCredentials, validateRecoveryPassword } from '../lib/auth-recovery.js';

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

test('Phase 17A.10 Auth UX supports password visibility toggle, Enter-key form submit, focus trap, and localized placeholders', () => {
  // Default type=password with show/hide toggle using type="button" (never submits form)
  assert.match(authUi, /const \[showPassword, setShowPassword\] = useState\(false\)/);
  assert.match(authUi, /const \[showNewPassword, setShowNewPassword\] = useState\(false\)/);
  assert.match(authUi, /const \[showConfirmPassword, setShowConfirmPassword\] = useState\(false\)/);
  assert.match(authUi, /type=\{visible \? 'text' : 'password'\}/);
  assert.match(authUi, /className="auth-password-toggle"/);
  assert.match(authUi, /<button\s+type="button"\s+className="auth-password-toggle"/);
  assert.match(authUi, /aria-pressed=\{visible\}/);
  assert.match(authUi, /Eye/);
  assert.match(authUi, /EyeOff/);

  // Proper <form onSubmit> and type="submit" for Enter-key & button submission across Login, Signup, Forgot, Recovery
  assert.match(authUi, /<form className="auth-form" onSubmit=\{\(event\) => \{ event\.preventDefault\(\); void submit\(\); \}\}/);
  assert.match(authUi, /<form className="auth-form" onSubmit=\{\(event\) => \{ event\.preventDefault\(\); void submitRecoveryPassword\(\); \}\}/);
  assert.match(authUi, /type="submit"\s+className="button button-primary auth-submit"/);

  // Localized placeholders across en / hi / gu
  assert.match(authUi, /placeholder=\{t\.emailPlaceholder\}/);
  assert.match(authUi, /placeholder=\{t\.passwordPlaceholder\}/);
  assert.match(authUi, /कम से कम 8 अक्षर/);
  assert.match(authUi, /ઓછામાં ઓછા 8 અક્ષરો/);

  // Modal initial focus, Tab trap, Escape restore, and sensitive clearing (no localStorage/console password leaks)
  assert.match(authUi, /triggerRef/);
  assert.match(authUi, /dialogRef/);
  assert.match(authUi, /event\.key === 'Tab'/);
  assert.match(authUi, /resetSensitiveFields/);
  assert.doesNotMatch(authUi, /localStorage/);
  assert.doesNotMatch(authUi, /console\./);

  // CSS rules for toggle and focus rings
  assert.match(css, /\.auth-password-wrap/);
  assert.match(css, /\.auth-password-toggle:focus-visible/);

  // Unit tests for email + password validation helper across modes
  assert.deepEqual(validateAuthCredentials({ email: '', password: 'password123', mode: 'in' }), { valid: false, reason: 'email_required' });
  assert.deepEqual(validateAuthCredentials({ email: 'not-an-email', password: 'password123', mode: 'in' }), { valid: false, reason: 'email_invalid' });
  assert.deepEqual(validateAuthCredentials({ email: 'devotee@example.com', password: '123', mode: 'in' }), { valid: false, reason: 'password_too_short' });
  assert.deepEqual(validateAuthCredentials({ email: 'devotee@example.com', password: '123', mode: 'up' }), { valid: false, reason: 'password_too_short' });
  assert.deepEqual(validateAuthCredentials({ email: 'devotee@example.com', password: '', mode: 'forgot' }), { valid: true, reason: null });
  assert.deepEqual(validateAuthCredentials({ email: 'devotee@example.com', password: 'password123', mode: 'in' }), { valid: true, reason: null });
});

test('Phase 17A.11.1 remediates initial focus, invalid recovery back-to-sign-in, duplicate submit guard, and label semantics', () => {
  // AUTH-QA-01: explicit preferredId order instead of DOM-order comma selector matching auth-close first
  assert.match(authUi, /function focusModalControl\(dialog: HTMLElement \| null, preferredId\?: string\)/);
  assert.doesNotMatch(authUi, /querySelector<HTMLElement>\('input:not\(:disabled\), button\.auth-submit:not\(:disabled\), button\.auth-close'\)/);
  assert.match(authUi, /const preferredId = isRecoveryReady \? 'auth-new-password' : 'auth-email';/);
  assert.match(authUi, /focusModalControl\(dialogRef\.current, preferredId\)/);
  assert.match(authUi, /focusModalControl\(dialogRef\.current, 'auth-email'\)/);
  assert.match(authUi, /requestAnimationFrame\(\(\) => triggerRef\.current\?\.focus\(\)\)/);

  // AUTH-QA-02: transitioning from invalid recovery URL via Back to sign in preserves modal open and switches to Sign in
  assert.match(authUi, /if \(recoveryState !== 'none'\) \{\s*\/\/[^\n]*\n\s*setOpen\(true\);\s*onClearRecovery\?\.\(\);\s*\}/);
  assert.match(app, /setRecoveryState\('invalid'\);\s*setRecoveryError\(callbackErrorMessage\);/);
  assert.match(app, /if \(active && callbackInfo\.hasAuthParams\) \{\s*window\.history\.replaceState\(\{\}, document\.title, window\.location\.pathname\);\s*\}/);
  const expiredCallback = parseAuthCallbackState(
    '?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
    '',
  );
  assert.equal(expiredCallback.hasError, true);
  assert.equal(expiredCallback.errorCode, 'otp_expired');
  assert.equal(expiredCallback.errorDescription, 'Email link is invalid or has expired');

  // AUTH-QA-03: duplicate async submission guards
  assert.match(authUi, /async function submit\(\) \{\s*if \(busy\) return;/);
  assert.match(authUi, /async function submitRecoveryPassword\(\) \{\s*if \(busy\) return;/);
  assert.match(authUi, /async function logout\(\) \{\s*if \(busy\) return;/);

  // AUTH-QA-04: PasswordField avoids wrapping toggle <button> inside <label>, links errors via aria-describedby, and targets invalidFields accurately
  assert.match(authUi, /<div className="auth-field">\s*<label htmlFor=\{id\}>\s*<span>\{label\}<\/span>\s*<\/label>\s*<div className="auth-password-wrap">/);
  assert.match(authUi, /id="auth-error-message"/);
  assert.match(authUi, /aria-describedby=\{invalid \? describedBy : undefined\}/);
  assert.match(authUi, /check\.reason === 'password_too_short' \? \{ password: true \} : \{ email: true \}/);
});

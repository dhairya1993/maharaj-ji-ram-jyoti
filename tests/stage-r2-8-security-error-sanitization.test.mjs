import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { toSafeAuthCallbackError, toSafeUserError } from '../lib/error-safety.js';

test('toSafeUserError strips Supabase SDK, PKCE, and SSR framework internals', () => {
  const sdkMessage = new Error(
    'PKCE code verifier not found in storage. For SSR frameworks (Next.js, SvelteKit, etc.), use @supabase/ssr on both the server and client.',
  );
  assert.equal(
    toSafeUserError(sdkMessage, 'Could not complete sign-in. Please try again.'),
    'Could not complete sign-in. Please try again.',
  );

  const shortSdkMessage = new Error('Missing PKCE code verifier in @supabase/ssr storage.');
  assert.equal(
    toSafeUserError(shortSdkMessage, 'Safe fallback.'),
    'Safe fallback.',
  );
});

test('toSafeAuthCallbackError prevents untrusted URL error_description spoofing and maps expired/cancelled flows safely', () => {
  const pkceCallbackError = toSafeAuthCallbackError({
    error: '',
    errorDescription: '',
    runtimeError: new Error('PKCE code verifier not found in storage. Use @supabase/ssr in Next.js.'),
  });
  assert.equal(pkceCallbackError, 'This sign-in link has expired or could not be completed. Please try again.');
  assert.doesNotMatch(pkceCallbackError, /pkce|@supabase|sveltekit|next\.js/i);

  const spoofedQuery = toSafeAuthCallbackError({
    error: 'invalid_request',
    errorDescription: 'Your account has been suspended! Call fake-support-number immediately.',
    runtimeError: new Error('Your account has been suspended! Call fake-support-number immediately.'),
  });
  assert.equal(spoofedQuery, 'Could not complete sign-in. Please try again.');
  assert.doesNotMatch(spoofedQuery, /fake-support-number|suspended/i);

  const cancelled = toSafeAuthCallbackError({
    error: 'access_denied',
    errorDescription: 'User cancelled Google sign-in',
  });
  assert.equal(cancelled, 'Google sign-in was cancelled. Your Guest Jaap remains saved on this device.');
});

test('RamJyotiApp routes auth callback failures through toSafeAuthCallbackError cleanly', async () => {
  const appSource = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
  assert.match(appSource, /toSafeAuthCallbackError\(/);
  assert.doesNotMatch(appSource, /let callbackErrorMessage = callbackInfo\.errorDescription/);
});

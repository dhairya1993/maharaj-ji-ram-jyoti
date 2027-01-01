import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isEmailAuthFlagEnabled } from '../lib/auth-recovery.js';
import { addOneJaap, EMPTY_JAAP_STATE } from '../lib/jaap.js';
import { computeMergedJaapPreview, resolveGuestTransferConflict } from '../lib/guest-import.js';

const authClient = await readFile(new URL('../lib/supabase-browser.ts', import.meta.url), 'utf8');
const accountUi = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');
const appUi = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const envExample = await readFile(new URL('../.env.example', import.meta.url), 'utf8');
const gitignore = await readFile(new URL('../.gitignore', import.meta.url), 'utf8');

test('NEXT_PUBLIC_ENABLE_EMAIL_AUTH defaults to false when absent, empty, or false and enables only on exact true', () => {
  assert.equal(isEmailAuthFlagEnabled(undefined), false);
  assert.equal(isEmailAuthFlagEnabled(''), false);
  assert.equal(isEmailAuthFlagEnabled('   '), false);
  assert.equal(isEmailAuthFlagEnabled('false'), false);
  assert.equal(isEmailAuthFlagEnabled('1'), false);
  assert.equal(isEmailAuthFlagEnabled('yes'), false);
  assert.equal(isEmailAuthFlagEnabled('TRUE'), false);
  assert.equal(isEmailAuthFlagEnabled('true'), true);
  assert.equal(isEmailAuthFlagEnabled(' true '), true);

  assert.match(envExample, /^NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false$/m);
});

test('Email controls are hidden by default while Google OAuth and Email Auth implementation remain preserved independently', () => {
  assert.match(authClient, /export function isGoogleOAuthEnabled\(\)/);
  assert.match(authClient, /export function isEmailAuthEnabled\(\)/);
  assert.match(authClient, /isEmailAuthFlagEnabled\(process\.env\.NEXT_PUBLIC_ENABLE_EMAIL_AUTH\)/);
  assert.match(authClient, /export async function beginGoogleSignIn\(\)/);

  // Google OAuth remains independently gated on googleOAuthEnabled without requiring emailAuthEnabled.
  assert.match(accountUi, /const googleOAuthEnabled = isGoogleOAuthEnabled\(\);/);
  assert.match(accountUi, /const emailAuthEnabled = isEmailAuthEnabled\(\);/);
  assert.match(accountUi, /\{googleOAuthEnabled && activeMode !== 'forgot' && <>/);
  assert.match(accountUi, /\{emailAuthEnabled && <div className="auth-divider"><span \/>OR<span \/><\/div>\}/);
  assert.match(accountUi, /\{emailAuthEnabled \? <>\s*<form className="auth-form"/);
  assert.match(accountUi, /async function submit\(\) \{\s*if \(busy\) return;\s*if \(!emailAuthEnabled\) return;/);
  assert.match(accountUi, /button\.auth-google:not\(:disabled\)/);

  // Full email auth and recovery code remains preserved intact behind the flag.
  assert.match(accountUi, /signInWithEmail/);
  assert.match(accountUi, /signUpWithEmail/);
  assert.match(accountUi, /requestPasswordReset/);
  assert.match(accountUi, /updateAccountPassword/);
});

test('Guest Jaap local persistence and Guest-to-Google transfer stay available regardless of email auth flag', () => {
  let state = { ...EMPTY_JAAP_STATE };
  state = addOneJaap(state, new Date('2026-12-24T12:00:00Z'));
  assert.equal(state.totalJaap, 1);

  const preview = computeMergedJaapPreview(
    { ...EMPTY_JAAP_STATE, totalJaap: 10, currentMalaCount: 10 },
    state,
  );
  assert.equal(preview.totalJaap, 11);

  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot: state,
      accountSnapshot: { ...EMPTY_JAAP_STATE, totalJaap: 10, currentMalaCount: 10 },
      decision: null,
      trigger: 'interactive_sign_in',
    }),
    'conflict_prompt',
  );

  // Guest button capture before Google redirect & all 3 conflict modal actions remain intact.
  assert.match(accountUi, /await onBeforeAuthSwitch\?\.\(\); await beginGoogleSignIn\(\);/);
  assert.match(appUi, /resolveTransferDecision\('merge'\)/);
  assert.match(appUi, /resolveTransferDecision\('keep_account'\)/);
  assert.match(appUi, /resolveTransferDecision\('later'\)/);
});

test('.gitignore includes defensive rules for backup dumps, age envelopes, and scratch directory without hiding .env.example', () => {
  for (const rule of ['.env.local', '!.env.example', '*.mrjbkup', '*.mrjbkup.sha256', '*.dump', '*.age', 'scratch/']) {
    assert.equal(gitignore.includes(rule), true, `.gitignore must contain ${rule}`);
  }
});

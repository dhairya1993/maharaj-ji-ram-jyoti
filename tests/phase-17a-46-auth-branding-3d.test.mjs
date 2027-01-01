import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isAnonymousAuthFlagEnabled } from '../lib/auth-recovery.js';

const supabaseBrowser = await readFile(new URL('../lib/supabase-browser.ts', import.meta.url), 'utf8');
const accountControl = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');
const ramJyotiApp = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const brandLogo = await readFile(new URL('../components/brand-logo.tsx', import.meta.url), 'utf8');
const malaExperience = await readFile(new URL('../components/mala-3d-experience.tsx', import.meta.url), 'utf8');
const globalsCss = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');

test('anonymous auth defaults to false unless NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH is exact true', () => {
  assert.equal(isAnonymousAuthFlagEnabled(undefined), false);
  assert.equal(isAnonymousAuthFlagEnabled(''), false);
  assert.equal(isAnonymousAuthFlagEnabled('false'), false);
  assert.equal(isAnonymousAuthFlagEnabled('1'), false);
  assert.equal(isAnonymousAuthFlagEnabled('TRUE'), false);
  assert.equal(isAnonymousAuthFlagEnabled('true'), true);
});

test('browser client prevents unconfigured anonymous signup and deduplicates OAuth callback consumption', () => {
  assert.match(supabaseBrowser, /export function isAnonymousAuthEnabled\(\)/);
  assert.match(supabaseBrowser, /isAnonymousAuthFlagEnabled\(process\.env\.NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH\)/);
  assert.match(supabaseBrowser, /let inFlightOAuthConsumePromise:/);
  assert.match(supabaseBrowser, /exchangeCodeForSession\(authCode\)/);
  assert.match(supabaseBrowser, /oauthErrorDesc/);

  assert.match(
    ramJyotiApp,
    /async function ensureGuestCloudSession\(\)[\s\S]*?!isAnonymousAuthEnabled\(\)/,
  );
  assert.match(
    ramJyotiApp,
    /if \(!targetSession && !softLaunch && isSupabaseConfigured\(\) && isAnonymousAuthEnabled\(\) && navigator\.onLine\)/,
  );
});

test('OAuth callback errors stay separate from password recovery and URL params scrub only after consume', () => {
  assert.match(ramJyotiApp, /hydratingAuthCountRef/);
  assert.match(
    ramJyotiApp,
    /await consumeOAuthCallbackAsync\(\)[\s\S]*?window\.history\.replaceState/,
  );
  assert.match(ramJyotiApp, /if \(callbackInfo\.isRecoveryHint \|\| callbackInfo\.hasTokenHash\)[\s\S]*?setAuthError/);
  assert.match(ramJyotiApp, /authError=\{authError\}/);
  assert.match(ramJyotiApp, /onClearAuthError=\{\(\) => setAuthError\(''\)\}/);

  assert.match(accountControl, /hasAuthError = !softLaunch && Boolean\(authError\) && !session && !isRecoveryInvalid/);
  assert.match(accountControl, /isOpen = open \|\| isRecoveryReady \|\| isRecoveryInvalid \|\| hasAuthError/);
  assert.match(accountControl, /session\.user\.email \|\| \(typeof session\.user\.user_metadata\?\.full_name === 'string' && session\.user\.user_metadata\.full_name\) \|\| t\.signed/);
  assert.match(accountControl, /\{session \? t\.signedFooter : t\.guest\}/);
});

test('header branding image and responsive header protection remain intact across viewports', () => {
  assert.match(brandLogo, /src="\/images\/maharaj-ji-emblem\.webp"/);
  assert.match(brandLogo, /priority=\{variant === 'header'\}/);
  assert.match(brandLogo, /MAHARAJ JI/);
  assert.match(brandLogo, /RAM JYOTI/);
  assert.match(globalsCss, /\.site-header \.brand\{flex:1 1 auto;min-width:0;overflow:hidden\}/);
  assert.match(globalsCss, /@media\(max-width:640px\)[\s\S]*?\.account-trigger\{max-width:110px\}/);
});

test('3D Mala stage includes React error boundary fallback, clear loading state, and safe WebGL detection', () => {
  assert.match(malaExperience, /class Mala3dErrorBoundary extends Component/);
  assert.match(malaExperience, /Preparing Ram Naam Mala/);
  assert.match(malaExperience, /<Mala3dErrorBoundary onErrorFallback=\{\(\) => setWebglContextLost\(true\)\}>/);
  assert.doesNotMatch(malaExperience, /failIfMajorPerformanceCaveat:\s*true/);
});

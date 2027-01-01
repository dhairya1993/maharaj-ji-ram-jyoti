import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  buildAuthCaptchaOptions,
  getTurnstileSiteKey,
  isTurnstileEnabled,
  resolveAuthRedirectUrl,
} from '../lib/auth-recovery.js';
import { buildReportOnlyCsp, getCspHeaderName, shouldEnforceCsp, TURNSTILE_CSP_ORIGIN } from '../lib/csp.js';
import { resolveConfiguredSiteUrl } from '../lib/site-url.js';
import { addOneJaap, EMPTY_JAAP_STATE, JAAP_PER_MALA } from '../lib/jaap.js';
import { countPendingOfflineJaap, enqueueCompactOfflineJaap, removeQueuedJaap, sealOfflineBatch } from '../lib/offline-jaap.js';
import { buildPendingGuestTransfer, computeMergedJaapPreview, resolveGuestTransferConflict } from '../lib/guest-import.js';

const authClient = await readFile(new URL('../lib/supabase-browser.ts', import.meta.url), 'utf8');
const accountUi = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');
const appUi = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const phaseFiveUi = await readFile(new URL('../components/phase-five-tools.tsx', import.meta.url), 'utf8');
const migrationSql = await readFile(new URL('../supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql', import.meta.url), 'utf8');
const nextConfig = await readFile(new URL('../next.config.ts', import.meta.url), 'utf8');
const envExample = await readFile(new URL('../.env.example', import.meta.url), 'utf8');

test('Priority 1: Guest and registered Jaap preserve 108 Mala = 1 Digital Diya and compact sealed offline batches', () => {
  let state = { ...EMPTY_JAAP_STATE };
  const date = new Date('2026-12-23T12:00:00Z');
  for (let i = 0; i < JAAP_PER_MALA; i += 1) {
    state = addOneJaap(state, date);
  }
  assert.equal(state.totalJaap, 108);
  assert.equal(state.totalMala, 1);
  assert.equal(state.totalJyoti, 1);
  assert.equal(state.currentMalaCount, 0);

  const req1 = '11111111-1111-4111-8111-111111111111';
  const req2 = '22222222-2222-4222-8222-222222222222';
  let queue = enqueueCompactOfflineJaap([], {
    requestId: req1,
    userId: 'user-a',
    jaapDate: '2026-12-23',
    createdAt: '2026-12-23T12:00:00Z',
  });
  queue = enqueueCompactOfflineJaap(queue, {
    requestId: req2,
    userId: 'user-a',
    jaapDate: '2026-12-23',
    createdAt: '2026-12-23T12:00:01Z',
  });
  assert.equal(queue.length, 1);
  assert.equal(queue[0].delta, 2);

  // Seal in-flight batch before sync so subsequent offline chants start a fresh batchId.
  queue = sealOfflineBatch(queue, req1);
  const req3 = '33333333-3333-4333-8333-333333333333';
  queue = enqueueCompactOfflineJaap(queue, {
    requestId: req3,
    userId: 'user-a',
    jaapDate: '2026-12-23',
    createdAt: '2026-12-23T12:00:05Z',
  });
  assert.equal(queue.length, 2);
  assert.equal(countPendingOfflineJaap(queue, 'user-a'), 3);

  queue = removeQueuedJaap(queue, req1);
  assert.equal(countPendingOfflineJaap(queue, 'user-a'), 1);

  assert.match(authClient, /record_jaap_batch/);
  assert.match(migrationSql, /create table if not exists public\.jaap_sync_batches/i);
  assert.match(migrationSql, /primary key \(user_id, batch_id\)/i);
  assert.match(appUi, /anonBootstrapDisabledRef/);
});

test('Priority 1 & 2: Guest transfer preserves combine, keep-account, and decide-later paths safely', () => {
  const guest = {
    ...EMPTY_JAAP_STATE,
    totalJaap: 110,
    totalMala: 1,
    totalJyoti: 1,
    currentMalaCount: 2,
    dailyCounts: { '2026-12-23': 110 },
  };
  const account = {
    ...EMPTY_JAAP_STATE,
    totalJaap: 106,
    totalMala: 0,
    totalJyoti: 0,
    currentMalaCount: 106,
    dailyCounts: { '2026-12-22': 106 },
  };
  const merged = computeMergedJaapPreview(account, guest);
  assert.equal(merged.totalJaap, 216);
  assert.equal(merged.totalMala, 2);
  assert.equal(merged.totalJyoti, 2);
  assert.equal(merged.currentMalaCount, 0);

  const pkg = buildPendingGuestTransfer({
    sourceUserId: '44444444-4444-4444-8444-444444444444',
    sourceKind: 'anonymous_cloud',
    snapshot: guest,
    migrationId: '55555555-5555-4555-8555-555555555555',
  });
  assert.ok(pkg);
  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot: pkg.snapshot,
      accountSnapshot: account,
      decision: null,
      trigger: 'interactive_sign_in',
    }),
    'conflict_prompt',
  );
  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot: pkg.snapshot,
      accountSnapshot: account,
      decision: { status: 'dismissed', fingerprint: JSON.stringify({ totalJaap: 110, totalMala: 1, totalJyoti: 1, currentMalaCount: 2, days: [['2026-12-23', 110]] }), updatedAt: '2026-12-23T00:00:00Z' },
      trigger: 'session_restore',
    }),
    'conflict_manual',
  );
});

test('Priority 2: Authentication redirect URLs stay origin-safe and signup/reset wire redirects cleanly', () => {
  assert.equal(
    resolveAuthRedirectUrl({ origin: 'https://maharaj-ji-ram-jyoti.vercel.app', pathname: '/?foo=1#bar' }),
    'https://maharaj-ji-ram-jyoti.vercel.app/',
  );
  assert.equal(
    resolveAuthRedirectUrl({ origin: 'javascript:alert(1)', publicSiteUrl: 'https://maharaj-ji-ram-jyoti.vercel.app' }),
    'https://maharaj-ji-ram-jyoti.vercel.app/',
  );
  assert.equal(
    resolveAuthRedirectUrl({ origin: 'https://user:pass@example.com', publicSiteUrl: null }),
    undefined,
  );
  assert.match(authClient, /signUpWithEmail[\s\S]*emailRedirectTo/);
  assert.match(authClient, /requestPasswordReset[\s\S]*redirectTo/);
  assert.match(authClient, /beginGoogleSignIn[\s\S]*redirectTo/);
});

test('Priority 2: Optional Turnstile CAPTCHA configuration is env-gated and wired into Auth client & modal', () => {
  assert.equal(getTurnstileSiteKey(undefined), null);
  assert.equal(getTurnstileSiteKey('   '), null);
  assert.equal(isTurnstileEnabled(''), false);
  assert.equal(getTurnstileSiteKey(' 0x4AAAAAAA '), '0x4AAAAAAA');
  assert.equal(isTurnstileEnabled('0x4AAAAAAA'), true);
  assert.deepEqual(buildAuthCaptchaOptions(undefined), {});
  assert.deepEqual(buildAuthCaptchaOptions('   '), {});
  assert.deepEqual(buildAuthCaptchaOptions(' tok-123 '), { captchaToken: 'tok-123' });

  assert.match(envExample, /^NEXT_PUBLIC_TURNSTILE_SITE_KEY=$/m);
  assert.match(authClient, /signInWithEmail\(email: string, password: string, captchaToken\?: string\)/);
  assert.match(authClient, /signUpWithEmail\(email: string, password: string, captchaToken\?: string\)/);
  assert.match(authClient, /requestPasswordReset\(email: string, captchaToken\?: string\)/);
  assert.match(authClient, /signInAsGuestAnonymously\(captchaToken\?: string\)/);
  assert.match(accountUi, /challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?render=explicit/);
  assert.match(accountUi, /resetCaptchaState/);
});

test('Priority 3 & 4: CSP allows Turnstile only when configured, defaults to Report-Only, and SEO uses Production fallback', () => {
  const defaultCsp = buildReportOnlyCsp('https://tbxnnhmkwtohcxlwhzza.supabase.co', 'false', '');
  assert.equal(defaultCsp.includes(TURNSTILE_CSP_ORIGIN), false);
  assert.match(defaultCsp, /frame-src 'none'/);

  const turnstileCsp = buildReportOnlyCsp('https://tbxnnhmkwtohcxlwhzza.supabase.co', 'false', '0x4AAAAAAA');
  assert.match(turnstileCsp, /script-src 'self' 'unsafe-inline' https:\/\/challenges\.cloudflare\.com/);
  assert.match(turnstileCsp, /connect-src 'self' https:\/\/tbxnnhmkwtohcxlwhzza\.supabase\.co https:\/\/challenges\.cloudflare\.com/);
  assert.match(turnstileCsp, /frame-src 'self' https:\/\/challenges\.cloudflare\.com/);
  assert.doesNotMatch(turnstileCsp, /unsafe-eval|\*/);

  assert.equal(shouldEnforceCsp(undefined), false);
  assert.equal(shouldEnforceCsp('false'), false);
  assert.equal(getCspHeaderName('false'), 'Content-Security-Policy-Report-Only');
  assert.equal(getCspHeaderName('true'), 'Content-Security-Policy');
  assert.match(nextConfig, /shouldEnforceCsp/);

  assert.equal(
    resolveConfiguredSiteUrl({
      siteUrl: '',
      vercelEnv: 'production',
      vercelProductionUrl: 'maharaj-ji-ram-jyoti.vercel.app',
    }),
    'https://maharaj-ji-ram-jyoti.vercel.app',
  );
  assert.equal(
    resolveConfiguredSiteUrl({
      siteUrl: '',
      vercelEnv: 'preview',
      vercelProductionUrl: 'maharaj-ji-ram-jyoti.vercel.app',
    }),
    null,
  );
});

test('Priority 3: delete_my_personal_seva_data UI disclosure accurately states deleted seva scope vs retained account', () => {
  assert.match(phaseFiveUi, /Your sign-in email\/account and profile entry are retained/);
  assert.match(phaseFiveUi, /खाता हटाने की स्व-सेवा यहाँ उपलब्ध नहीं है/);
  assert.match(phaseFiveUi, /સંપૂર્ણ એકાઉન્ટ ડિલીટ કરવાની સુવિધા અહીં નથી/);
});

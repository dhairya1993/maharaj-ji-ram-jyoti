import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fetchPublicGlobalJaapTotals, isSoftLaunchMode, resolvePublicSupabaseConfig } from '../lib/soft-launch.js';
import { checkSupabaseHealth } from '../lib/supabase-health.js';
import { buildReportOnlyCsp } from '../lib/csp.js';
import { addOneJaap, EMPTY_JAAP_STATE } from '../lib/jaap.js';
import { calculateSankalpProgress, sanitizeWallEntry } from '../lib/phase-four.js';
import { buildPersonalExport } from '../lib/phase-five.js';
import { filterBhaktiEntries, sanitizeBookmarks } from '../lib/bhakti-library.js';
import { getJournalStats, makeJournalEntry, sanitizeJournal } from '../lib/bhakti-journal.js';
import { getRepeatProgress } from '../lib/phase-nine.js';

const browserClientSource = await readFile(new URL('../lib/supabase-browser.ts', import.meta.url), 'utf8');
const publicClientSource = await readFile(new URL('../lib/supabase-public.ts', import.meta.url), 'utf8');
const accountUiSource = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');
const appSource = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const phaseFiveSource = await readFile(new URL('../components/phase-five-tools.tsx', import.meta.url), 'utf8');
const phaseSixSource = await readFile(new URL('../components/phase-six-admin.tsx', import.meta.url), 'utf8');
const envExampleSource = await readFile(new URL('../.env.example', import.meta.url), 'utf8');

test('soft-launch mode overrides Supabase config and performs zero network requests', async () => {
  assert.equal(isSoftLaunchMode('true'), true);
  assert.equal(isSoftLaunchMode(' TRUE '), true);
  assert.equal(isSoftLaunchMode('false'), false);
  assert.equal(isSoftLaunchMode(''), false);

  const resolved = resolvePublicSupabaseConfig({
    url: 'https://example.supabase.co',
    anonKey: 'sb_publishable_example_key',
    softLaunch: 'true',
  });
  assert.deepEqual(resolved, { configured: false, softLaunch: true, url: '', anonKey: '' });

  let fetchCalls = 0;
  const failIfCalledFetch = async () => {
    fetchCalls += 1;
    throw new Error('Supabase network call must not happen during soft launch');
  };

  const globalResult = await fetchPublicGlobalJaapTotals({
    url: 'https://example.supabase.co',
    anonKey: 'sb_publishable_example_key',
    softLaunch: 'true',
    fetchImpl: failIfCalledFetch,
  });
  assert.deepEqual(globalResult, { configured: false, totals: null, message: 'not_configured' });

  const healthResult = await checkSupabaseHealth({
    url: 'https://example.supabase.co',
    anonKey: 'sb_publishable_example_key',
    softLaunch: 'true',
    fetchImpl: failIfCalledFetch,
  });
  assert.deepEqual(healthResult, {
    configured: false,
    reachable: false,
    authAvailable: false,
    schemaReady: false,
    schemaStatus: 'not_configured',
  });

  assert.equal(fetchCalls, 0);
  const csp = buildReportOnlyCsp('https://example.supabase.co', 'true');
  assert.match(csp, /connect-src 'self';/);
  assert.doesNotMatch(csp, /example\.supabase\.co/);
});

test('authentication controls and cloud UI actions cannot trigger Supabase in soft-launch mode', () => {
  assert.match(browserClientSource, /if \(isSoftLaunchMode\(\)\) return false;/);
  assert.match(browserClientSource, /export function getSupabaseBrowserClient\(\) \{\s*if \(!isSupabaseConfigured\(\)\) return null;/);
  for (const fnName of [
    'signInWithEmail',
    'signUpWithEmail',
    'beginGoogleSignIn',
    'requestPasswordReset',
    'updateAccountPassword',
    'subscribeToAuthEvents',
    'consumeOAuthCallbackAsync',
    'getValidSession',
    'signOut',
    'loadCloudJaapStats',
    'recordCloudJaap',
    'importGuestSnapshot',
    'resetCloudCurrentMala',
  ]) {
    const pattern = new RegExp(`export (?:async )?function ${fnName}[\\s\\S]*?getSupabaseBrowserClient\\(\\)`);
    assert.match(browserClientSource, pattern, `${fnName} must gate on getSupabaseBrowserClient()`);
  }

  assert.match(publicClientSource, /fetchPublicGlobalJaapTotals/);
  assert.match(accountUiSource, /\{!isSupabaseConfigured\(\) \? <div className="auth-setup">/);
  assert.match(accountUiSource, /softLaunchSetup/);
  assert.match(appSource, /if \(!isSoftLaunchMode\(\)\)/);
  assert.match(appSource, /globalSoftLaunch/);
  assert.match(phaseFiveSource, /if \(softLaunch\) return;/);
  assert.match(phaseFiveSource, /softLaunchSankalp/);
  assert.match(phaseFiveSource, /softLaunchWall/);
  assert.match(phaseSixSource, /disabled=\{softLaunch \|\| !session \|\| busy\}/);
});

test('local devotional features continue working independently of Supabase', () => {
  let state = EMPTY_JAAP_STATE;
  for (let i = 0; i < 108; i += 1) {
    state = addOneJaap(state);
  }
  assert.equal(state.totalJaap, 108);
  assert.equal(state.totalMala, 1);
  assert.equal(state.totalJyoti, 1);
  assert.equal(state.currentMalaCount, 0);

  const sankalp = calculateSankalpProgress(
    { startDate: '2026-12-01', dailyTarget: 108, baselineDailyCount: 0 },
    { '2026-12-01': 108 },
    '2026-12-01',
  );
  assert.equal(sankalp.completedDays, 1);

  assert.equal(sanitizeWallEntry('  श्री राम  '), 'श्री राम');
  const exported = buildPersonalExport({
    exportedAt: '2026-12-18T00:00:00.000Z',
    jaap: state,
    sankalp: { cloud: null, local: { startDate: '2026-12-01', dailyTarget: 108 } },
    wallSubmissions: { cloud: [], local: [{ id: '1', text: 'श्री राम', createdAt: '2026-12-01T00:00:00.000Z' }] },
  });
  assert.equal(exported.jaap.totalJaap, 108);

  const sampleEntries = [
    { id: 'ram-raksha', category: 'mantra', title: 'श्री राम', text: 'श्री राम जय राम जय जय राम', meaning: 'Ram Naam', keywords: ['राम'] },
    { id: 'hanuman', category: 'stuti', title: 'हनुमान', text: 'श्री हनुमते नमः', meaning: 'Hanuman Ji', keywords: ['हनुमान'] },
  ];
  const filtered = filterBhaktiEntries(sampleEntries, 'राम', 'all', false, []);
  assert.equal(filtered.length, 1);
  assert.deepEqual(sanitizeBookmarks(['ram-raksha', 'invalid-id', 'ram-raksha'], ['ram-raksha', 'hanuman']), ['ram-raksha']);

  const journal = sanitizeJournal({ '2026-12-18': makeJournalEntry(true, 'Ram Naam', new Date('2026-12-18T10:00:00Z')) });
  assert.equal(journal['2026-12-18'].reflection, 'Ram Naam');
  const stats = getJournalStats(journal, '2026-12-18');
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.completedDays, 1);
  assert.equal(getRepeatProgress(11, 11), 100);
});

test('normal production mode preserves Supabase configuration, global reads, health probes, and CSP', async () => {
  const resolved = resolvePublicSupabaseConfig({
    url: 'https://example.supabase.co/',
    anonKey: 'sb_publishable_example_key',
    softLaunch: 'false',
  });
  assert.deepEqual(resolved, {
    configured: true,
    softLaunch: false,
    url: 'https://example.supabase.co',
    anonKey: 'sb_publishable_example_key',
  });

  const calledUrls = [];
  const mockFetch = async (input) => {
    const url = String(input);
    calledUrls.push(url);
    if (url.endsWith('/rpc/get_global_jaap_totals')) {
      return new Response(JSON.stringify({ total_jaap: 108, total_mala: 1, total_jyoti: 1, today_jaap: 108, participants: 1 }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  };

  const globalResult = await fetchPublicGlobalJaapTotals({
    url: 'https://example.supabase.co',
    anonKey: 'sb_publishable_example_key',
    softLaunch: 'false',
    fetchImpl: mockFetch,
  });
  assert.equal(globalResult.configured, true);
  assert.equal(globalResult.totals?.total_jaap, 108);

  const healthResult = await checkSupabaseHealth({
    url: 'https://example.supabase.co',
    anonKey: 'sb_publishable_example_key',
    softLaunch: 'false',
    fetchImpl: mockFetch,
  });
  assert.equal(healthResult.schemaStatus, 'ready');
  assert.equal(calledUrls.some((u) => u.includes('/rpc/get_global_jaap_totals')), true);
  assert.match(buildReportOnlyCsp('https://example.supabase.co', 'false'), /connect-src 'self' https:\/\/example\.supabase\.co;/);
});

test('browser client modules and env template exclude service-role secrets', () => {
  for (const source of [browserClientSource, publicClientSource, accountUiSource, appSource, phaseFiveSource, phaseSixSource]) {
    assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY|sb_secret_|service_role/);
  }
  assert.match(envExampleSource, /NEXT_PUBLIC_SOFT_LAUNCH=false/);
});

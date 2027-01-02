import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { addOneJaap, EMPTY_JAAP_STATE, sanitizeJaapState } from '../lib/jaap.js';
import {
  DUAL_COUNTER_COPY,
  formatIndianNumber,
  GLOBAL_REFRESH_COOLDOWN_MS,
  resolveGlobalCounterView,
  resolvePersonalCounterView,
  resolvePersonalModeBadge,
  sanitizeGlobalTotals,
  shouldRefreshGlobalTotals,
} from '../lib/dual-jaap-counters.js';
import {
  buildPendingGuestTransfer,
  computeMergedJaapPreview,
  createGuestSnapshotFingerprint,
  resolveGuestTransferConflict,
  resolveInitialActivationTrigger,
} from '../lib/guest-import.js';
import {
  countPendingOfflineJaap,
  enqueueCompactOfflineJaap,
  exportQueuedBatchesForTransfer,
  removeQueuedJaap,
  sealOfflineBatch,
} from '../lib/offline-jaap.js';
import { fetchPublicGlobalJaapTotals } from '../lib/soft-launch.js';
import { parseAuthCallbackState } from '../lib/auth-recovery.js';

const dualComponentSource = await readFile(
  new URL('../components/dual-jaap-counters.tsx', import.meta.url),
  'utf8',
);
const appSource = await readFile(
  new URL('../components/ram-jyoti-app.tsx', import.meta.url),
  'utf8',
);
const cssSource = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');

/**
 * Simulates server Postgres state + get_global_jaap_totals() aggregate across
 * concurrent users, duplicate retries, and guest-to-account transfers.
 */
function createDualJaapServerModel() {
  const stats = new Map();
  const daily = new Map();
  const batches = new Set();
  const imports = new Set();

  const ensureRow = (userId, isAnonymous = false) => {
    if (!stats.has(userId)) {
      stats.set(userId, {
        userId,
        isAnonymous,
        totalJaap: 0,
        totalMala: 0,
        totalJyoti: 0,
        currentMalaCount: 0,
      });
    }
    return stats.get(userId);
  };

  const recordBatch = ({ userId, batchId, delta = 1, jaapDate = '2027-01-02', isAnonymous = false }) => {
    const row = ensureRow(userId, isAnonymous);
    const key = `${userId}:${batchId}`;
    if (batches.has(key)) {
      return { duplicate: true, total_jaap: row.totalJaap };
    }
    batches.add(key);
    const combined = row.currentMalaCount + delta;
    const malas = Math.floor(combined / 108);
    row.totalJaap += delta;
    row.totalMala += malas;
    row.totalJyoti += malas;
    row.currentMalaCount = combined % 108;
    const dKey = `${userId}:${jaapDate}`;
    daily.set(dKey, (daily.get(dKey) ?? 0) + delta);
    return { duplicate: false, total_jaap: row.totalJaap };
  };

  const transferGuest = ({ userId, migrationId, strategy, snapshot }) => {
    const row = ensureRow(userId, false);
    const mKey = `${userId}:${migrationId}`;
    if (imports.has(mKey)) {
      return { duplicate: true, strategy, total_jaap: row.totalJaap };
    }
    imports.add(mKey);
    if (strategy === 'keep_account') {
      return { duplicate: false, strategy, total_jaap: row.totalJaap };
    }
    const snap = sanitizeJaapState(snapshot);
    const combined = row.currentMalaCount + snap.currentMalaCount;
    const extraMalas = Math.floor(combined / 108);
    row.totalJaap += snap.totalJaap;
    row.totalMala += snap.totalMala + extraMalas;
    row.totalJyoti += snap.totalJyoti + extraMalas;
    row.currentMalaCount = combined % 108;
    for (const [d, c] of Object.entries(snap.dailyCounts)) {
      const dKey = `${userId}:${d}`;
      daily.set(dKey, (daily.get(dKey) ?? 0) + c);
    }
    return { duplicate: false, strategy, total_jaap: row.totalJaap };
  };

  const getGlobalTotals = (todayDate = '2027-01-02') => {
    let total_jaap = 0;
    let total_mala = 0;
    let total_jyoti = 0;
    let today_jaap = 0;
    let participants = 0;
    for (const row of stats.values()) {
      if (row.isAnonymous) continue;
      total_jaap += row.totalJaap;
      total_mala += row.totalMala;
      total_jyoti += row.totalJyoti;
      if (row.totalJaap > 0) participants += 1;
      today_jaap += daily.get(`${row.userId}:${todayDate}`) ?? 0;
    }
    return { total_jaap, total_mala, total_jyoti, today_jaap, participants };
  };

  return { stats, recordBatch, transferGuest, getGlobalTotals };
}

test('GLOBAL COUNTER: initial loading/error states never show fake zeros and retain last known verified values on refresh error', () => {
  const loadingInitial = resolveGlobalCounterView({
    status: 'loading',
    totals: null,
    lastKnownTotals: null,
    softLaunch: false,
  });
  assert.equal(loadingInitial.kind, 'loading');
  assert.equal(loadingInitial.totalJaap, null);

  const errorInitial = resolveGlobalCounterView({
    status: 'error',
    totals: null,
    lastKnownTotals: null,
    softLaunch: false,
  });
  assert.equal(errorInitial.kind, 'error');
  assert.equal(errorInitial.totalJaap, null);

  const verifiedTotals = { total_jaap: 549, total_mala: 5, total_jyoti: 5, today_jaap: 24, participants: 2 };
  const staleOnError = resolveGlobalCounterView({
    status: 'error',
    totals: null,
    lastKnownTotals: verifiedTotals,
    softLaunch: false,
  });
  assert.equal(staleOnError.kind, 'stale-error');
  assert.equal(staleOnError.totalJaap, 549);
  assert.equal(staleOnError.isStale, true);

  const softLaunchView = resolveGlobalCounterView({
    status: 'ready',
    totals: verifiedTotals,
    lastKnownTotals: verifiedTotals,
    softLaunch: true,
  });
  assert.equal(softLaunchView.kind, 'soft-launch');
  assert.equal(softLaunchView.totalJaap, null);
});

test('GLOBAL COUNTER: increments, concurrent users, duplicate batch retries, and privacy isolation remain exact', async () => {
  const server = createDualJaapServerModel();
  const userA = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
  const userB = 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb';
  const anonGuest = 'cccccccc-3333-4333-8333-cccccccccccc';

  // Concurrent increments across two registered users + anonymous isolation
  const b1 = '10000000-0000-4000-8000-000000000001';
  const b2 = '10000000-0000-4000-8000-000000000002';
  const b3 = '10000000-0000-4000-8000-000000000003';
  await Promise.all([
    Promise.resolve(server.recordBatch({ userId: userA, batchId: b1, delta: 108 })),
    Promise.resolve(server.recordBatch({ userId: userB, batchId: b2, delta: 12 })),
    Promise.resolve(server.recordBatch({ userId: anonGuest, batchId: b3, delta: 50, isAnonymous: true })),
  ]);

  // Duplicate retry for User A must never double count either Personal or Global
  const retry = server.recordBatch({ userId: userA, batchId: b1, delta: 108 });
  assert.equal(retry.duplicate, true);

  const globals = server.getGlobalTotals();
  assert.deepEqual(globals, {
    total_jaap: 120,
    total_mala: 1,
    total_jyoti: 1,
    today_jaap: 120,
    participants: 2,
  });

  // Unauthenticated public fetch strips PII/malicious keys
  const minimized = await fetchPublicGlobalJaapTotals({
    url: 'https://tbxnnhmkwtohcxlwhzza.supabase.co',
    anonKey: 'sb_publishable_example',
    softLaunch: 'false',
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          ...globals,
          user_id: userA,
          email: 'hidden@example.com',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
  });
  assert.equal(minimized.configured, true);
  assert.equal('user_id' in minimized.totals, false);
  assert.equal('email' in minimized.totals, false);
  assert.equal(sanitizeGlobalTotals(null), null);
});

test('GLOBAL COUNTER: throttle avoids focus/render spam while forcing refresh after persisted server mutation', () => {
  const baseTime = 1_700_000_000_000;
  assert.equal(shouldRefreshGlobalTotals({ lastFetchedAt: 0, now: baseTime }), true);
  assert.equal(shouldRefreshGlobalTotals({ lastFetchedAt: baseTime, now: baseTime + 3000, inFlight: true, force: true }), false);
  assert.equal(shouldRefreshGlobalTotals({ lastFetchedAt: baseTime, now: baseTime + 3000, force: false }), false);
  assert.equal(shouldRefreshGlobalTotals({ lastFetchedAt: baseTime, now: baseTime + GLOBAL_REFRESH_COOLDOWN_MS, force: false }), true);
  assert.equal(shouldRefreshGlobalTotals({ lastFetchedAt: baseTime, now: baseTime + 100, force: true }), true);
});

test('PERSONAL COUNTER: handles guest, registered, reload restoration, offline sync, and loading/error without fake zeros', () => {
  // Unhydrated loading never returns fake 0
  const unhydrated = resolvePersonalCounterView({
    ready: false,
    status: 'ready',
    state: EMPTY_JAAP_STATE,
    lastKnownState: null,
    isRegistered: false,
    mountedTodayKey: '2027-01-02',
  });
  assert.equal(unhydrated.kind, 'loading');
  assert.equal(unhydrated.totalJaap, null);
  assert.equal(unhydrated.modeBadge, 'Guest Personal Jaap');

  // Guest completes 1 Jaap, then reaches 108 on reload
  let guest = addOneJaap(EMPTY_JAAP_STATE, new Date('2027-01-02T08:00:00+05:30'));
  assert.equal(guest.totalJaap, 1);
  for (let i = 1; i < 108; i += 1) {
    guest = addOneJaap(guest, new Date('2027-01-02T08:05:00+05:30'));
  }
  const restoredGuest = sanitizeJaapState(JSON.parse(JSON.stringify(guest)));
  const guestView = resolvePersonalCounterView({
    ready: true,
    status: 'ready',
    state: restoredGuest,
    lastKnownState: null,
    isRegistered: false,
    mountedTodayKey: '2027-01-02',
  });
  assert.equal(guestView.kind, 'ready');
  assert.equal(guestView.modeBadge, 'Guest Personal Jaap');
  assert.equal(guestView.totalJaap, 108);
  assert.equal(guestView.totalMala, 1);
  assert.equal(guestView.currentMalaCount, 0);

  // Registered account loading before cache shows loading (not fake 0); after snapshot shows My Account Jaap
  const regLoading = resolvePersonalCounterView({
    ready: true,
    status: 'loading',
    state: EMPTY_JAAP_STATE,
    lastKnownState: null,
    isRegistered: true,
    mountedTodayKey: '2027-01-02',
  });
  assert.equal(regLoading.kind, 'loading');
  assert.equal(regLoading.totalJaap, null);
  assert.equal(regLoading.modeBadge, 'My Account Jaap');

  const regSaved = { totalJaap: 432, totalMala: 4, totalJyoti: 4, currentMalaCount: 0, dailyCounts: { '2027-01-02': 12 } };
  const regStale = resolvePersonalCounterView({
    ready: true,
    status: 'error',
    state: regSaved,
    lastKnownState: regSaved,
    isRegistered: true,
    mountedTodayKey: '2027-01-02',
  });
  assert.equal(regStale.kind, 'stale-error');
  assert.equal(regStale.totalJaap, 432);
  assert.equal(regStale.modeBadge, 'My Account Jaap');
});

test('TRANSFER & OFFLINE: Keep Account Separate, Merge idempotency, interrupted retry, and offline queue flush stay exact', () => {
  const server = createDualJaapServerModel();
  const userId = 'dddddddd-4444-4444-8444-dddddddddddd';
  const existingBatch = '20000000-0000-4000-8000-000000000001';
  const migrationIdKeep = '30000000-0000-4000-8000-000000000001';
  const migrationIdMerge = '30000000-0000-4000-8000-000000000002';

  // Pre-existing account has 50 Jaap
  server.recordBatch({ userId, batchId: existingBatch, delta: 50 });
  const guestLocal = {
    totalJaap: 65,
    totalMala: 0,
    totalJyoti: 0,
    currentMalaCount: 65,
    dailyCounts: { '2027-01-02': 65 },
    lastUpdated: '2027-01-02T09:00:00Z',
  };

  // Strategy 1: Keep Account Separate -> account stays 50, global stays 50, guest preserved separately
  const keepResult = server.transferGuest({
    userId,
    migrationId: migrationIdKeep,
    strategy: 'keep_account',
    snapshot: guestLocal,
  });
  assert.equal(keepResult.total_jaap, 50);
  assert.equal(server.getGlobalTotals().total_jaap, 50);

  // If user does not add more guest Jaap, prior kept_account decision prevents nagging re-prompts
  const fp = createGuestSnapshotFingerprint(guestLocal);
  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot: guestLocal,
      accountSnapshot: { totalJaap: 50, totalMala: 0, totalJyoti: 0, currentMalaCount: 50, dailyCounts: {} },
      decision: { status: 'kept_account', fingerprint: fp, migrationId: migrationIdKeep, updatedAt: '2027-01-02T09:01:00Z' },
      trigger: 'interactive_sign_in',
    }),
    'none',
  );

  // Strategy 2: Merge -> 50 + 65 = 115 Jaap (1 Mala, 7/108), idempotent on interrupted replay
  const mergePreview = computeMergedJaapPreview(
    { totalJaap: 50, totalMala: 0, totalJyoti: 0, currentMalaCount: 50, dailyCounts: { '2027-01-02': 50 } },
    guestLocal,
  );
  assert.deepEqual(mergePreview, { totalJaap: 115, totalMala: 1, totalJyoti: 1, currentMalaCount: 7 });

  const mergeFirst = server.transferGuest({
    userId,
    migrationId: migrationIdMerge,
    strategy: 'merge',
    snapshot: guestLocal,
  });
  const mergeRetry = server.transferGuest({
    userId,
    migrationId: migrationIdMerge,
    strategy: 'merge',
    snapshot: guestLocal,
  });
  assert.equal(mergeFirst.duplicate, false);
  assert.equal(mergeFirst.total_jaap, 115);
  assert.equal(mergeRetry.duplicate, true);
  assert.equal(mergeRetry.total_jaap, 115);
  assert.equal(server.getGlobalTotals().total_jaap, 115);

  // Offline queue -> sealed batch flush updates server + global totals without duplicate
  const offlineBatchId = '40000000-0000-4000-8000-000000000001';
  let queue = enqueueCompactOfflineJaap([], {
    requestId: offlineBatchId,
    userId,
    jaapDate: '2027-01-02',
    createdAt: '2027-01-02T09:10:00Z',
  });
  queue = enqueueCompactOfflineJaap(queue, {
    requestId: '40000000-0000-4000-8000-000000000002',
    userId,
    jaapDate: '2027-01-02',
    createdAt: '2027-01-02T09:10:05Z',
  });
  assert.equal(countPendingOfflineJaap(queue, userId), 2);
  queue = sealOfflineBatch(queue, offlineBatchId);
  const exported = exportQueuedBatchesForTransfer(queue, userId);
  assert.equal(exported[0].delta, 2);

  // Server has NOT received offline batch yet -> Global remains 115
  assert.equal(server.getGlobalTotals().total_jaap, 115);

  // Online sync commits batch -> both Personal & Global advance to 117
  server.recordBatch({ userId, batchId: exported[0].batchId, delta: exported[0].delta, jaapDate: exported[0].jaapDate });
  server.recordBatch({ userId, batchId: exported[0].batchId, delta: exported[0].delta, jaapDate: exported[0].jaapDate });
  queue = removeQueuedJaap(queue, offlineBatchId);
  assert.equal(countPendingOfflineJaap(queue, userId), 0);
  assert.equal(server.getGlobalTotals().total_jaap, 117);

  // Reload with active OAuth callback preserves pending transfer prompt trigger
  const pkceCallback = parseAuthCallbackState('?code=oauth-code', '');
  const pkg = buildPendingGuestTransfer({
    sourceKind: 'local_guest',
    snapshot: guestLocal,
    migrationId: migrationIdMerge,
  });
  assert.equal(
    resolveInitialActivationTrigger({
      callbackInfo: pkceCallback,
      callbackSession: { user: { id: userId, is_anonymous: false } },
      currentSession: { user: { id: userId, is_anonymous: false } },
      rawPendingTransfer: pkg,
    }),
    'interactive_sign_in',
  );
});

test('UI, formatting, Keep Account preservation, responsive layout, and accessibility contracts', () => {
  // Exact Gujarati & English labels
  assert.equal(DUAL_COUNTER_COPY.global.label, 'Total Ram Naam Jaap');
  assert.equal(DUAL_COUNTER_COPY.global.supportingGu, 'સંપૂર્ણ પ્લેટફોર્મ પર અત્યાર સુધી થયેલા કુલ શ્રી રામ નામ જાપ');
  assert.equal(DUAL_COUNTER_COPY.personal.label, 'My Personal Jaap');
  assert.equal(DUAL_COUNTER_COPY.personal.supportingGu, 'તમારા દ્વારા અત્યાર સુધી થયેલા કુલ જાપ');
  assert.equal(resolvePersonalModeBadge(false), 'Guest Personal Jaap');
  assert.equal(resolvePersonalModeBadge(true), 'My Account Jaap');

  // Indian number formatting for large values
  assert.equal(formatIndianNumber(12345678, 'en'), '1,23,45,678');
  assert.equal(formatIndianNumber(0, 'en'), '0');
  assert.equal(formatIndianNumber(null, 'en'), '—');

  // DualJaapCounters markup & accessibility invariants
  assert.match(dualComponentSource, /GLOBAL RAM NAAM JAAP|DUAL_COUNTER_COPY\.global\.kicker/);
  assert.match(dualComponentSource, /DUAL_COUNTER_COPY\.global\.label/);
  assert.match(dualComponentSource, /DUAL_COUNTER_COPY\.global\.supportingGu/);
  assert.match(dualComponentSource, /DUAL_COUNTER_COPY\.personal\.label/);
  assert.match(dualComponentSource, /DUAL_COUNTER_COPY\.personal\.supportingGu/);
  assert.match(dualComponentSource, /aria-busy=\{globalView\.kind === 'loading'\}/);
  assert.match(dualComponentSource, /aria-busy=\{personalView\.kind === 'loading'\}/);
  assert.match(dualComponentSource, /data-testid="personal-mode-badge"/);
  assert.match(dualComponentSource, /memo\(DualJaapCounters\)/);

  // RamJyotiApp wires DualJaapCounters cleanly, preserves STORAGE_KEY on keep_account, and refreshes Global on offline flush
  assert.match(appSource, /<DualJaapCounters/);
  assert.doesNotMatch(appSource, /hero-global-live/);
  assert.match(appSource, /if \(strategy === 'merge'\) \{\s*localStorage\.removeItem\(PENDING_GUEST_TRANSFER_KEY\);\s*localStorage\.removeItem\(STORAGE_KEY\);/);
  assert.match(appSource, /else \{\s*localStorage\.removeItem\(PENDING_GUEST_TRANSFER_KEY\);\s*if \(transferPkg\.snapshot\.totalJaap > 0\) \{\s*safeWriteStorage\(STORAGE_KEY,/);
  assert.match(appSource, /if \(!result\.duplicate\) \{\s*void refreshGlobalTotals\(\{ force: true \}\);\s*\}/);
  assert.match(appSource, /if \(choice === 'merge'\) \{\s*void refreshGlobalTotals\(\{ force: true \}\);\s*\}/);

  // Responsive & CLS-safe styles
  assert.match(cssSource, /\.dual-counters-grid\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(cssSource, /\.dual-counter-number-slot\{min-height:58px/);
  assert.match(cssSource, /@media\(max-width:780px\)\{[\s\S]*?\.dual-counters-grid\{grid-template-columns:1fr/);
  assert.match(cssSource, /@media\(max-width:350px\)\{[\s\S]*?\.dual-counter-meta-row\.is-three\{grid-template-columns:1fr\}/);
});

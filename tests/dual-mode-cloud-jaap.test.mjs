import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  countPendingOfflineJaap,
  enqueueCompactOfflineJaap,
  exportQueuedBatchesForTransfer,
  isNonRetryableSyncError,
  removeQueuedJaap,
  removeQueuedJaapForUser,
  sanitizeOfflineQueue,
  sealOfflineBatch,
} from '../lib/offline-jaap.js';
import {
  buildPendingGuestTransfer,
  computeMergedJaapPreview,
  createGuestSnapshotFingerprint,
  resolveGuestTransferConflict,
  sanitizePendingGuestTransfer,
} from '../lib/guest-import.js';
import {
  beginCloudSnapshotRequest,
  commitCloudSnapshot,
  createSnapshotStateTracker,
  resolveAuthStateTransition,
  shouldAcceptCloudSnapshot,
  transitionSnapshotIdentity,
  withTabLock,
} from '../lib/jaap-sync.js';

const migrationSql = await readFile(
  new URL('../supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql', import.meta.url),
  'utf8',
);
const browserClient = await readFile(new URL('../lib/supabase-browser.ts', import.meta.url), 'utf8');
const accountUi = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');
const appUi = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
const css = await readFile(new URL('../app/globals.css', import.meta.url), 'utf8');

/**
 * Deterministic in-memory model of the hardened Phase 17A.16C PostgreSQL
 * record_jaap_batch + transfer_guest_jaap_to_account state machine.
 */
function createCloudSim() {
  const users = new Map();
  const batches = new Set(); // durable primary key: `${userId}:${batchId}`
  const importsByMigration = new Set(); // unique: `${userId}:${migrationId}`
  const importsByGuest = new Map(); // unique: sourceGuestUserId -> targetUserId

  const ensureUser = (userId, isAnonymous = false) => {
    if (!users.has(userId)) {
      users.set(userId, {
        userId,
        isAnonymous,
        totalJaap: 0,
        totalMala: 0,
        totalJyoti: 0,
        currentMalaCount: 0,
        syncVersion: 0,
        dailyCounts: /** @type {Record<string, number>} */ ({}),
      });
    }
    return users.get(userId);
  };

  const recordBatch = (userId, batchId, delta, jaapDate, isAnonymous = false) => {
    const u = ensureUser(userId, isAnonymous);
    const key = `${userId}:${batchId}`;
    if (batches.has(key)) {
      return {
        duplicate: true,
        totalJaap: u.totalJaap,
        totalMala: u.totalMala,
        totalJyoti: u.totalJyoti,
        currentMalaCount: u.currentMalaCount,
        syncVersion: u.syncVersion,
        todayJaap: u.dailyCounts[jaapDate] ?? 0,
      };
    }
    batches.add(key);
    const combined = u.currentMalaCount + delta;
    const completed = Math.floor(combined / 108);
    u.totalJaap += delta;
    u.totalMala += completed;
    u.totalJyoti += completed;
    u.currentMalaCount = combined % 108;
    u.syncVersion += 1;
    u.dailyCounts[jaapDate] = (u.dailyCounts[jaapDate] ?? 0) + delta;
    return {
      duplicate: false,
      totalJaap: u.totalJaap,
      totalMala: u.totalMala,
      totalJyoti: u.totalJyoti,
      currentMalaCount: u.currentMalaCount,
      syncVersion: u.syncVersion,
      todayJaap: u.dailyCounts[jaapDate],
    };
  };

  const transferGuest = ({
    targetUserId,
    targetIsAnonymous = false,
    migrationId,
    sourceUserId = null,
    sourceIsAnonymous = true,
    snapshot = null,
    strategy = 'merge',
    offlineBatches = [],
  }) => {
    if (targetIsAnonymous) throw new Error('42501: Registered account required');
    if (sourceUserId && !sourceIsAnonymous) throw new Error('42501: Only anonymous guest sessions can be transferred');
    const target = ensureUser(targetUserId, false);
    const migKey = `${targetUserId}:${migrationId}`;
    if (importsByMigration.has(migKey) || (sourceUserId && importsByGuest.get(sourceUserId) === targetUserId)) {
      return { duplicate: true, strategy, totalJaap: target.totalJaap, totalMala: target.totalMala, currentMalaCount: target.currentMalaCount };
    }
    if (sourceUserId && importsByGuest.has(sourceUserId) && importsByGuest.get(sourceUserId) !== targetUserId) {
      throw new Error('42501: Guest session has already been transferred to another account');
    }

    let addTotal = 0;
    let addMala = 0;
    let addJyoti = 0;
    let addCurrent = 0;
    /** @type {Record<string, number>} */
    const addDaily = {};

    if (sourceUserId && users.has(sourceUserId)) {
      const src = users.get(sourceUserId);
      addTotal = src.totalJaap;
      addMala = src.totalMala;
      addJyoti = src.totalJyoti;
      addCurrent = src.currentMalaCount;
      Object.assign(addDaily, src.dailyCounts);
    }

    for (const b of offlineBatches) {
      const seenInTarget = batches.has(`${targetUserId}:${b.batchId}`);
      const seenInSource = sourceUserId ? batches.has(`${sourceUserId}:${b.batchId}`) : false;
      if (!seenInTarget && !seenInSource) {
        const comb = addCurrent + b.delta;
        const extra = Math.floor(comb / 108);
        addTotal += b.delta;
        addMala += extra;
        addJyoti += extra;
        addCurrent = comb % 108;
        addDaily[b.jaapDate] = (addDaily[b.jaapDate] ?? 0) + b.delta;
        if (strategy === 'merge') {
          batches.add(`${targetUserId}:${b.batchId}`);
        }
      }
    }

    if (addTotal === 0 && snapshot) {
      if (snapshot.totalMala !== snapshot.totalJyoti || snapshot.totalMala * 108 + snapshot.currentMalaCount > snapshot.totalJaap) {
        throw new Error('Inconsistent Mala/Jyoti totals');
      }
      addTotal = snapshot.totalJaap;
      addMala = snapshot.totalMala;
      addJyoti = snapshot.totalJyoti;
      addCurrent = snapshot.currentMalaCount;
      Object.assign(addDaily, snapshot.dailyCounts ?? {});
    }

    importsByMigration.add(migKey);
    if (sourceUserId) importsByGuest.set(sourceUserId, targetUserId);
    if (strategy === 'keep_account') {
      return { duplicate: false, strategy, totalJaap: target.totalJaap, totalMala: target.totalMala, currentMalaCount: target.currentMalaCount };
    }

    const comb = target.currentMalaCount + addCurrent;
    const extra = Math.floor(comb / 108);
    target.totalJaap += addTotal;
    target.totalMala += addMala + extra;
    target.totalJyoti += addJyoti + extra;
    target.currentMalaCount = comb % 108;
    target.syncVersion += 1;
    for (const [d, c] of Object.entries(addDaily)) {
      target.dailyCounts[d] = (target.dailyCounts[d] ?? 0) + c;
    }
    return {
      duplicate: false,
      strategy,
      totalJaap: target.totalJaap,
      totalMala: target.totalMala,
      totalJyoti: target.totalJyoti,
      currentMalaCount: target.currentMalaCount,
      syncVersion: target.syncVersion,
    };
  };

  return { users, batches, recordBatch, transferGuest };
}

test('compact offline queue batches same-day taps, freezes sealed batches, and quarantines non-retryable errors', () => {
  const b1 = '11111111-1111-4111-8111-111111111111';
  const b2 = '22222222-2222-4222-8222-222222222222';
  const u1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  let q = enqueueCompactOfflineJaap([], {
    requestId: b1,
    userId: u1,
    jaapDate: '2026-12-19',
    createdAt: '2026-12-19T10:00:00.000Z',
  });
  q = enqueueCompactOfflineJaap(q, {
    requestId: '33333333-3333-4333-8333-333333333333',
    userId: u1,
    jaapDate: '2026-12-19',
    createdAt: '2026-12-19T10:00:01.000Z',
  });
  q = enqueueCompactOfflineJaap(q, {
    requestId: '44444444-4444-4444-8444-444444444444',
    userId: u1,
    jaapDate: '2026-12-19',
    createdAt: '2026-12-19T10:00:02.000Z',
  });

  assert.equal(q.length, 1);
  assert.equal(q[0].requestId, b1);
  assert.equal(q[0].delta, 3);
  assert.equal(countPendingOfflineJaap(q, u1), 3);

  q = sealOfflineBatch(q, b1);
  q = enqueueCompactOfflineJaap(q, {
    requestId: b2,
    userId: u1,
    jaapDate: '2026-12-19',
    createdAt: '2026-12-19T10:00:05.000Z',
  });
  assert.equal(q.length, 2);
  assert.equal(q[0].delta, 3);
  assert.equal(q[1].requestId, b2);
  assert.equal(countPendingOfflineJaap(q, u1), 4);

  const batches = exportQueuedBatchesForTransfer(q, u1);
  assert.deepEqual(batches, [
    { batchId: b1, delta: 3, jaapDate: '2026-12-19' },
    { batchId: b2, delta: 1, jaapDate: '2026-12-19' },
  ]);
  assert.equal(removeQueuedJaapForUser(q, u1).length, 0);
  assert.equal(removeQueuedJaap(sanitizeOfflineQueue(q), b1).length, 1);

  assert.equal(isNonRetryableSyncError({ message: 'Invalid Jaap sync date window' }), true);
  assert.equal(isNonRetryableSyncError({ code: '22008', message: 'date/time field value out of range' }), true);
  assert.equal(isNonRetryableSyncError(new TypeError('Failed to fetch')), false);
});

test('IDEMP-01: retrying an old batch after >128 subsequent batches never duplicates Jaap totals', () => {
  const sim = createCloudSim();
  const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const oldBatchId = '00000000-0000-4000-8000-000000000001';

  const first = sim.recordBatch(userId, oldBatchId, 25, '2026-12-18');
  assert.equal(first.duplicate, false);
  assert.equal(first.totalJaap, 25);

  // Submit 200 newer batches (> 128 legacy recent_sync_ids limit).
  for (let i = 2; i <= 201; i += 1) {
    const id = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
    const res = sim.recordBatch(userId, id, 1, '2026-12-19');
    assert.equal(res.duplicate, false);
  }
  assert.equal(sim.users.get(userId).totalJaap, 225);

  // Retrying oldBatchId after 200 later batches must remain idempotent.
  const retry = sim.recordBatch(userId, oldBatchId, 25, '2026-12-18');
  assert.equal(retry.duplicate, true);
  assert.equal(retry.totalJaap, 225);
  assert.equal(sim.users.get(userId).syncVersion, 201);
});

test('simultaneous duplicate batch submissions and concurrent distinct batches for same user remain exact', async () => {
  const sim = createCloudSim();
  const userId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const dupBatchId = '12121212-1212-4121-8121-121212121212';

  // Two simultaneous attempts to submit the exact same batchId.
  const [r1, r2] = await Promise.all([
    withTabLock(`sync-${userId}`, async () => sim.recordBatch(userId, dupBatchId, 10, '2026-12-19')),
    withTabLock(`sync-${userId}`, async () => sim.recordBatch(userId, dupBatchId, 10, '2026-12-19')),
  ]);
  assert.equal([r1.duplicate, r2.duplicate].filter((d) => !d).length, 1);
  assert.equal(sim.users.get(userId).totalJaap, 10);

  // Concurrent distinct batches on the same account.
  const distinctIds = Array.from({ length: 10 }, (_, i) => `13131313-1313-4131-8131-${String(i).padStart(12, '0')}`);
  const results = await Promise.all(
    distinctIds.map((id) =>
      withTabLock(`sync-${userId}`, async () => {
        await Promise.resolve();
        return sim.recordBatch(userId, id, 1, '2026-12-19');
      }),
    ),
  );
  assert.equal(results.every((r) => !r.duplicate), true);
  assert.equal(sim.users.get(userId).totalJaap, 20);
  assert.equal(sim.users.get(userId).dailyCounts['2026-12-19'], 20);
  assert.equal(sim.users.get(userId).syncVersion, 11);
});

test('CONC-01: two guest tabs initializing simultaneously reuse one anonymous identity without replacement', async () => {
  let sharedStoredSession = null;
  let signInCalls = 0;

  const bootstrapGuestTab = async () =>
    withTabLock('mrj-anon-bootstrap-lock-test', async () => {
      if (sharedStoredSession) return sharedStoredSession;
      // Yield to expose any unsynchronized race window.
      await Promise.resolve();
      signInCalls += 1;
      sharedStoredSession = { userId: `anon-${signInCalls}`, isAnonymous: true };
      return sharedStoredSession;
    });

  const [tab1Session, tab2Session] = await Promise.all([bootstrapGuestTab(), bootstrapGuestTab()]);
  assert.equal(signInCalls, 1);
  assert.equal(tab1Session.userId, 'anon-1');
  assert.equal(tab2Session.userId, 'anon-1');
});

test('auth state transitions preserve guest data on unexpected replacement or sign-out', () => {
  assert.equal(
    resolveAuthStateTransition({
      event: 'PASSWORD_RECOVERY',
      currentUserId: null,
      nextUserId: 'reg-1',
    }),
    'recovery',
  );
  assert.equal(
    resolveAuthStateTransition({
      event: 'SIGNED_IN',
      currentUserId: null,
      nextUserId: 'anon-1',
      nextIsAnonymous: true,
    }),
    'activate',
  );
  assert.equal(
    resolveAuthStateTransition({
      event: 'SIGNED_IN',
      currentUserId: 'anon-1',
      currentIsAnonymous: true,
      nextUserId: 'anon-2',
      nextIsAnonymous: true,
      currentTotalJaap: 42,
    }),
    'preserve_anonymous_and_activate',
  );
  assert.equal(
    resolveAuthStateTransition({
      event: 'SIGNED_OUT',
      currentUserId: 'anon-1',
      currentIsAnonymous: true,
      nextUserId: null,
      currentTotalJaap: 42,
    }),
    'preserve_anonymous_and_deactivate',
  );
  assert.equal(
    resolveAuthStateTransition({
      event: 'TOKEN_REFRESHED',
      currentUserId: 'reg-1',
      currentIsAnonymous: false,
      nextUserId: 'reg-1',
      nextIsAnonymous: false,
    }),
    'refresh_current',
  );
});

test('TRANSFER-01 & SQL-02: guest offline queue preserved on transfer, conflict retries idempotently, and concurrent transfer collision caught safely', () => {
  const sim = createCloudSim();
  const guestId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const regA = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const regB = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const migId1 = '77777777-7777-4777-8777-777777777777';
  const migId2 = '88888888-8888-4888-8888-888888888888';

  // Cloud guest already has 50 Jaap, and registered account A has 107 Jaap.
  sim.recordBatch(guestId, '10000000-0000-4000-8000-000000000001', 50, '2026-12-18', true);
  sim.recordBatch(regA, '20000000-0000-4000-8000-000000000001', 107, '2026-12-18', false);

  // Guest also made 15 offline taps before signing into regA (10 in new un-synced batch, 5 in an ACK-lost batch).
  sim.recordBatch(guestId, '30000000-0000-4000-8000-000000000001', 5, '2026-12-19', true);
  // Guest cloud now has 55; client still holds the ACK-lost 5-jaap batch + 10-jaap unseen offline batch.
  const offlineBatches = [
    { batchId: '30000000-0000-4000-8000-000000000001', delta: 5, jaapDate: '2026-12-19' },
    { batchId: '30000000-0000-4000-8000-000000000002', delta: 10, jaapDate: '2026-12-19' },
  ];

  // Transfer merge must fold the 10 unseen offline Jaap without double-counting the 5 ACK-lost Jaap.
  // Total = 107 (regA) + 55 (guest cloud) + 10 (unseen offline) = 172 (1 Mala, 64/108).
  const merged = sim.transferGuest({
    targetUserId: regA,
    migrationId: migId1,
    sourceUserId: guestId,
    sourceIsAnonymous: true,
    strategy: 'merge',
    offlineBatches,
  });
  assert.equal(merged.duplicate, false);
  assert.equal(merged.totalJaap, 172);
  assert.equal(merged.totalMala, 1);
  assert.equal(merged.totalJyoti, 1);
  assert.equal(merged.currentMalaCount, 64);

  // Retrying the transfer or claiming from a different migrationId for the same user stays idempotent.
  const retry = sim.transferGuest({
    targetUserId: regA,
    migrationId: migId1,
    sourceUserId: guestId,
    sourceIsAnonymous: true,
    strategy: 'merge',
    offlineBatches,
  });
  assert.equal(retry.duplicate, true);
  assert.equal(retry.totalJaap, 172);

  // Another registered account regB attempting to claim the already-transferred guestId fails cleanly (42501).
  assert.throws(
    () =>
      sim.transferGuest({
        targetUserId: regB,
        migrationId: migId2,
        sourceUserId: guestId,
        sourceIsAnonymous: true,
        strategy: 'merge',
      }),
    /42501/,
  );

  // Invalid snapshot invariant mala*108 + currentMala > totalJaap must be rejected.
  assert.throws(
    () =>
      sim.transferGuest({
        targetUserId: regB,
        migrationId: '99999999-9999-4999-8999-999999999999',
        snapshot: { totalJaap: 108, totalMala: 1, totalJyoti: 1, currentMalaCount: 50, dailyCounts: { '2026-12-19': 108 } },
        strategy: 'merge',
      }),
    /Inconsistent Mala\/Jyoti totals/,
  );
});

test('multi-tab sync guard rejects regressive sync_version for the same user and serializes locks', async () => {
  assert.equal(
    shouldAcceptCloudSnapshot({
      currentVersion: 5,
      nextVersion: 3,
      currentUserId: 'user-a',
      nextUserId: 'user-a',
    }),
    false,
  );
  assert.equal(
    shouldAcceptCloudSnapshot({
      currentVersion: 5,
      nextVersion: 5,
      currentUserId: 'user-a',
      nextUserId: 'user-a',
    }),
    true,
  );
  assert.equal(
    shouldAcceptCloudSnapshot({
      currentVersion: 5,
      nextVersion: 1,
      currentUserId: 'user-a',
      nextUserId: 'user-b',
    }),
    true,
  );

  const result = await withTabLock('test-lock', async () => 'locked-ok');
  assert.equal(result, 'locked-ok');
});

test('guest transfer packaging, conflict resolution, and keep_account decisions stay safe', () => {
  const validPkg = buildPendingGuestTransfer({
    sourceUserId: '123e4567-e89b-12d3-a456-426614174000',
    sourceKind: 'anonymous_cloud',
    snapshot: { totalJaap: 110, totalMala: 1, totalJyoti: 1, currentMalaCount: 2, dailyCounts: { '2026-12-19': 110 } },
    queuedBatches: [{ batchId: '323e4567-e89b-12d3-a456-426614174000', delta: 2, jaapDate: '2026-12-19' }],
    migrationId: '223e4567-e89b-12d3-a456-426614174000',
  });
  assert.ok(validPkg);
  assert.equal(validPkg.queuedBatches?.length, 1);
  assert.ok(sanitizePendingGuestTransfer(validPkg));

  assert.equal(
    buildPendingGuestTransfer({
      sourceUserId: '123e4567-e89b-12d3-a456-426614174000',
      // @ts-expect-error runtime guard against merging registered account snapshots
      sourceKind: 'registered',
      snapshot: { totalJaap: 10, totalMala: 0, totalJyoti: 0, currentMalaCount: 10, dailyCounts: { '2026-12-19': 10 } },
      migrationId: '223e4567-e89b-12d3-a456-426614174000',
    }),
    null,
  );

  const conflictInteractive = resolveGuestTransferConflict({
    guestSnapshot: validPkg.snapshot,
    accountSnapshot: { totalJaap: 107, totalMala: 0, totalJyoti: 0, currentMalaCount: 107, dailyCounts: { '2026-12-18': 107 } },
    decision: null,
    trigger: 'interactive_sign_in',
  });
  assert.equal(conflictInteractive, 'conflict_prompt');

  const preview = computeMergedJaapPreview(
    { totalJaap: 107, totalMala: 0, totalJyoti: 0, currentMalaCount: 107, dailyCounts: { '2026-12-18': 107 } },
    validPkg.snapshot,
  );
  assert.deepEqual(preview, { totalJaap: 217, totalMala: 2, totalJyoti: 2, currentMalaCount: 1 });

  const fp = createGuestSnapshotFingerprint(validPkg.snapshot);
  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot: validPkg.snapshot,
      accountSnapshot: { totalJaap: 107, totalMala: 0, totalJyoti: 0, currentMalaCount: 107, dailyCounts: { '2026-12-18': 107 } },
      decision: { status: 'kept_account', fingerprint: fp, updatedAt: '2026-12-19T10:00:00.000Z' },
      trigger: 'interactive_sign_in',
    }),
    'none',
  );
});

test('Phase 17A.16C SQL migration enforces durable jaap_sync_batches, privacy-aligned globals, invariant bounds, and JWT isolation', () => {
  assert.match(migrationSql, /create table if not exists public\.jaap_sync_batches\s*\(/i);
  assert.match(migrationSql, /primary key\s*\(\s*user_id,\s*batch_id\s*\)/i);
  assert.match(migrationSql, /insert into public\.jaap_sync_batches\(/i);
  assert.match(migrationSql, /on conflict\s*\(\s*user_id,\s*batch_id\s*\)\s*do nothing/i);
  assert.doesNotMatch(migrationSql, /if p_batch_id = any\(/i);
  assert.doesNotMatch(migrationSql, /insert into public\.jaap_events/i);
  assert.match(migrationSql, /coalesce\(s\.is_anonymous_owner,\s*false\)\s*=\s*false/i);
  assert.match(migrationSql, /\(v_mala\s*\*\s*108\s*\+\s*v_current\)\s*>\s*v_total/i);
  assert.match(migrationSql, /when unique_violation then/i);
  assert.match(migrationSql, /p_offline_batches jsonb default '\[\]'::jsonb/i);
  assert.match(migrationSql, /delete from public\.jaap_sync_batches where user_id = v_user/i);
  assert.match(migrationSql, /as restrictive/i);
  assert.match(migrationSql, /sankalp_plans_registered_only/i);
  assert.match(migrationSql, /ram_wall_registered_only/i);
  assert.match(migrationSql, /guest_imports_registered_only/i);
  assert.match(migrationSql, /revoke all on function public\.record_jaap_batch\(uuid, integer, date\) from public, anon/i);
  assert.match(migrationSql, /revoke all on function public\.transfer_guest_jaap_to_account\(uuid, uuid, jsonb, text, jsonb\) from public, anon/i);
});

test('UI, browser client, and CSS implement session serialization, focus trap, offline isolation, and 320px header fit', () => {
  assert.match(browserClient, /signInAsGuestAnonymously[\s\S]*?getSupabaseBrowserClient\(\)/);
  assert.match(browserClient, /p_offline_batches:\s*offlineBatches/);
  assert.match(appUi, /withTabLock\('mrj-anon-bootstrap-lock'/);
  assert.match(appUi, /resolveAuthStateTransition\(/);
  assert.match(appUi, /isNonRetryableSyncError\(error\)/);
  assert.match(appUi, /transferModalRef/);
  assert.match(appUi, /registeredSession = isRegisteredSession\(session\) \? session : null/);
  assert.match(appUi, /<PhaseFiveTools language=\{language\} session=\{registeredSession\} jaapState=\{state\} \/>/);
  assert.match(appUi, /<PhaseSixAdmin language=\{language\} session=\{registeredSession\} \/>/);
  assert.match(css, /@media\(max-width:370px\)\{[^\n]*\.brand\{flex:1 1 auto;min-width:0;overflow:hidden\}/);
  assert.match(accountUi, /guestCloudNotice/);
  assert.doesNotMatch(accountUi, /localStorage/);
  assert.doesNotMatch(accountUi, /console\./);
});

test('BUG-16D-01: user-scoped snapshot tracker accepts lower sync_version on Guest -> Registered transition and blocks stale snapshots', () => {
  const tracker = createSnapshotStateTracker();
  const guestA = 'guest-a-uuid';
  const regMerge = 'reg-merge-uuid';
  const guestB = 'guest-b-uuid';
  const regKeep = 'reg-keep-uuid';

  // Case 1: Guest sync_version 8 -> Registered sync_version 2 (Test 4A Tab A & Tab B).
  transitionSnapshotIdentity(tracker, guestA);
  const gReq = beginCloudSnapshotRequest(tracker, guestA);
  assert.equal(commitCloudSnapshot(tracker, { userId: guestA, epoch: gReq.epoch, nextVersion: 8 }), true);

  transitionSnapshotIdentity(tracker, regMerge);
  const rReq = beginCloudSnapshotRequest(tracker, regMerge);
  // Delayed old Guest v8/v9 response arriving after Registered login must be REJECTED.
  assert.equal(commitCloudSnapshot(tracker, { userId: guestA, epoch: gReq.epoch, nextVersion: 9 }), false);
  // Registered account's lower sync_version 1 & 2 must be ACCEPTED immediately.
  assert.equal(commitCloudSnapshot(tracker, { userId: regMerge, epoch: rReq.epoch, nextVersion: 1 }), true);
  assert.equal(commitCloudSnapshot(tracker, { userId: regMerge, epoch: rReq.epoch, nextVersion: 2 }), true);
  // Stale same-user v1 arriving after v2 must be REJECTED, while v3 is ACCEPTED.
  assert.equal(commitCloudSnapshot(tracker, { userId: regMerge, epoch: rReq.epoch, nextVersion: 1 }), false);
  assert.equal(commitCloudSnapshot(tracker, { userId: regMerge, epoch: rReq.epoch, nextVersion: 3 }), true);

  // Case 2: Sign-out -> delayed Registered response rejected -> Guest Mode -> new anonymous identity v1 accepted.
  transitionSnapshotIdentity(tracker, null);
  assert.equal(commitCloudSnapshot(tracker, { userId: regMerge, epoch: rReq.epoch, nextVersion: 4 }), false);

  transitionSnapshotIdentity(tracker, guestB);
  const gBReq = beginCloudSnapshotRequest(tracker, guestB);
  assert.equal(commitCloudSnapshot(tracker, { userId: guestB, epoch: gBReq.epoch, nextVersion: 3 }), true);

  // Case 3: Guest sync_version 3 -> Registered sync_version 1 (Test 4B Keep account data only).
  transitionSnapshotIdentity(tracker, regKeep);
  const rKeepReq = beginCloudSnapshotRequest(tracker, regKeep);
  assert.equal(commitCloudSnapshot(tracker, { userId: regKeep, epoch: rKeepReq.epoch, nextVersion: 1 }), true);
  assert.equal(tracker.versionsByUser.get(guestB), undefined);
  assert.equal(tracker.versionsByUser.get(regKeep), 1);

  // Case 4: Same user signing out and back in starts a fresh epoch so delayed pre-signout v2 is rejected.
  const staleRegReq = beginCloudSnapshotRequest(tracker, regKeep);
  transitionSnapshotIdentity(tracker, null);
  transitionSnapshotIdentity(tracker, regKeep);
  assert.equal(commitCloudSnapshot(tracker, { userId: regKeep, epoch: staleRegReq.epoch, nextVersion: 2 }), false);
  const freshRegReq = beginCloudSnapshotRequest(tracker, regKeep);
  assert.equal(commitCloudSnapshot(tracker, { userId: regKeep, epoch: freshRegReq.epoch, nextVersion: 1 }), true);
});

test('BUG-16D-01: cross-tab Combine both, Keep account, and Decide later transitions wire user-scoped isolation cleanly', () => {
  assert.match(appUi, /snapshotTrackerRef\s*=\s*useRef\(createSnapshotStateTracker\(\)\)/);
  assert.match(appUi, /transitionSnapshotIdentity\(snapshotTrackerRef\.current,\s*nextSession\.user\.id\)/);
  assert.match(appUi, /transitionSnapshotIdentity\(snapshotTrackerRef\.current,\s*null\)/);
  assert.match(appUi, /commitCloudSnapshot\(snapshotTrackerRef\.current,/);
  assert.match(appUi, /type:\s*'transfer_completed'/);
  assert.match(appUi, /PENDING_GUEST_TRANSFER_KEY && !event\.newValue/);
  assert.doesNotMatch(appUi, /syncVersionRef/);
});

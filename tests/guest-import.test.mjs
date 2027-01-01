import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  createGuestSnapshotFingerprint,
  getGuestImportDecisionKey,
  resolveGuestImportAction,
  sanitizeGuestImportDecision,
} from '../lib/guest-import.js';

const baseSnapshot = {
  totalJaap: 30,
  totalMala: 0,
  totalJyoti: 0,
  currentMalaCount: 28,
  dailyCounts: { '2026-12-12': 25, '2026-12-13': 5 },
};

test('fingerprint is deterministic regardless of daily key order or timestamp', () => {
  const reordered = {
    totalJaap: 30,
    totalMala: 0,
    totalJyoti: 0,
    currentMalaCount: 28,
    dailyCounts: { '2026-12-13': 5, '2026-12-12': 25 },
    lastUpdated: '2026-12-15T10:00:00.000Z',
  };
  assert.equal(createGuestSnapshotFingerprint(baseSnapshot), createGuestSnapshotFingerprint(reordered));
  assert.equal(getGuestImportDecisionKey('user-1'), 'mrj-guest-import-decision-v1:user-1');
});

test('Cancel records dismissal and prevents silent import on reload, relogin, and session restoration', () => {
  const fingerprint = createGuestSnapshotFingerprint(baseSnapshot);
  const dismissedDecision = { status: 'dismissed', fingerprint, updatedAt: '2026-12-15T10:00:00.000Z' };

  assert.equal(
    resolveGuestImportAction({ snapshot: baseSnapshot, decision: dismissedDecision, trigger: 'session_restore' }),
    'manual_only',
  );
  assert.equal(
    resolveGuestImportAction({ snapshot: baseSnapshot, decision: dismissedDecision, trigger: 'interactive_sign_in' }),
    'manual_only',
  );
});

test('Cancel does not block explicit manual import later', () => {
  const fingerprint = createGuestSnapshotFingerprint(baseSnapshot);
  const dismissedDecision = { status: 'dismissed', fingerprint, updatedAt: '2026-12-15T10:00:00.000Z' };

  assert.equal(
    resolveGuestImportAction({ snapshot: baseSnapshot, decision: dismissedDecision, trigger: 'manual_import' }),
    'import_now',
  );
});

test('Confirm prevents duplicate import on reload and session restoration', () => {
  const fingerprint = createGuestSnapshotFingerprint(baseSnapshot);
  const importedDecision = {
    status: 'imported',
    fingerprint,
    migrationId: '123e4567-e89b-12d3-a456-426614174000',
    updatedAt: '2026-12-15T10:00:00.000Z',
  };

  assert.equal(
    resolveGuestImportAction({ snapshot: baseSnapshot, decision: importedDecision, trigger: 'session_restore' }),
    'none',
  );
  assert.equal(
    resolveGuestImportAction({ snapshot: baseSnapshot, decision: importedDecision, trigger: 'interactive_sign_in' }),
    'none',
  );
  assert.equal(
    resolveGuestImportAction({ snapshot: { totalJaap: 0, totalMala: 0, totalJyoti: 0, currentMalaCount: 0, dailyCounts: {} }, decision: null, trigger: 'interactive_sign_in' }),
    'none',
  );
});

test('changed guest snapshot after dismissal never silently imports', () => {
  const dismissedDecision = {
    status: 'dismissed',
    fingerprint: createGuestSnapshotFingerprint(baseSnapshot),
    updatedAt: '2026-12-15T10:00:00.000Z',
  };
  const updatedSnapshot = {
    ...baseSnapshot,
    totalJaap: 32,
    currentMalaCount: 30,
    dailyCounts: { ...baseSnapshot.dailyCounts, '2026-12-15': 2 },
  };

  assert.equal(
    resolveGuestImportAction({ snapshot: updatedSnapshot, decision: dismissedDecision, trigger: 'session_restore' }),
    'manual_only',
  );
  assert.equal(
    resolveGuestImportAction({ snapshot: updatedSnapshot, decision: dismissedDecision, trigger: 'interactive_sign_in' }),
    'prompt',
  );
  assert.equal(sanitizeGuestImportDecision({ status: 'invalid', fingerprint: 'x' }), null);
});

test('account modal footnote distinguishes signed-in vs guest state and session restore never bypasses import consent', async () => {
  const accountUi = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');
  const appUi = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');

  assert.match(accountUi, /session \? t\.signedFooter : t\.guest/);
  assert.match(appUi, /'session_restore'/);
  assert.match(appUi, /manualImportSavedGuestJaap/);
  assert.doesNotMatch(appUi, /askBeforeImport\s*=\s*false|activateAccount\([^)]*,\s*false\s*\)/);
});

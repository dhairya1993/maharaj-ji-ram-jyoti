import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseAuthCallbackState } from '../lib/auth-recovery.js';
import {
  buildPendingGuestTransfer,
  createGuestSnapshotFingerprint,
  resolveGuestTransferConflict,
  resolveInitialActivationTrigger,
} from '../lib/guest-import.js';

const USER_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const ANON_USER_ID = '11111111-2222-4333-8444-555555555555';
const MIGRATION_ID = '99999999-8888-4777-8666-555555555555';

const guestSnapshot = {
  totalJaap: 21,
  totalMala: 0,
  totalJyoti: 0,
  currentMalaCount: 21,
  dailyCounts: { '2027-01-01': 21 },
};

const pendingLocalTransfer = buildPendingGuestTransfer({
  sourceKind: 'local_guest',
  snapshot: guestSnapshot,
  migrationId: MIGRATION_ID,
});

const registeredSession = {
  user: { id: USER_ID, is_anonymous: false },
};

test('valid Google OAuth PKCE callback with pending guest transfer triggers interactive confirmation modal', () => {
  const callbackInfo = parseAuthCallbackState('?code=valid-pkce-code', '');
  const trigger = resolveInitialActivationTrigger({
    callbackInfo,
    callbackSession: registeredSession,
    currentSession: registeredSession,
    rawPendingTransfer: pendingLocalTransfer,
  });

  assert.equal(trigger, 'interactive_sign_in');
  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot: pendingLocalTransfer.snapshot,
      accountSnapshot: { totalJaap: 0, totalMala: 0, totalJyoti: 0, currentMalaCount: 0, dailyCounts: {} },
      decision: null,
      trigger,
    }),
    'prompt',
  );
  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot: pendingLocalTransfer.snapshot,
      accountSnapshot: { totalJaap: 108, totalMala: 1, totalJyoti: 1, currentMalaCount: 0, dailyCounts: { '2026-12-30': 108 } },
      decision: null,
      trigger,
    }),
    'conflict_prompt',
  );
});

test('page reload / session restore without OAuth callback parameters never auto-opens modal or silently imports', () => {
  const reloadCallbackInfo = parseAuthCallbackState('', '');
  const trigger = resolveInitialActivationTrigger({
    callbackInfo: reloadCallbackInfo,
    callbackSession: registeredSession,
    currentSession: registeredSession,
    rawPendingTransfer: pendingLocalTransfer,
  });

  assert.equal(trigger, 'session_restore');
  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot: pendingLocalTransfer.snapshot,
      accountSnapshot: { totalJaap: 0, totalMala: 0, totalJyoti: 0, currentMalaCount: 0, dailyCounts: {} },
      decision: null,
      trigger,
    }),
    'manual_only',
  );
});

test('OAuth cancellation, expired code, recovery links, anonymous users, and invalid/missing pending transfer fail safe to session_restore', () => {
  const canceledInfo = parseAuthCallbackState('?error=access_denied&error_description=User+cancelled', '');
  assert.equal(
    resolveInitialActivationTrigger({
      callbackInfo: canceledInfo,
      callbackSession: null,
      currentSession: null,
      rawPendingTransfer: pendingLocalTransfer,
    }),
    'session_restore',
  );

  // Stale fallback session after a failed/expired PKCE code exchange never triggers interactive prompt
  const pkceInfo = parseAuthCallbackState('?code=expired-pkce-code', '');
  assert.equal(
    resolveInitialActivationTrigger({
      callbackInfo: pkceInfo,
      callbackSession: null,
      currentSession: registeredSession,
      rawPendingTransfer: pendingLocalTransfer,
    }),
    'session_restore',
  );

  // Password recovery callback keeps recovery modal flow without triggering guest-transfer prompt
  const recoveryInfo = parseAuthCallbackState('?code=recovery-code&type=recovery', '');
  assert.equal(
    resolveInitialActivationTrigger({
      callbackInfo: recoveryInfo,
      callbackSession: registeredSession,
      currentSession: registeredSession,
      rawPendingTransfer: pendingLocalTransfer,
    }),
    'session_restore',
  );

  // Missing or malformed pending transfer never opens modal
  assert.equal(
    resolveInitialActivationTrigger({
      callbackInfo: pkceInfo,
      callbackSession: registeredSession,
      currentSession: registeredSession,
      rawPendingTransfer: null,
    }),
    'session_restore',
  );
  assert.equal(
    resolveInitialActivationTrigger({
      callbackInfo: pkceInfo,
      callbackSession: registeredSession,
      currentSession: registeredSession,
      rawPendingTransfer: { bad: 'payload' },
    }),
    'session_restore',
  );

  // Anonymous target session or self-transfer is ignored
  const anonSession = { user: { id: ANON_USER_ID, is_anonymous: true } };
  const selfPending = buildPendingGuestTransfer({
    sourceUserId: USER_ID,
    sourceKind: 'anonymous_cloud',
    snapshot: guestSnapshot,
    migrationId: MIGRATION_ID,
  });
  assert.equal(
    resolveInitialActivationTrigger({
      callbackInfo: pkceInfo,
      callbackSession: anonSession,
      currentSession: anonSession,
      rawPendingTransfer: pendingLocalTransfer,
    }),
    'session_restore',
  );
  assert.equal(
    resolveInitialActivationTrigger({
      callbackInfo: pkceInfo,
      callbackSession: registeredSession,
      currentSession: registeredSession,
      rawPendingTransfer: selfPending,
    }),
    'session_restore',
  );
});

test('duplicate transfer prevention respects prior imported, kept_account, and dismissed decisions after OAuth callback', () => {
  const pkceInfo = parseAuthCallbackState('?code=valid-pkce-code', '');
  const trigger = resolveInitialActivationTrigger({
    callbackInfo: pkceInfo,
    callbackSession: registeredSession,
    currentSession: registeredSession,
    rawPendingTransfer: pendingLocalTransfer,
  });
  const fingerprint = createGuestSnapshotFingerprint(guestSnapshot);

  for (const status of ['imported', 'kept_account']) {
    assert.equal(
      resolveGuestTransferConflict({
        guestSnapshot,
        accountSnapshot: { totalJaap: 21, totalMala: 0, totalJyoti: 0, currentMalaCount: 21, dailyCounts: {} },
        decision: { status, fingerprint, migrationId: MIGRATION_ID, updatedAt: '2027-01-01T00:00:00.000Z' },
        trigger,
      }),
      'none',
    );
  }

  assert.equal(
    resolveGuestTransferConflict({
      guestSnapshot,
      accountSnapshot: { totalJaap: 0, totalMala: 0, totalJyoti: 0, currentMalaCount: 0, dailyCounts: {} },
      decision: { status: 'dismissed', fingerprint, migrationId: MIGRATION_ID, updatedAt: '2027-01-01T00:00:00.000Z' },
      trigger,
    }),
    'manual_only',
  );
});

test('RamJyotiApp and AccountControl preserve pending transfer on errors, avoid silent transfer, and keep email auth parity', async () => {
  const appSource = await readFile(new URL('../components/ram-jyoti-app.tsx', import.meta.url), 'utf8');
  const accountSource = await readFile(new URL('../components/account-control.tsx', import.meta.url), 'utf8');

  // App wires resolveInitialActivationTrigger safely on initial session hydration
  assert.match(appSource, /resolveInitialActivationTrigger\(\{\s*callbackInfo,\s*callbackSession,\s*currentSession,\s*rawPendingTransfer,\s*\}\)/);

  // Pending transfer & local guest storage remain preserved until server RPC transfer succeeds, and catch retains transfer state
  assert.match(appSource, /await transferGuestJaapToAccount\([\s\S]*?localStorage\.removeItem\(PENDING_GUEST_TRANSFER_KEY\);\s*localStorage\.removeItem\(STORAGE_KEY\);/);
  assert.match(appSource, /catch \(error\) \{\s*if \(isRegisteredSession\(nextSession\)\) \{[\s\S]*?setPendingTransfer\(safeTransfer\);[\s\S]*?setPendingGuestImport\(safeTransfer\.snapshot\);/);

  // Transfer confirmation modal requires explicit user click (merge / keep_account / later)
  assert.match(appSource, /onClick=\{\(\) => void resolveTransferDecision\('merge'\)\}/);
  assert.match(appSource, /onClick=\{\(\) => void resolveTransferDecision\('later'\)\}/);

  // Email sign-in, email sign-up, and Google OAuth all capture guest transfer beforehand and invoke interactive activation
  assert.match(accountSource, /await attemptGoogleSignIn\(googleOAuthEnabled, async \(\) => \{\s*await onBeforeAuthSwitch\?\.\(\);\s*await beginGoogleSignIn\(\);/);
  assert.match(accountSource, /if \(activeMode === 'in'\) \{\s*await onBeforeAuthSwitch\?\.\(\);\s*const next = await signInWithEmail/);
  assert.match(accountSource, /\} else \{\s*await onBeforeAuthSwitch\?\.\(\);\s*const result = await signUpWithEmail/);
  assert.match(appSource, /onAuthenticated=\{\(next\) => activateAccount\(next, undefined, 'interactive_sign_in'\)\}/);
});

import { EMPTY_JAAP_STATE, JAAP_PER_MALA, sanitizeJaapState } from './jaap.js';

export const GUEST_IMPORT_DECISION_KEY_PREFIX = 'mrj-guest-import-decision-v1:';
export const PENDING_GUEST_TRANSFER_KEY = 'mrj-pending-guest-transfer-v1';

const UUID_PATTERN = /^[0-9a-f-]{36}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @typedef {'dismissed' | 'imported' | 'kept_account'} GuestImportDecisionStatus
 * @typedef {{ status: GuestImportDecisionStatus, fingerprint: string, migrationId?: string, updatedAt: string }} GuestImportDecision
 * @typedef {'interactive_sign_in' | 'session_restore' | 'manual_import'} GuestImportTrigger
 * @typedef {'none' | 'prompt' | 'manual_only' | 'import_now'} GuestImportAction
 * @typedef {'anonymous_cloud' | 'local_guest'} PendingGuestSourceKind
 * @typedef {{ batchId: string, delta: number, jaapDate: string }} PendingOfflineBatch
 * @typedef {{ sourceUserId: string | null, sourceKind: PendingGuestSourceKind, snapshot: import('./jaap.js').JaapState, queuedBatches?: PendingOfflineBatch[], migrationId: string, capturedAt: string }} PendingGuestTransfer
 */

/** @param {string} userId */
export function getGuestImportDecisionKey(userId) {
  return `${GUEST_IMPORT_DECISION_KEY_PREFIX}${userId}`;
}

/** @param {unknown} batches @returns {PendingOfflineBatch[]} */
function sanitizeQueuedBatches(batches) {
  if (!Array.isArray(batches)) return [];
  const cleaned = [];
  const seen = new Set();
  for (const item of batches) {
    if (!item || typeof item !== 'object') continue;
    const batchId = typeof item.batchId === 'string' && UUID_PATTERN.test(item.batchId) ? item.batchId : null;
    if (!batchId || seen.has(batchId)) continue;
    const delta =
      typeof item.delta === 'number' && Number.isInteger(item.delta) && item.delta >= 1 && item.delta <= 10000
        ? item.delta
        : null;
    const jaapDate =
      typeof item.jaapDate === 'string' && DATE_PATTERN.test(item.jaapDate) ? item.jaapDate : null;
    if (!delta || !jaapDate) continue;
    seen.add(batchId);
    cleaned.push({ batchId, delta, jaapDate });
    if (cleaned.length >= 500) break;
  }
  return cleaned;
}

/**
 * Builds a deterministic canonical fingerprint for a guest Jaap snapshot so
 * reloads and session restorations never confuse an already-dismissed or
 * already-imported snapshot with new guest progress.
 * @param {unknown} snapshot
 * @returns {string}
 */
export function createGuestSnapshotFingerprint(snapshot) {
  const safe = sanitizeJaapState(snapshot);
  const days = Object.entries(safe.dailyCounts)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify({
    totalJaap: safe.totalJaap,
    totalMala: safe.totalMala,
    totalJyoti: safe.totalJyoti,
    currentMalaCount: safe.currentMalaCount,
    days,
  });
}

/**
 * Validates persisted per-user import decision JSON safely.
 * @param {unknown} raw
 * @returns {GuestImportDecision | null}
 */
export function sanitizeGuestImportDecision(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = /** @type {Record<string, unknown>} */ (raw);
  const status =
    candidate.status === 'dismissed' ||
    candidate.status === 'imported' ||
    candidate.status === 'kept_account'
      ? candidate.status
      : null;
  const fingerprint =
    typeof candidate.fingerprint === 'string' && candidate.fingerprint.length > 0
      ? candidate.fingerprint
      : null;
  if (!status || !fingerprint) return null;
  const migrationId =
    typeof candidate.migrationId === 'string' && UUID_PATTERN.test(candidate.migrationId)
      ? candidate.migrationId
      : undefined;
  const updatedAt =
    typeof candidate.updatedAt === 'string' ? candidate.updatedAt : new Date(0).toISOString();
  return migrationId ? { status, fingerprint, migrationId, updatedAt } : { status, fingerprint, updatedAt };
}

/**
 * Resolves the safe action for a local guest snapshot without ever allowing
 * background renders, reloads, or session restorations to silently import.
 * @param {{ snapshot: unknown, decision: unknown, trigger: GuestImportTrigger }} input
 * @returns {GuestImportAction}
 */
export function resolveGuestImportAction({ snapshot, decision, trigger }) {
  const safe = sanitizeJaapState(snapshot);
  if (safe.totalJaap <= 0) return 'none';

  const fingerprint = createGuestSnapshotFingerprint(safe);
  const parsedDecision = sanitizeGuestImportDecision(decision);

  if (
    (parsedDecision?.status === 'imported' || parsedDecision?.status === 'kept_account') &&
    parsedDecision.fingerprint === fingerprint
  ) {
    return 'none';
  }

  if (trigger === 'manual_import') {
    return 'import_now';
  }

  // Reloads and passive session restorations must never silently import or bypass
  // a prior dismissal; they keep the snapshot local and expose manual import.
  if (trigger === 'session_restore') {
    return 'manual_only';
  }

  if (trigger === 'interactive_sign_in') {
    if (parsedDecision?.status === 'dismissed' && parsedDecision.fingerprint === fingerprint) {
      return 'manual_only';
    }
    return 'prompt';
  }

  return 'manual_only';
}

/**
 * Builds a source-tagged guest transfer package. Registered user snapshots are
 * never eligible for guest transfer so unrelated accounts can never merge.
 *
 * @param {{ sourceUserId?: string | null, sourceKind: PendingGuestSourceKind, snapshot: unknown, queuedBatches?: unknown, migrationId: string, capturedAt?: string }} input
 * @returns {PendingGuestTransfer | null}
 */
export function buildPendingGuestTransfer({
  sourceUserId = null,
  sourceKind,
  snapshot,
  queuedBatches = [],
  migrationId,
  capturedAt = new Date().toISOString(),
}) {
  if (sourceKind !== 'anonymous_cloud' && sourceKind !== 'local_guest') return null;
  if (!UUID_PATTERN.test(migrationId)) return null;
  if (sourceKind === 'anonymous_cloud' && (!sourceUserId || !UUID_PATTERN.test(sourceUserId))) {
    return null;
  }
  const safeSnapshot = sanitizeJaapState(snapshot);
  const safeQueued = sanitizeQueuedBatches(queuedBatches);
  if (safeSnapshot.totalJaap <= 0 && safeQueued.length === 0) return null;

  return {
    sourceUserId: sourceKind === 'anonymous_cloud' ? sourceUserId : null,
    sourceKind,
    snapshot: safeSnapshot,
    queuedBatches: safeQueued,
    migrationId,
    capturedAt,
  };
}

/**
 * Validates a persisted guest transfer envelope cleanly.
 *
 * @param {unknown} raw
 * @returns {PendingGuestTransfer | null}
 */
export function sanitizePendingGuestTransfer(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = /** @type {Record<string, unknown>} */ (raw);
  const sourceKind =
    candidate.sourceKind === 'anonymous_cloud' || candidate.sourceKind === 'local_guest'
      ? candidate.sourceKind
      : null;
  const migrationId =
    typeof candidate.migrationId === 'string' && UUID_PATTERN.test(candidate.migrationId)
      ? candidate.migrationId
      : null;
  if (!sourceKind || !migrationId) return null;

  const sourceUserId =
    typeof candidate.sourceUserId === 'string' && UUID_PATTERN.test(candidate.sourceUserId)
      ? candidate.sourceUserId
      : null;
  if (sourceKind === 'anonymous_cloud' && !sourceUserId) return null;

  const safeSnapshot = sanitizeJaapState(candidate.snapshot ?? EMPTY_JAAP_STATE);
  const safeQueued = sanitizeQueuedBatches(candidate.queuedBatches);
  if (safeSnapshot.totalJaap <= 0 && safeQueued.length === 0) return null;

  return {
    sourceUserId: sourceKind === 'anonymous_cloud' ? sourceUserId : null,
    sourceKind,
    snapshot: safeSnapshot,
    queuedBatches: safeQueued,
    migrationId,
    capturedAt:
      typeof candidate.capturedAt === 'string' ? candidate.capturedAt : new Date().toISOString(),
  };
}

/**
 * Determines whether a guest-to-registered transfer has a conflict (both
 * identities already hold Jaap progress) or can use standard transfer consent.
 *
 * @param {{ guestSnapshot: unknown, accountSnapshot: unknown, decision: unknown, trigger: GuestImportTrigger }} input
 * @returns {'none' | 'prompt' | 'manual_only' | 'import_now' | 'conflict_prompt' | 'conflict_manual'}
 */
export function resolveGuestTransferConflict({
  guestSnapshot,
  accountSnapshot,
  decision,
  trigger,
}) {
  const baseAction = resolveGuestImportAction({
    snapshot: guestSnapshot,
    decision,
    trigger,
  });
  if (baseAction === 'none') return 'none';

  const safeAccount = sanitizeJaapState(accountSnapshot);
  const hasConflict = safeAccount.totalJaap > 0;
  if (!hasConflict) return baseAction;

  if (baseAction === 'prompt') return 'conflict_prompt';
  if (baseAction === 'manual_only') return 'conflict_manual';
  return 'conflict_prompt';
}

/**
 * Computes exact additive merge preview respecting 108 Jaap = 1 Mala / Jyoti.
 *
 * @param {unknown} accountState
 * @param {unknown} guestState
 */
export function computeMergedJaapPreview(accountState, guestState) {
  const account = sanitizeJaapState(accountState);
  const guest = sanitizeJaapState(guestState);
  const combinedCurrent = account.currentMalaCount + guest.currentMalaCount;
  const extraMalas = Math.floor(combinedCurrent / JAAP_PER_MALA);
  return {
    totalJaap: account.totalJaap + guest.totalJaap,
    totalMala: account.totalMala + guest.totalMala + extraMalas,
    totalJyoti: account.totalJyoti + guest.totalJyoti + extraMalas,
    currentMalaCount: combinedCurrent % JAAP_PER_MALA,
  };
}

/**
 * Resolves whether initial session hydration came from a completed OAuth PKCE
 * login callback that captured a valid pending guest transfer beforehand.
 * Passive reloads, error/recovery callbacks, anonymous sessions, and missing
 * or stale self-transfers stay on 'session_restore'.
 *
 * @param {{
 *   callbackInfo?: { hasError?: boolean, hasCode?: boolean, hasAccessToken?: boolean, hasTokenHash?: boolean, isRecoveryHint?: boolean } | null,
 *   callbackSession?: { user?: { id?: string, is_anonymous?: boolean } } | null,
 *   currentSession?: { user?: { id?: string, is_anonymous?: boolean } } | null,
 *   rawPendingTransfer?: unknown,
 * }} [input]
 * @returns {'interactive_sign_in' | 'session_restore'}
 */
export function resolveInitialActivationTrigger({
  callbackInfo = null,
  callbackSession = null,
  currentSession = null,
  rawPendingTransfer = null,
} = {}) {
  if (!callbackSession || !currentSession?.user?.id) {
    return 'session_restore';
  }
  if (currentSession.user.is_anonymous === true) {
    return 'session_restore';
  }
  if (
    !callbackInfo ||
    callbackInfo.hasError ||
    callbackInfo.isRecoveryHint ||
    callbackInfo.hasTokenHash ||
    (!callbackInfo.hasCode && !callbackInfo.hasAccessToken)
  ) {
    return 'session_restore';
  }
  const pendingTransfer = sanitizePendingGuestTransfer(rawPendingTransfer);
  if (!pendingTransfer || pendingTransfer.sourceUserId === currentSession.user.id) {
    return 'session_restore';
  }
  return 'interactive_sign_in';
}

import { sanitizeJaapState } from './jaap.js';

export const GUEST_IMPORT_DECISION_KEY_PREFIX = 'mrj-guest-import-decision-v1:';

/**
 * @typedef {'dismissed' | 'imported'} GuestImportDecisionStatus
 * @typedef {{ status: GuestImportDecisionStatus, fingerprint: string, migrationId?: string, updatedAt: string }} GuestImportDecision
 * @typedef {'interactive_sign_in' | 'session_restore' | 'manual_import'} GuestImportTrigger
 * @typedef {'none' | 'prompt' | 'manual_only' | 'import_now'} GuestImportAction
 */

/** @param {string} userId */
export function getGuestImportDecisionKey(userId) {
  return `${GUEST_IMPORT_DECISION_KEY_PREFIX}${userId}`;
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
  const status = candidate.status === 'dismissed' || candidate.status === 'imported' ? candidate.status : null;
  const fingerprint = typeof candidate.fingerprint === 'string' && candidate.fingerprint.length > 0 ? candidate.fingerprint : null;
  if (!status || !fingerprint) return null;
  const migrationId = typeof candidate.migrationId === 'string' && /^[0-9a-f-]{36}$/i.test(candidate.migrationId)
    ? candidate.migrationId
    : undefined;
  const updatedAt = typeof candidate.updatedAt === 'string' ? candidate.updatedAt : new Date(0).toISOString();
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

  if (parsedDecision?.status === 'imported' && parsedDecision.fingerprint === fingerprint) {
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

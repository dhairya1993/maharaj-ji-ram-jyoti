export const JAAP_SYNC_CHANNEL_NAME = 'mrj-jaap-sync-v1';

/** @type {Map<string, Promise<unknown>>} */
const localLockTail = new Map();

/**
 * Prevents stale concurrent cloud responses from regressing local state
 * when the same user already holds a higher monotonic sync_version.
 * When user identity changes, the prior user's version is never reused.
 *
 * @param {{ currentVersion: number, nextVersion?: number | null, currentUserId?: string | null, nextUserId?: string | null, versionsByUser?: Map<string, number> | null }} input
 * @returns {boolean}
 */
export function shouldAcceptCloudSnapshot({
  currentVersion,
  nextVersion,
  currentUserId = null,
  nextUserId = null,
  versionsByUser = null,
}) {
  if (currentUserId && nextUserId && currentUserId !== nextUserId) {
    if (versionsByUser && typeof nextVersion === 'number' && Number.isFinite(nextVersion)) {
      const targetVersion = versionsByUser.get(nextUserId) ?? 0;
      return nextVersion >= targetVersion;
    }
    return true;
  }
  if (typeof nextVersion !== 'number' || !Number.isFinite(nextVersion)) {
    return true;
  }
  const scopedCurrent =
    versionsByUser && nextUserId
      ? (versionsByUser.get(nextUserId) ?? 0)
      : (Number.isFinite(currentVersion) ? currentVersion : 0);
  return nextVersion >= scopedCurrent;
}

/**
 * Creates a user-scoped, epoch-guarded cloud snapshot version tracker so
 * auth transitions invalidate stale requests from any prior identity.
 */
export function createSnapshotStateTracker() {
  return {
    activeUserId: /** @type {string | null} */ (null),
    authEpoch: 0,
    /** @type {Map<string, number>} */
    versionsByUser: new Map(),
  };
}

/**
 * Atomically switches the active identity, bumps the auth epoch, and invalidates
 * any stale cached version from the outgoing user so subsequent transitions
 * never compare the new account's sync_version against the previous account's.
 *
 * @param {{ activeUserId: string | null, authEpoch: number, versionsByUser: Map<string, number> }} tracker
 * @param {string | null | undefined} nextUserId
 * @returns {{ activeUserId: string | null, authEpoch: number }}
 */
export function transitionSnapshotIdentity(tracker, nextUserId) {
  const normalized = typeof nextUserId === 'string' && nextUserId.length > 0 ? nextUserId : null;
  const prevUserId = tracker.activeUserId;
  if (prevUserId && prevUserId !== normalized) {
    tracker.versionsByUser.delete(prevUserId);
  }
  if (normalized === null && prevUserId) {
    tracker.versionsByUser.delete(prevUserId);
  }
  if (prevUserId !== normalized) {
    tracker.authEpoch += 1;
    tracker.activeUserId = normalized;
    if (normalized) {
      // Fresh activation for a switched identity starts from version 0 so a lower
      // server sync_version belonging to the new user is always accepted cleanly.
      tracker.versionsByUser.delete(normalized);
    }
  }
  return {
    activeUserId: tracker.activeUserId,
    authEpoch: tracker.authEpoch,
  };
}

/**
 * Captures `{ userId, epoch }` before an asynchronous cloud call so any delayed
 * response returning after a sign-out or account switch is rejected safely.
 *
 * @param {{ activeUserId: string | null, authEpoch: number }} tracker
 * @param {string | null | undefined} userId
 * @returns {{ userId: string, epoch: number } | null}
 */
export function beginCloudSnapshotRequest(tracker, userId) {
  if (!userId || tracker.activeUserId !== userId) return null;
  return { userId, epoch: tracker.authEpoch };
}

/**
 * Validates whether a cloud snapshot or mutation response belongs to the active
 * user and epoch, and advances that specific user's monotonic sync_version.
 *
 * @param {{ activeUserId: string | null, authEpoch: number, versionsByUser: Map<string, number> }} tracker
 * @param {{ userId?: string | null, epoch?: number | null, nextVersion?: number | null }} input
 * @returns {boolean}
 */
export function commitCloudSnapshot(tracker, { userId = null, epoch = null, nextVersion = null }) {
  if (!userId || tracker.activeUserId !== userId) {
    return false;
  }
  if (typeof epoch === 'number' && epoch !== tracker.authEpoch) {
    return false;
  }
  const currentVersion = tracker.versionsByUser.get(userId) ?? 0;
  if (typeof nextVersion === 'number' && Number.isFinite(nextVersion)) {
    if (nextVersion < currentVersion) {
      return false;
    }
    tracker.versionsByUser.set(userId, nextVersion);
  }
  return true;
}

/**
 * Serializes critical sync / anonymous bootstrap operations across tabs (Web Locks API)
 * with a deterministic same-runtime Promise mutex fallback when navigator.locks is absent.
 *
 * @template T
 * @param {string} lockName
 * @param {() => Promise<T>} task
 * @returns {Promise<T>}
 */
export async function withTabLock(lockName, task) {
  if (
    typeof navigator !== 'undefined' &&
    navigator.locks &&
    typeof navigator.locks.request === 'function'
  ) {
    return navigator.locks.request(lockName, { mode: 'exclusive' }, task);
  }

  const prev = localLockTail.get(lockName) ?? Promise.resolve();
  /** @type {Promise<T>} */
  const next = prev.catch(() => undefined).then(() => task());
  const marker = next.catch(() => undefined);
  localLockTail.set(lockName, marker);
  try {
    return await next;
  } finally {
    if (localLockTail.get(lockName) === marker) {
      localLockTail.delete(lockName);
    }
  }
}

/**
 * Deterministic auth-event transition policy guarding against silent replacement
 * or data loss when guest or registered sessions change across tabs/events.
 *
 * @param {{ event: string, currentUserId?: string | null, currentIsAnonymous?: boolean, nextUserId?: string | null, nextIsAnonymous?: boolean, currentTotalJaap?: number }} input
 * @returns {'noop' | 'recovery' | 'preserve_anonymous_and_deactivate' | 'deactivate' | 'preserve_anonymous_and_activate' | 'activate' | 'refresh_current'}
 */
export function resolveAuthStateTransition({
  event,
  currentUserId = null,
  currentIsAnonymous = false,
  nextUserId = null,
  nextIsAnonymous = false,
  currentTotalJaap = 0,
}) {
  if (event === 'PASSWORD_RECOVERY' && nextUserId) {
    return 'recovery';
  }
  if (event === 'SIGNED_OUT' || !nextUserId) {
    if (!currentUserId) return 'noop';
    return currentIsAnonymous && currentTotalJaap > 0
      ? 'preserve_anonymous_and_deactivate'
      : 'deactivate';
  }
  if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
    if (currentUserId === nextUserId) {
      if (currentIsAnonymous && !nextIsAnonymous) {
        return 'activate';
      }
      return event === 'TOKEN_REFRESHED' ? 'refresh_current' : 'noop';
    }
    if (currentUserId && currentIsAnonymous && currentTotalJaap > 0) {
      return 'preserve_anonymous_and_activate';
    }
    return 'activate';
  }
  return 'noop';
}

/**
 * Broadcasts a lightweight multi-tab synchronization signal (no PII or secrets).
 *
 * @param {{ type: string, userId?: string | null, syncVersion?: number | null }} payload
 */
export function broadcastSyncEvent(payload) {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(JAAP_SYNC_CHANNEL_NAME);
    channel.postMessage(payload);
    channel.close();
  } catch {
    // Ignore restricted/private browser contexts where BroadcastChannel fails.
  }
}

/**
 * Subscribes to cross-tab Jaap sync signals.
 *
 * @param {(payload: { type: string, userId?: string | null, syncVersion?: number | null }) => void} handler
 * @returns {() => void}
 */
export function subscribeSyncEvents(handler) {
  if (typeof BroadcastChannel === 'undefined') return () => undefined;
  try {
    const channel = new BroadcastChannel(JAAP_SYNC_CHANNEL_NAME);
    channel.onmessage = (event) => {
      if (event?.data && typeof event.data === 'object' && typeof event.data.type === 'string') {
        handler(event.data);
      }
    };
    return () => {
      channel.close();
    };
  } catch {
    return () => undefined;
  }
}

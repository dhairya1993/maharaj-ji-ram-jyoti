export const OFFLINE_JAAP_QUEUE_KEY = 'mrj-offline-jaap-queue-v1';
export const REJECTED_OFFLINE_JAAP_KEY = 'mrj-rejected-offline-jaap-v1';

const UUID_PATTERN = /^[0-9a-f-]{36}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_QUEUE_ENTRIES = 500;
const MAX_BATCH_DELTA = 10000;

/**
 * Validates offline Jaap queue entries while preserving exact legacy shape
 * `{ requestId, userId, createdAt }` for backward compatibility.
 *
 * @param {unknown} value
 */
export function sanitizeOfflineQueue(value) {
  if (!Array.isArray(value)) return [];
  const cleaned = [];
  for (const item of value) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof item.requestId !== 'string' ||
      !UUID_PATTERN.test(item.requestId) ||
      typeof item.userId !== 'string' ||
      item.userId.length === 0 ||
      typeof item.createdAt !== 'string'
    ) {
      continue;
    }

    /** @type {{ requestId: string, userId: string, createdAt: string, delta?: number, jaapDate?: string, sealed?: boolean }} */
    const normalized = {
      requestId: item.requestId,
      userId: item.userId,
      createdAt: item.createdAt,
    };
    if (
      typeof item.delta === 'number' &&
      Number.isInteger(item.delta) &&
      item.delta >= 1 &&
      item.delta <= MAX_BATCH_DELTA
    ) {
      normalized.delta = item.delta;
    }
    if (typeof item.jaapDate === 'string' && DATE_PATTERN.test(item.jaapDate)) {
      normalized.jaapDate = item.jaapDate;
    }
    if (typeof item.sealed === 'boolean') {
      normalized.sealed = item.sealed;
    }
    cleaned.push(normalized);
    if (cleaned.length >= MAX_QUEUE_ENTRIES) break;
  }
  return cleaned;
}

/** @param {unknown} queue @param {{requestId:string,userId:string,createdAt:string}} entry */
export function enqueueOfflineJaap(queue, entry) {
  const safe = sanitizeOfflineQueue(queue);
  if (safe.some((item) => item.requestId === entry.requestId)) return safe;
  if (!entry.userId || !UUID_PATTERN.test(entry.requestId)) return safe;
  if (safe.length >= MAX_QUEUE_ENTRIES) return safe;
  return [...safe, { requestId: entry.requestId, userId: entry.userId, createdAt: entry.createdAt }];
}

/**
 * Coalesces offline Jaap increments into one compact per-day unsealed batch row
 * so 50 offline chants create 1 compact queue entry instead of 50 individual items.
 * Sealed (in-flight) batches are never mutated so retries remain crash-safe.
 *
 * @param {unknown} queue
 * @param {{ requestId: string, userId: string, jaapDate: string, createdAt: string }} entry
 */
export function enqueueCompactOfflineJaap(queue, entry) {
  const safe = sanitizeOfflineQueue(queue);
  if (!entry.userId || !UUID_PATTERN.test(entry.requestId) || !DATE_PATTERN.test(entry.jaapDate)) {
    return safe;
  }
  if (safe.some((item) => item.requestId === entry.requestId)) return safe;

  for (let i = safe.length - 1; i >= 0; i -= 1) {
    const candidate = safe[i];
    if (
      candidate.userId === entry.userId &&
      candidate.jaapDate === entry.jaapDate &&
      candidate.sealed !== true
    ) {
      const currentDelta = candidate.delta ?? 1;
      if (currentDelta < MAX_BATCH_DELTA) {
        const next = [...safe];
        next[i] = { ...candidate, delta: currentDelta + 1 };
        return next;
      }
      break;
    }
  }

  if (safe.length >= MAX_QUEUE_ENTRIES) return safe;
  return [
    ...safe,
    {
      requestId: entry.requestId,
      userId: entry.userId,
      jaapDate: entry.jaapDate,
      delta: 1,
      sealed: false,
      createdAt: entry.createdAt,
    },
  ];
}

/**
 * Marks a queued batch as sealed before network transmission so new taps
 * never alter the delta of an in-flight batchId.
 *
 * @param {unknown} queue
 * @param {string} requestId
 */
export function sealOfflineBatch(queue, requestId) {
  return sanitizeOfflineQueue(queue).map((item) =>
    item.requestId === requestId ? { ...item, delta: item.delta ?? 1, sealed: true } : item,
  );
}

/** @param {unknown} queue @param {string} requestId */
export function removeQueuedJaap(queue, requestId) {
  return sanitizeOfflineQueue(queue).filter((item) => item.requestId !== requestId);
}

/** @param {unknown} queue @param {string} userId */
export function removeQueuedJaapForUser(queue, userId) {
  if (!userId) return sanitizeOfflineQueue(queue);
  return sanitizeOfflineQueue(queue).filter((item) => item.userId !== userId);
}

/**
 * Exports compact transfer-ready batch payloads for a guest userId without modifying the queue.
 *
 * @param {unknown} queue
 * @param {string} userId
 * @returns {Array<{ batchId: string, delta: number, jaapDate: string }>}
 */
export function exportQueuedBatchesForTransfer(queue, userId) {
  if (!userId) return [];
  return sanitizeOfflineQueue(queue)
    .filter((item) => item.userId === userId)
    .map((item) => ({
      batchId: item.requestId,
      delta: item.delta ?? 1,
      jaapDate: item.jaapDate ?? new Date().toISOString().slice(0, 10),
    }));
}

/**
 * Distinguishes permanently invalid server batch rejections (e.g. date outside 365-day window)
 * from transient network/auth failures so bad items never stall later queued batches.
 *
 * @param {unknown} error
 * @returns {boolean}
 */
export function isNonRetryableSyncError(error) {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String(error.code ?? '') : '';
  const message = 'message' in error ? String(error.message ?? '') : '';
  if (code.startsWith('22')) return true;
  return /Invalid Jaap sync date window|Invalid Jaap delta|Batch ID is required/i.test(message);
}

/**
 * Counts total pending Jaap (summing compact batch deltas).
 *
 * @param {unknown} queue
 * @param {string} [userId]
 * @returns {number}
 */
export function countPendingOfflineJaap(queue, userId) {
  return sanitizeOfflineQueue(queue)
    .filter((item) => (userId ? item.userId === userId : true))
    .reduce((sum, item) => sum + (item.delta ?? 1), 0);
}

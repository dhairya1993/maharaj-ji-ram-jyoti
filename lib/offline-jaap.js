export const OFFLINE_JAAP_QUEUE_KEY = 'mrj-offline-jaap-queue-v1';

/** @param {unknown} value */
export function sanitizeOfflineQueue(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item && typeof item === 'object'
    && typeof item.requestId === 'string' && /^[0-9a-f-]{36}$/i.test(item.requestId)
    && typeof item.userId === 'string' && item.userId.length > 0
    && typeof item.createdAt === 'string').slice(0, 500);
}

/** @param {unknown} queue @param {{requestId:string,userId:string,createdAt:string}} entry */
export function enqueueOfflineJaap(queue, entry) {
  const safe = sanitizeOfflineQueue(queue);
  if (safe.some((item) => item.requestId === entry.requestId)) return safe;
  if (!entry.userId || !/^[0-9a-f-]{36}$/i.test(entry.requestId)) return safe;
  if (safe.length >= 500) return safe;
  return [...safe, { requestId: entry.requestId, userId: entry.userId, createdAt: entry.createdAt }];
}

/** @param {unknown} queue @param {string} requestId */
export function removeQueuedJaap(queue, requestId) {
  return sanitizeOfflineQueue(queue).filter((item) => item.requestId !== requestId);
}

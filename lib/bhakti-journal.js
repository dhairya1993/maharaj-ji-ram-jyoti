export const BHAKTI_JOURNAL_STORAGE_KEY = 'maharaj-ji-ram-jyoti-daily-journal-v1';

/** @typedef {{ completed: boolean, reflection: string, updatedAt: string | null }} BhaktiJournalEntry */

export function isValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** @param {unknown} value @returns {Record<string, BhaktiJournalEntry>} */
export function sanitizeJournal(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  /** @type {Record<string, BhaktiJournalEntry>} */
  const result = {};
  for (const [date, entry] of Object.entries(value).slice(-400)) {
    if (!isValidDateKey(date) || !entry || typeof entry !== 'object') continue;
    result[date] = {
      completed: entry.completed === true,
      reflection: typeof entry.reflection === 'string' ? entry.reflection.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 500) : '',
      updatedAt: typeof entry.updatedAt === 'string' && !Number.isNaN(Date.parse(entry.updatedAt)) ? entry.updatedAt : null,
    };
  }
  return result;
}

export function getJournalStats(journal, todayKey) {
  const clean = sanitizeJournal(journal);
  const completedDates = Object.keys(clean).filter((date) => clean[date].completed).sort();
  let streak = 0;
  const cursor = new Date(`${todayKey}T00:00:00Z`);
  if (!clean[todayKey]?.completed) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (!clean[key]?.completed) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return { completedDays: completedDates.length, currentStreak: streak };
}

export function makeJournalEntry(completed, reflection, now = new Date()) {
  return {
    completed: completed === true,
    reflection: typeof reflection === 'string' ? reflection.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 500) : '',
    updatedAt: now.toISOString(),
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { getJournalStats, isValidDateKey, makeJournalEntry, sanitizeJournal } from '../lib/bhakti-journal.js';

test('date key validation rejects malformed and impossible dates', () => {
  assert.equal(isValidDateKey('2026-12-11'), true);
  assert.equal(isValidDateKey('2026-13-40'), false);
  assert.equal(isValidDateKey('11-12-2026'), false);
});

test('journal sanitizer strips controls, caps reflections and drops malformed entries', () => {
  const result = sanitizeJournal({
    '2026-12-10': { completed: true, reflection: `hello\u0000${'x'.repeat(600)}`, updatedAt: '2026-12-10T10:00:00.000Z' },
    bad: { completed: true },
  });
  assert.equal(result['2026-12-10'].reflection.length, 500);
  assert.equal(result['2026-12-10'].reflection.includes('\u0000'), false);
  assert.equal(result.bad, undefined);
});

test('daily stats count completed days and a consecutive streak ending today', () => {
  const journal = {
    '2026-12-09': makeJournalEntry(true, ''),
    '2026-12-10': makeJournalEntry(true, ''),
    '2026-12-11': makeJournalEntry(true, ''),
    '2026-12-08': makeJournalEntry(false, ''),
  };
  assert.deepEqual(getJournalStats(journal, '2026-12-11'), { completedDays: 3, currentStreak: 3 });
});

test('streak allows yesterday as the last completed day when today is not marked yet', () => {
  const journal = { '2026-12-10': makeJournalEntry(true, '') };
  assert.deepEqual(getJournalStats(journal, '2026-12-11'), { completedDays: 1, currentStreak: 1 });
});

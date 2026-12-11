import test from 'node:test';
import assert from 'node:assert/strict';
import { addCalendarDays, calculateSankalpProgress, getDailySevaIndex, sanitizeWallEntry, SANKALP_DAYS } from '../lib/phase-four.js';

test('adds calendar days across month and year boundaries', () => {
  assert.equal(addCalendarDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addCalendarDays('2026-02-27', 2), '2026-03-01');
});

test('calculates a 40-day Sankalp without counting days before its start', () => {
  const plan = { startDate: '2026-12-01', dailyTarget: 108, baselineDailyCount: 20 };
  const result = calculateSankalpProgress(plan, { '2026-12-01': 128, '2026-12-02': 107, '2026-12-03': 216 }, '2026-12-03');
  assert.equal(result.elapsedDays, 3);
  assert.equal(result.completedDays, 2);
  assert.equal(result.todayCount, 216);
  assert.equal(result.todayComplete, true);
  assert.equal(result.percent, 5);
});

test('caps Sankalp calendar at 40 days and reports completion window', () => {
  const plan = { startDate: '2026-01-01', dailyTarget: 27 };
  const result = calculateSankalpProgress(plan, {}, '2026-04-01');
  assert.equal(result.elapsedDays, SANKALP_DAYS);
  assert.equal(result.finished, true);
  assert.equal(result.completedDays, 0);
});

test('does not mark future Sankalp as started', () => {
  const result = calculateSankalpProgress({ startDate: '2026-12-20', dailyTarget: 54 }, {}, '2026-12-11');
  assert.equal(result.elapsedDays, 0);
  assert.equal(result.percent, 0);
});

test('sanitizes Ram Naam wall input and enforces the length limit', () => {
  assert.equal(sanitizeWallEntry('<script>श्री राम</script>'), 'scriptश्री राम/script');
  assert.equal(sanitizeWallEntry('  श्री राम  '), 'श्री राम');
  assert.equal(sanitizeWallEntry('राम'.repeat(50)).length, 80);
  assert.equal(sanitizeWallEntry(null), '');
});

test('daily seva selection is deterministic and handles empty lists', () => {
  assert.equal(getDailySevaIndex('2026-12-11', 7), getDailySevaIndex('2026-12-11', 7));
  assert.equal(getDailySevaIndex('2026-12-11', 0), 0);
});

test('does not count Jaap made before a Sankalp began on its first day', () => {
  const plan = { startDate: '2026-12-11', dailyTarget: 108, baselineDailyCount: 80 };
  const result = calculateSankalpProgress(plan, { '2026-12-11': 150 }, '2026-12-11');
  assert.equal(result.todayCount, 70);
  assert.equal(result.completedDays, 0);
  assert.equal(result.todayComplete, false);
});

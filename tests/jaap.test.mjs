import test from 'node:test';
import assert from 'node:assert/strict';
import { addOneJaap, EMPTY_JAAP_STATE } from '../lib/jaap.js';

function add(state, count) {
  let next = state;
  const date = new Date('2026-12-11T10:00:00.000Z');
  for (let i = 0; i < count; i++) next = addOneJaap(next, date);
  return next;
}

test('one intentional tap adds exactly one jaap', () => {
  const result = add(EMPTY_JAAP_STATE, 1);
  assert.equal(result.totalJaap, 1);
  assert.equal(result.currentMalaCount, 1);
});

test('107 jaap do not complete a mala', () => {
  const result = add(EMPTY_JAAP_STATE, 107);
  assert.equal(result.totalJaap, 107);
  assert.equal(result.totalMala, 0);
  assert.equal(result.currentMalaCount, 107);
});

test('108 jaap complete exactly one mala and one jyoti', () => {
  const result = add(EMPTY_JAAP_STATE, 108);
  assert.equal(result.totalJaap, 108);
  assert.equal(result.totalMala, 1);
  assert.equal(result.totalJyoti, 1);
  assert.equal(result.currentMalaCount, 0);
});

test('216 jaap complete exactly two malas and two jyotis', () => {
  const result = add(EMPTY_JAAP_STATE, 216);
  assert.equal(result.totalJaap, 216);
  assert.equal(result.totalMala, 2);
  assert.equal(result.totalJyoti, 2);
  assert.equal(result.currentMalaCount, 0);
});

test('partial mala continues after completion', () => {
  const result = add(EMPTY_JAAP_STATE, 110);
  assert.equal(result.totalJaap, 110);
  assert.equal(result.totalMala, 1);
  assert.equal(result.currentMalaCount, 2);
});

test('daily totals accumulate under the India-local date key', () => {
  const result = add(EMPTY_JAAP_STATE, 3);
  assert.equal(Object.values(result.dailyCounts).reduce((a, b) => a + b, 0), 3);
});

test('stored data is sanitized and current Mala cannot exceed 107', async () => {
  const { sanitizeJaapState } = await import('../lib/jaap.js');
  const result = sanitizeJaapState({ totalJaap: -9, totalMala: 'oops', totalJyoti: 4, currentMalaCount: 999, dailyCounts: { '2026-12-11': 5, bad: 100 } });
  assert.equal(result.totalJaap, 0);
  assert.equal(result.totalMala, 0);
  assert.equal(result.totalJyoti, 4);
  assert.equal(result.currentMalaCount, 107);
  assert.deepEqual(result.dailyCounts, { '2026-12-11': 5 });
});

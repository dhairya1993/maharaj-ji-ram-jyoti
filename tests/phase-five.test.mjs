import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPersonalExport, isSafeWallEntry, isValidSankalpTarget } from '../lib/phase-five.js';

test('accepts only supported Sankalp targets', () => {
  assert.equal(isValidSankalpTarget(27), true);
  assert.equal(isValidSankalpTarget(108), true);
  assert.equal(isValidSankalpTarget(100), false);
  assert.equal(isValidSankalpTarget(-1), false);
});

test('validates wall content length and unsafe markup/control characters', () => {
  assert.equal(isSafeWallEntry('श्री राम'), true);
  assert.equal(isSafeWallEntry('  '), false);
  assert.equal(isSafeWallEntry('<script>राम</script>'), false);
  assert.equal(isSafeWallEntry('राम'.repeat(50)), false);
});

test('builds a versioned personal data export without auth credentials', () => {
  const payload = buildPersonalExport({ exportedAt: '2026-12-11T00:00:00.000Z', jaap: { totalJaap: 108 }, sankalp: null, wallSubmissions: [] });
  assert.equal(payload.product, 'Maharaj Ji Ram Jyoti');
  assert.equal(payload.exportVersion, 1);
  assert.equal(payload.jaap.totalJaap, 108);
  assert.equal('password' in payload, false);
});

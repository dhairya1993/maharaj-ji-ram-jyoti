import test from 'node:test';
import assert from 'node:assert/strict';
import { getRepeatProgress, PHASE_NINE_REPEAT_OPTIONS, sanitizeRepeatTarget } from '../lib/phase-nine.js';

test('Phase 9 repeat options remain limited to supported choices', () => {
  assert.deepEqual([...PHASE_NINE_REPEAT_OPTIONS], [1, 3, 5, 11]);
  assert.equal(sanitizeRepeatTarget('5'), 5);
  assert.equal(sanitizeRepeatTarget(2), 3);
  assert.equal(sanitizeRepeatTarget('invalid'), 3);
});

test('Phase 9 repeat progress is bounded and rounded', () => {
  assert.equal(getRepeatProgress(0, 3), 0);
  assert.equal(getRepeatProgress(1, 3), 33);
  assert.equal(getRepeatProgress(3, 3), 100);
  assert.equal(getRepeatProgress(99, 3), 100);
  assert.equal(getRepeatProgress(-2, 3), 0);
});

test('Phase 9 component uses browser-native speech and exposes accessible fallback text', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../components/phase-nine-audio.tsx', import.meta.url), 'utf8');
  assert.match(source, /speechSynthesis/);
  assert.match(source, /SpeechSynthesisUtterance/);
  assert.match(source, /role="status"/);
  assert.match(source, /unsupported/);
  assert.match(source, /mantra-audio/);
});

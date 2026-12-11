import test from 'node:test';
import assert from 'node:assert/strict';
import { filterBhaktiEntries, sanitizeBookmarks } from '../lib/bhakti-library.js';

const sample = [
  { id: 'ram', category: 'ram', title: 'Shri Ram Naam', text: 'श्री राम', meaning: 'remembrance', keywords: ['ram'] },
  { id: 'hanuman', category: 'hanuman', title: 'Hanuman Mantra', text: 'ॐ हनुमते नमः', meaning: 'salutation', keywords: ['hanuman'] },
];

test('bookmark sanitizer removes unknown, duplicate and malformed ids', () => {
  assert.deepEqual(sanitizeBookmarks(['ram', 'ram', 'missing', 3, 'hanuman'], ['ram', 'hanuman']), ['ram', 'hanuman']);
  assert.deepEqual(sanitizeBookmarks('ram', ['ram']), []);
});

test('Bhakti library filters by category and localized searchable text', () => {
  assert.deepEqual(filterBhaktiEntries(sample, 'राम', 'all').map((entry) => entry.id), ['ram']);
  assert.deepEqual(filterBhaktiEntries(sample, '', 'hanuman').map((entry) => entry.id), ['hanuman']);
});

test('saved-only filter returns only bookmarked entries', () => {
  assert.deepEqual(filterBhaktiEntries(sample, '', 'all', true, ['hanuman']).map((entry) => entry.id), ['hanuman']);
});

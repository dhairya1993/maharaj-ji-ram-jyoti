import test from 'node:test';
import assert from 'node:assert/strict';
import { enqueueOfflineJaap, removeQueuedJaap, sanitizeOfflineQueue } from '../lib/offline-jaap.js';

const entry = { requestId: '123e4567-e89b-12d3-a456-426614174000', userId: '223e4567-e89b-12d3-a456-426614174000', createdAt: '2026-12-11T00:00:00.000Z' };
test('offline queue rejects malformed records and keeps valid records', () => {
  assert.deepEqual(sanitizeOfflineQueue([entry, { requestId: 'bad' }]), [entry]);
});
test('offline queue is idempotent by request id and bounded', () => {
  assert.equal(enqueueOfflineJaap([entry], entry).length, 1);
  assert.equal(enqueueOfflineJaap([], entry).length, 1);
  const full = Array.from({ length: 500 }, (_, i) => ({ ...entry, requestId: `${String(i).padStart(8, '0')}-e89b-12d3-a456-426614174000` }));
  assert.equal(enqueueOfflineJaap(full, { ...entry, requestId: 'ffffffff-e89b-12d3-a456-426614174000' }).length, 500);
});
test('successful sync removes only the matching request', () => {
  const other = { ...entry, requestId: '323e4567-e89b-12d3-a456-426614174000' };
  assert.deepEqual(removeQueuedJaap([entry, other], entry.requestId), [other]);
});

test('Phase 6 SQL enforces admin role inside both moderation RPCs', async () => {
  const { readFile } = await import('node:fs/promises');
  const sql = await readFile(new URL('../supabase/migrations/0005_offline_queue_admin_security.sql', import.meta.url), 'utf8');
  assert.equal((sql.match(/auth\.jwt\(\)->'app_metadata'->>'role'/g) ?? []).length, 2);
  assert.match(sql, /get_pending_ram_wall_entries/);
  assert.match(sql, /moderate_ram_wall_entry/);
  assert.match(sql, /42501/);
  assert.match(sql, /revoke all on function public\.moderate_ram_wall_entry/);
});

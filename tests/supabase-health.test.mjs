import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSupabaseHealth } from '../lib/supabase-health.js';

function jsonResponse(status, body = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('health check reports not_configured when Supabase env vars are absent', async () => {
  const status = await checkSupabaseHealth({ url: '', anonKey: '' });
  assert.deepEqual(status, {
    configured: false,
    reachable: false,
    authAvailable: false,
    schemaReady: false,
    schemaStatus: 'not_configured',
  });
});

test('health check rejects malformed Supabase URL without leaking credentials', async () => {
  const status = await checkSupabaseHealth({ url: 'https://user:pass@bad.supabase.co', anonKey: 'test-key', softLaunch: 'false' });
  assert.equal(status.configured, false);
  assert.equal(status.schemaStatus, 'invalid_config');
});

test('health check reports unreachable when network request fails', async () => {
  const status = await checkSupabaseHealth({
    url: 'https://example.supabase.co',
    anonKey: 'anon-key',
    softLaunch: 'false',
    fetchImpl: async () => {
      throw new TypeError('fetch failed');
    },
  });
  assert.deepEqual(status, {
    configured: true,
    reachable: false,
    authAvailable: false,
    schemaReady: false,
    schemaStatus: 'unreachable',
  });
});

test('health check reports auth_failed on invalid anon key', async () => {
  const status = await checkSupabaseHealth({
    url: 'https://example.supabase.co',
    anonKey: 'bad-key',
    softLaunch: 'false',
    fetchImpl: async () => jsonResponse(401, { message: 'Invalid API key' }),
  });
  assert.deepEqual(status, {
    configured: true,
    reachable: true,
    authAvailable: false,
    schemaReady: false,
    schemaStatus: 'auth_failed',
  });
});

test('health check reports migration_pending when tables or RPCs return 404', async () => {
  const status = await checkSupabaseHealth({
    url: 'https://example.supabase.co',
    anonKey: 'anon-key',
    softLaunch: 'false',
    fetchImpl: async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/v1/settings')) return jsonResponse(200, { external: {} });
      if (url.includes('get_pending_ram_wall_entries')) return jsonResponse(404, { code: 'PGRST202' });
      return jsonResponse(200, []);
    },
  });
  assert.deepEqual(status, {
    configured: true,
    reachable: true,
    authAvailable: true,
    schemaReady: false,
    schemaStatus: 'migration_pending',
  });
});

test('health check reports migration_pending when Phase 17A.16 tables, columns, or RPCs are missing', async () => {
  const cases = [
    { name: 'missing jaap_sync_batches table (404)', match: 'jaap_sync_batches', status: 404 },
    { name: 'missing jaap_stats Phase 17A.16 columns (400)', match: 'last_synced_at', status: 400 },
    { name: 'missing guest_jaap_imports transfer columns (400)', match: 'source_guest_user_id', status: 400 },
    { name: 'missing record_jaap_batch RPC (404)', match: 'rpc/record_jaap_batch', status: 404 },
    { name: 'missing transfer_guest_jaap_to_account RPC (404)', match: 'rpc/transfer_guest_jaap_to_account', status: 404 },
    { name: 'missing moderate_ram_wall_entry RPC (404)', match: 'rpc/moderate_ram_wall_entry', status: 404 },
  ];

  for (const testCase of cases) {
    const status = await checkSupabaseHealth({
      url: 'https://example.supabase.co',
      anonKey: 'anon-key',
      softLaunch: 'false',
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.endsWith('/auth/v1/settings')) return jsonResponse(200, { external: {} });
        if (url.includes(testCase.match)) return jsonResponse(testCase.status, { code: 'MISSING' });
        return jsonResponse(200, []);
      },
    });
    assert.deepEqual(
      status,
      {
        configured: true,
        reachable: true,
        authAvailable: true,
        schemaReady: false,
        schemaStatus: 'migration_pending',
      },
      testCase.name,
    );
  }
});

test('health check sends exact RPC signatures and reports ready only when full Phase 17A.16 schema exists', async () => {
  const rpcBodies = new Map();
  const status = await checkSupabaseHealth({
    url: 'https://example.supabase.co',
    anonKey: 'anon-key',
    softLaunch: 'false',
    fetchImpl: async (input, init) => {
      const url = String(input);
      if (url.endsWith('/auth/v1/settings')) return jsonResponse(200, { external: {} });
      if (url.includes('/rest/v1/rpc/')) {
        rpcBodies.set(url.split('/rest/v1/rpc/')[1], JSON.parse(String(init?.body || '{}')));
      }
      if (
        url.includes('/rest/v1/jaap_stats') ||
        url.includes('/rest/v1/sankalp_plans') ||
        url.includes('/rest/v1/jaap_sync_batches') ||
        url.includes('/rest/v1/guest_jaap_imports')
      ) {
        return jsonResponse(401);
      }
      if (
        url.includes('get_pending_ram_wall_entries') ||
        url.includes('get_my_ram_wall_submissions') ||
        url.includes('moderate_ram_wall_entry') ||
        url.includes('record_jaap_batch') ||
        url.includes('transfer_guest_jaap_to_account')
      ) {
        return jsonResponse(401);
      }
      return jsonResponse(200, {});
    },
  });
  assert.deepEqual(status, {
    configured: true,
    reachable: true,
    authAvailable: true,
    schemaReady: true,
    schemaStatus: 'ready',
  });
  assert.deepEqual(rpcBodies.get('record_jaap_batch'), {
    p_batch_id: '00000000-0000-0000-0000-000000000000',
    p_delta: 1,
    p_jaap_date: null,
  });
  assert.deepEqual(rpcBodies.get('transfer_guest_jaap_to_account'), {
    p_migration_id: '00000000-0000-0000-0000-000000000000',
    p_source_user_id: null,
    p_snapshot: null,
    p_strategy: 'merge',
    p_offline_batches: [],
  });
});

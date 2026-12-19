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

test('health check reports ready only when auth and migrations 0001-0005 objects exist', async () => {
  const status = await checkSupabaseHealth({
    url: 'https://example.supabase.co',
    anonKey: 'anon-key',
    softLaunch: 'false',
    fetchImpl: async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/v1/settings')) return jsonResponse(200, { external: {} });
      if (url.includes('/rest/v1/jaap_stats') || url.includes('/rest/v1/sankalp_plans')) return jsonResponse(401);
      if (url.includes('get_pending_ram_wall_entries')) return jsonResponse(401);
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
});

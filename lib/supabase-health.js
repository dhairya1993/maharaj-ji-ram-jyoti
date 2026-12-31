import { isSoftLaunchMode, isValidSupabaseOrigin, resolveSupabasePublicKey } from './soft-launch.js';

export { resolveSupabasePublicKey };

/**
 * @typedef {'not_configured' | 'invalid_config' | 'unreachable' | 'auth_failed' | 'migration_pending' | 'ready'} SupabaseSchemaStatus
 * @typedef {{ configured: boolean, reachable: boolean, authAvailable: boolean, schemaReady: boolean, schemaStatus: SupabaseSchemaStatus }} SupabaseHealthStatus
 */

/**
 * @param {typeof fetch} fetchImpl
 * @param {string} input
 * @param {RequestInit} init
 * @param {number} timeoutMs
 */
async function fetchWithTimeout(fetchImpl, input, init, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(input, { ...init, cache: 'no-store', signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves and validates public Supabase URL and key without throwing.
 * Never reads privileged server keys.
 *
 * @param {{ url?: string, anonKey?: string, publishableKey?: string }} [options]
 * @returns {{ url: string, key: string, validUrl: boolean, configured: boolean }}
 */
export function resolveSupabasePublicConfig(options = {}) {
  const url = (typeof options.url === 'string' ? options.url : (process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''))
    .trim()
    .replace(/\/$/, '');
  const key = resolveSupabasePublicKey(options);
  const validUrl = Boolean(url && isValidSupabaseOrigin(url));
  return {
    url,
    key,
    validUrl,
    configured: Boolean(validUrl && key),
  };
}

/**
 * Safely checks Supabase reachability, auth availability, and migration schema readiness
 * using only the public anon or publishable key. Never exposes keys, URLs, user data, or stack traces.
 *
 * @param {{ url?: string, anonKey?: string, publishableKey?: string, softLaunch?: string, fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<SupabaseHealthStatus>}
 */
export async function checkSupabaseHealth(options = {}) {
  if (isSoftLaunchMode(options.softLaunch ?? process.env.NEXT_PUBLIC_SOFT_LAUNCH)) {
    return {
      configured: false,
      reachable: false,
      authAvailable: false,
      schemaReady: false,
      schemaStatus: 'not_configured',
    };
  }

  const rawUrl = (options.url ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/$/, '');
  const anonKey = resolveSupabasePublicKey(options);
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 4000;

  if (!rawUrl && !anonKey) {
    return {
      configured: false,
      reachable: false,
      authAvailable: false,
      schemaReady: false,
      schemaStatus: 'not_configured',
    };
  }

  if (!rawUrl || !anonKey || !isValidSupabaseOrigin(rawUrl)) {
    return {
      configured: false,
      reachable: false,
      authAvailable: false,
      schemaReady: false,
      schemaStatus: 'invalid_config',
    };
  }

  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
  };

  let authRes;
  try {
    authRes = await fetchWithTimeout(fetchImpl, `${rawUrl}/auth/v1/settings`, { method: 'GET', headers }, timeoutMs);
  } catch {
    return {
      configured: true,
      reachable: false,
      authAvailable: false,
      schemaReady: false,
      schemaStatus: 'unreachable',
    };
  }

  if (authRes.status === 401 || authRes.status === 403) {
    return {
      configured: true,
      reachable: true,
      authAvailable: false,
      schemaReady: false,
      schemaStatus: 'auth_failed',
    };
  }

  const authAvailable = authRes.ok;

  try {
    const postJson = (rpcPath, payload) =>
      fetchWithTimeout(
        fetchImpl,
        `${rawUrl}/rest/v1/rpc/${rpcPath}`,
        { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) },
        timeoutMs,
      );

    const [
      jaapTable,
      sankalpTable,
      batchLedgerTable,
      guestImportsTable,
      globalRpc,
      approvedWallRpc,
      pendingWallRpc,
      myWallRpc,
      moderateWallRpc,
      batchJaapRpc,
      transferGuestRpc,
    ] = await Promise.all([
      fetchWithTimeout(
        fetchImpl,
        `${rawUrl}/rest/v1/jaap_stats?select=total_jaap,last_synced_at,sync_version,recent_sync_ids,is_anonymous_owner&limit=0`,
        { method: 'GET', headers },
        timeoutMs,
      ),
      fetchWithTimeout(fetchImpl, `${rawUrl}/rest/v1/sankalp_plans?select=user_id&limit=0`, { method: 'GET', headers }, timeoutMs),
      fetchWithTimeout(
        fetchImpl,
        `${rawUrl}/rest/v1/jaap_sync_batches?select=user_id,batch_id,delta,jaap_date,processed_at&limit=0`,
        { method: 'GET', headers },
        timeoutMs,
      ),
      fetchWithTimeout(
        fetchImpl,
        `${rawUrl}/rest/v1/guest_jaap_imports?select=user_id,migration_id,imported_total_jaap,source_guest_user_id,resolution_strategy&limit=0`,
        { method: 'GET', headers },
        timeoutMs,
      ),
      postJson('get_global_jaap_totals', {}),
      postJson('get_approved_ram_wall', {}),
      postJson('get_pending_ram_wall_entries', {}),
      postJson('get_my_ram_wall_submissions', {}),
      postJson('moderate_ram_wall_entry', {
        p_entry_id: '00000000-0000-0000-0000-000000000000',
        p_decision: 'approved',
      }),
      postJson('record_jaap_batch', {
        p_batch_id: '00000000-0000-0000-0000-000000000000',
        p_delta: 1,
        p_jaap_date: null,
      }),
      postJson('transfer_guest_jaap_to_account', {
        p_migration_id: '00000000-0000-0000-0000-000000000000',
        p_source_user_id: null,
        p_snapshot: null,
        p_strategy: 'merge',
        p_offline_batches: [],
      }),
    ]);

    const schemaProbes = [
      jaapTable,
      sankalpTable,
      batchLedgerTable,
      guestImportsTable,
      globalRpc,
      approvedWallRpc,
      pendingWallRpc,
      myWallRpc,
      moderateWallRpc,
      batchJaapRpc,
      transferGuestRpc,
    ];
    // PostgREST returns 404 (PGRST205/PGRST202) for missing tables/RPCs and 400 (42703/PGRST204) for missing columns.
    const missingObject = schemaProbes.some((res) => res.status === 404 || res.status === 400);
    if (missingObject) {
      return {
        configured: true,
        reachable: true,
        authAvailable,
        schemaReady: false,
        schemaStatus: 'migration_pending',
      };
    }

    if (
      globalRpc.status === 401 ||
      globalRpc.status === 403 ||
      approvedWallRpc.status === 401 ||
      approvedWallRpc.status === 403
    ) {
      return {
        configured: true,
        reachable: true,
        authAvailable,
        schemaReady: false,
        schemaStatus: 'auth_failed',
      };
    }

    const schemaReady = authAvailable && globalRpc.ok && approvedWallRpc.ok;
    return {
      configured: true,
      reachable: true,
      authAvailable,
      schemaReady,
      schemaStatus: schemaReady ? 'ready' : 'migration_pending',
    };
  } catch {
    return {
      configured: true,
      reachable: true,
      authAvailable,
      schemaReady: false,
      schemaStatus: 'unreachable',
    };
  }
}

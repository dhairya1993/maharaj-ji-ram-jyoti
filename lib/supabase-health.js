/**
 * @typedef {'not_configured' | 'invalid_config' | 'unreachable' | 'auth_failed' | 'migration_pending' | 'ready'} SupabaseSchemaStatus
 * @typedef {{ configured: boolean, reachable: boolean, authAvailable: boolean, schemaReady: boolean, schemaStatus: SupabaseSchemaStatus }} SupabaseHealthStatus
 */

/** @param {string} value */
function isValidHttpOrigin(value) {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !parsed.username &&
      !parsed.password &&
      !parsed.search &&
      !parsed.hash
    );
  } catch {
    return false;
  }
}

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
 * Resolves the Supabase public client key from NEXT_PUBLIC_SUPABASE_ANON_KEY
 * with backward-compatible fallback to NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
 * Never reads privileged server keys.
 *
 * @param {{ anonKey?: string, publishableKey?: string }} [options]
 * @returns {string}
 */
export function resolveSupabasePublicKey(options = {}) {
  const primary = typeof options.anonKey === 'string'
    ? options.anonKey.trim()
    : (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
  if (primary) return primary;
  return typeof options.publishableKey === 'string'
    ? options.publishableKey.trim()
    : (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
}

/**
 * Resolves and validates public Supabase URL and key without throwing.
 *
 * @param {{ url?: string, anonKey?: string, publishableKey?: string }} [options]
 * @returns {{ url: string, key: string, validUrl: boolean, configured: boolean }}
 */
export function resolveSupabasePublicConfig(options = {}) {
  const url = (typeof options.url === 'string' ? options.url : (process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''))
    .trim()
    .replace(/\/$/, '');
  const key = resolveSupabasePublicKey(options);
  const validUrl = Boolean(url && isValidHttpOrigin(url));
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
 * @param {{ url?: string, anonKey?: string, publishableKey?: string, fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 * @returns {Promise<SupabaseHealthStatus>}
 */
export async function checkSupabaseHealth(options = {}) {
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

  if (!rawUrl || !anonKey || !isValidHttpOrigin(rawUrl)) {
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
    const [jaapTable, sankalpTable, globalRpc, approvedWallRpc, pendingWallRpc] = await Promise.all([
      fetchWithTimeout(fetchImpl, `${rawUrl}/rest/v1/jaap_stats?select=total_jaap&limit=0`, { method: 'GET', headers }, timeoutMs),
      fetchWithTimeout(fetchImpl, `${rawUrl}/rest/v1/sankalp_plans?select=user_id&limit=0`, { method: 'GET', headers }, timeoutMs),
      fetchWithTimeout(
        fetchImpl,
        `${rawUrl}/rest/v1/rpc/get_global_jaap_totals`,
        { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: '{}' },
        timeoutMs,
      ),
      fetchWithTimeout(
        fetchImpl,
        `${rawUrl}/rest/v1/rpc/get_approved_ram_wall`,
        { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: '{}' },
        timeoutMs,
      ),
      fetchWithTimeout(
        fetchImpl,
        `${rawUrl}/rest/v1/rpc/get_pending_ram_wall_entries`,
        { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: '{}' },
        timeoutMs,
      ),
    ]);

    const missingObject = [jaapTable, sankalpTable, globalRpc, approvedWallRpc, pendingWallRpc].some(
      (res) => res.status === 404,
    );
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

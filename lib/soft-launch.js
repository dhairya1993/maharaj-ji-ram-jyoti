/**
 * Evaluates whether the explicit devotional soft-launch isolation flag is active.
 * When true, soft-launch mode takes precedence over any configured Supabase
 * URL or key so zero Supabase clients or network requests are created.
 *
 * @param {string | undefined} [flag]
 * @returns {boolean}
 */
export function isSoftLaunchMode(flag = process.env.NEXT_PUBLIC_SOFT_LAUNCH) {
  return String(flag ?? '').trim().toLowerCase() === 'true';
}

/** @param {string} value */
export function isValidSupabaseOrigin(value) {
  if (!value) return false;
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
 * Resolves public browser-safe Supabase settings while enforcing soft-launch precedence.
 *
 * @param {{ url?: string, anonKey?: string, softLaunch?: string }} [options]
 * @returns {{ configured: boolean, softLaunch: boolean, url: string, anonKey: string }}
 */
export function resolvePublicSupabaseConfig({
  url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  softLaunch = process.env.NEXT_PUBLIC_SOFT_LAUNCH,
} = {}) {
  const isSoftLaunch = isSoftLaunchMode(softLaunch);
  if (isSoftLaunch) {
    return { configured: false, softLaunch: true, url: '', anonKey: '' };
  }

  const normalizedUrl = String(url ?? '').trim().replace(/\/$/, '');
  const normalizedKey = String(anonKey ?? '').trim();
  const configured = Boolean(isValidSupabaseOrigin(normalizedUrl) && normalizedKey);

  return {
    configured,
    softLaunch: false,
    url: configured ? normalizedUrl : '',
    anonKey: configured ? normalizedKey : '',
  };
}

/**
 * Fetches aggregate-only global Jaap totals unless soft-launch mode or missing
 * Supabase config disables remote reads.
 *
 * @param {{ url?: string, anonKey?: string, softLaunch?: string, fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 */
export async function fetchPublicGlobalJaapTotals(options = {}) {
  const config = resolvePublicSupabaseConfig({
    url: options.url ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey:
      options.anonKey ??
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    softLaunch: options.softLaunch ?? process.env.NEXT_PUBLIC_SOFT_LAUNCH,
  });

  if (!config.configured) {
    return { configured: false, totals: null, message: 'not_configured' };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 5000);
  let response;
  try {
    response = await fetchImpl(`${config.url}/rest/v1/rpc/get_global_jaap_totals`, {
      method: 'POST',
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
      cache: 'no-store',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) throw new Error(`Global Jaap request failed (${response.status})`);
  const raw = await response.json();
  if (!raw || typeof raw !== 'object') throw new Error('Invalid Global Jaap response');

  const value = /** @type {Record<string, unknown>} */ (raw);
  /** @param {string} key */
  const safeNumber = (key) => {
    const number = Number(value[key]);
    return Number.isSafeInteger(number) && number >= 0 ? number : 0;
  };

  return {
    configured: true,
    message: 'ok',
    totals: {
      total_jaap: safeNumber('total_jaap'),
      total_mala: safeNumber('total_mala'),
      total_jyoti: safeNumber('total_jyoti'),
      today_jaap: safeNumber('today_jaap'),
      participants: safeNumber('participants'),
    },
  };
}

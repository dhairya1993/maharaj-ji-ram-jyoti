export type GlobalJaapTotals = {
  total_jaap: number;
  total_mala: number;
  total_jyoti: number;
  today_jaap: number;
  participants: number;
};

export type GlobalJaapResult =
  | { configured: false; totals: null; message: 'not_configured' }
  | { configured: true; totals: GlobalJaapTotals; message: 'ok' };

/**
 * Reads aggregate-only community totals from a Supabase RPC.
 * This uses only the public anon key; no privileged key is allowed in the browser.
 */
export async function fetchGlobalJaapTotals(): Promise<GlobalJaapResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '');
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return { configured: false, totals: null, message: 'not_configured' };
  try {
    const parsed = new URL(url);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) {
      return { configured: false, totals: null, message: 'not_configured' };
    }
  } catch {
    return { configured: false, totals: null, message: 'not_configured' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  let response: Response;
  try {
    response = await fetch(`${url}/rest/v1/rpc/get_global_jaap_totals`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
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
  const raw: unknown = await response.json();
  if (!raw || typeof raw !== 'object') throw new Error('Invalid Global Jaap response');

  const value = raw as Record<string, unknown>;
  const safeNumber = (key: keyof GlobalJaapTotals) => {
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

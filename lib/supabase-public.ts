import { fetchPublicGlobalJaapTotals, isSoftLaunchMode } from './soft-launch.js';
import { resolveSupabasePublicConfig } from './supabase-health.js';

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
 * Disabled completely in soft-launch mode; uses only the public anon or publishable key otherwise.
 */
export async function fetchGlobalJaapTotals(): Promise<GlobalJaapResult> {
  if (isSoftLaunchMode()) {
    return { configured: false, totals: null, message: 'not_configured' };
  }
  const { url, key, configured } = resolveSupabasePublicConfig({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!configured) {
    return { configured: false, totals: null, message: 'not_configured' };
  }
  return (await fetchPublicGlobalJaapTotals({ url, anonKey: key })) as GlobalJaapResult;
}

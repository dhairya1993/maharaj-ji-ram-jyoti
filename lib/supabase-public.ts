import { fetchPublicGlobalJaapTotals } from './soft-launch.js';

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
 * Disabled completely in soft-launch mode; uses only the public anon key otherwise.
 */
export async function fetchGlobalJaapTotals(): Promise<GlobalJaapResult> {
  return (await fetchPublicGlobalJaapTotals()) as GlobalJaapResult;
}

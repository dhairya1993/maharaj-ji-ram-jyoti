import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { resolveSupabasePublicConfig } from '@/lib/supabase-health.js';
import type { JaapState } from '@/lib/types';

export type RamJyotiSession = Session;

type JaapStatsRow = {
  user_id?: string;
  total_jaap: number;
  total_mala: number;
  current_mala_count: number;
  total_jyoti: number;
  updated_at?: string;
};

type DailyJaapStatsRow = {
  user_id?: string;
  jaap_date: string;
  jaap_count: number;
  updated_at?: string;
};

type SankalpPlanRow = {
  user_id: string;
  started_on: string;
  daily_target: number;
  baseline_daily_count: number;
  created_at: string;
  updated_at?: string;
};

export type Database = {
  public: {
    Tables: {
      jaap_stats: {
        Row: JaapStatsRow;
        Insert: Partial<JaapStatsRow>;
        Update: Partial<JaapStatsRow>;
        Relationships: [];
      };
      daily_jaap_stats: {
        Row: DailyJaapStatsRow;
        Insert: Partial<DailyJaapStatsRow>;
        Update: Partial<DailyJaapStatsRow>;
        Relationships: [];
      };
      sankalp_plans: {
        Row: SankalpPlanRow;
        Insert: Partial<SankalpPlanRow>;
        Update: Partial<SankalpPlanRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      record_one_jaap: {
        Args: { p_request_id: string };
        Returns: {
          duplicate?: boolean;
          mala_completed?: boolean;
          total_jaap: number;
          total_mala: number;
          current_mala_count: number;
          total_jyoti: number;
        };
      };
      import_guest_jaap_snapshot: {
        Args: { p_migration_id: string; p_snapshot: JaapState };
        Returns: {
          duplicate?: boolean;
          imported_total_jaap?: number;
          total_jaap: number;
          total_mala: number;
          current_mala_count: number;
          total_jyoti: number;
        };
      };
      reset_current_mala: {
        Args: Record<string, never>;
        Returns: {
          total_jaap: number;
          total_mala: number;
          current_mala_count: number;
          total_jyoti: number;
        };
      };
      start_my_sankalp: {
        Args: { p_daily_target: number };
        Returns: SankalpPlanRow;
      };
      end_my_sankalp: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      submit_ram_wall_entry: {
        Args: { p_entry_text: string };
        Returns: string;
      };
      get_approved_ram_wall: {
        Args: Record<string, never>;
        Returns: Array<{ id: string; entry_text: string; created_at: string }>;
      };
      get_my_ram_wall_submissions: {
        Args: Record<string, never>;
        Returns: Array<{ id: string; entry_text: string; status: 'pending' | 'approved' | 'rejected'; created_at: string }>;
      };
      delete_my_personal_seva_data: {
        Args: Record<string, never>;
        Returns: { deleted: boolean; auth_account_retained: boolean };
      };
      get_pending_ram_wall_entries: {
        Args: Record<string, never>;
        Returns: Array<{ id: string; entry_text: string; created_at: string }>;
      };
      moderate_ram_wall_entry: {
        Args: { p_entry_id: string; p_decision: 'approved' | 'rejected' };
        Returns: boolean;
      };
    };
  };
};

export type CloudJaapStats = {
  total_jaap: number;
  total_mala: number;
  current_mala_count: number;
  total_jyoti: number;
  dailyCounts: Record<string, number>;
};

let browserClient: SupabaseClient<Database> | null = null;
let cachedClientSignature = '';

function readBrowserSupabaseConfig() {
  return resolveSupabasePublicConfig({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}

export function isSupabaseConfigured() {
  return readBrowserSupabaseConfig().configured;
}

export function getSupabaseBrowserClient() {
  const config = readBrowserSupabaseConfig();
  if (!config.configured) return null;
  const signature = `${config.url}::${config.key}`;
  if (!browserClient || cachedClientSignature !== signature) {
    browserClient = createClient<Database>(config.url, config.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    });
    cachedClientSignature = signature;
  }
  return browserClient;
}

export async function signInWithEmail(email: string, password: string): Promise<RamJyotiSession> {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local.');
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (!data.session) throw new Error('Sign-in succeeded but no active session was returned.');
  return data.session;
}

export async function signUpWithEmail(email: string, password: string) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local.');
  const { data, error } = await client.auth.signUp({ email, password });
  if (error) throw error;
  return { session: data.session, confirmationRequired: !data.session };
}

export async function beginGoogleSignIn() {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local.');
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}${window.location.pathname}` },
  });
  if (error) throw error;
}

export async function consumeOAuthCallbackAsync(): Promise<RamJyotiSession | null> {
  const client = getSupabaseBrowserClient();
  if (!client) return null;
  // Supabase JS handles PKCE code exchange and URL cleanup when detectSessionInUrl is enabled.
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function getValidSession(): Promise<RamJyotiSession | null> {
  const client = getSupabaseBrowserClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function signOut() {
  const client = getSupabaseBrowserClient();
  if (!client) return;
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function loadCloudJaapStats(_session: RamJyotiSession): Promise<CloudJaapStats> {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');
  const [{ data: stats, error: statsError }, { data: dailyRows, error: dailyError }] = await Promise.all([
    client.from('jaap_stats').select('total_jaap,total_mala,current_mala_count,total_jyoti').maybeSingle(),
    client.from('daily_jaap_stats').select('jaap_date,jaap_count').order('jaap_date', { ascending: false }).limit(90),
  ]);
  if (statsError) throw statsError;
  if (dailyError) throw dailyError;
  if (!stats) throw new Error('Your Jaap profile is not ready yet. Please sign out and sign in again.');
  const dailyCounts: Record<string, number> = {};
  for (const row of dailyRows ?? []) dailyCounts[row.jaap_date] = Number(row.jaap_count) || 0;
  return {
    total_jaap: Number(stats.total_jaap) || 0,
    total_mala: Number(stats.total_mala) || 0,
    current_mala_count: Number(stats.current_mala_count) || 0,
    total_jyoti: Number(stats.total_jyoti) || 0,
    dailyCounts,
  };
}

export async function recordCloudJaap(_session: RamJyotiSession, requestId: string) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');
  const { data, error } = await client.rpc('record_one_jaap', { p_request_id: requestId });
  if (error) throw error;
  return data as { duplicate?: boolean; mala_completed?: boolean; total_jaap: number; total_mala: number; current_mala_count: number; total_jyoti: number };
}

export async function importGuestSnapshot(_session: RamJyotiSession, migrationId: string, snapshot: JaapState) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');
  const { data, error } = await client.rpc('import_guest_jaap_snapshot', {
    p_migration_id: migrationId,
    p_snapshot: snapshot,
  });
  if (error) throw error;
  return data as { duplicate?: boolean; total_jaap: number; total_mala: number; current_mala_count: number; total_jyoti: number };
}

export async function resetCloudCurrentMala(_session: RamJyotiSession) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');
  const { data, error } = await client.rpc('reset_current_mala');
  if (error) throw error;
  return data as { total_jaap: number; total_mala: number; current_mala_count: number; total_jyoti: number };
}

import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type { JaapState } from '@/lib/types';
import { buildAuthCaptchaOptions, getTurnstileSiteKey, isAnonymousAuthFlagEnabled, isEmailAuthFlagEnabled, isTurnstileEnabled, resolveAuthRedirectUrl } from './auth-recovery.js';
import { resolveConfiguredSiteUrl } from './site-url.js';
import { isSoftLaunchMode } from './soft-launch.js';
import { resolveSupabasePublicConfig } from './supabase-health.js';

export type RamJyotiSession = Session;

type JaapStatsRow = {
  user_id?: string;
  total_jaap: number;
  total_mala: number;
  current_mala_count: number;
  total_jyoti: number;
  sync_version?: number;
  last_synced_at?: string | null;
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
          malas_completed_count?: number;
          total_jaap: number;
          total_mala: number;
          current_mala_count: number;
          total_jyoti: number;
          sync_version?: number;
          last_synced_at?: string | null;
        };
      };
      record_jaap_batch: {
        Args: { p_batch_id: string; p_delta?: number; p_jaap_date?: string | null };
        Returns: {
          duplicate?: boolean;
          mala_completed?: boolean;
          malas_completed_count?: number;
          total_jaap: number;
          total_mala: number;
          current_mala_count: number;
          total_jyoti: number;
          sync_version?: number;
          last_synced_at?: string | null;
          jaap_date?: string;
          target_date_jaap?: number;
          today_date?: string;
          today_jaap?: number;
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
          sync_version?: number;
          last_synced_at?: string | null;
        };
      };
      transfer_guest_jaap_to_account: {
        Args: {
          p_migration_id: string;
          p_source_user_id?: string | null;
          p_snapshot?: JaapState | null;
          p_strategy?: 'merge' | 'keep_account';
          p_offline_batches?: Array<{ batchId: string; delta: number; jaapDate: string }> | null;
        };
        Returns: {
          duplicate?: boolean;
          strategy?: 'merge' | 'keep_account';
          conflict_detected?: boolean;
          imported_total_jaap?: number;
          offline_batches_folded?: number;
          total_jaap: number;
          total_mala: number;
          current_mala_count: number;
          total_jyoti: number;
          sync_version?: number;
          last_synced_at?: string | null;
        };
      };
      reset_current_mala: {
        Args: Record<string, never>;
        Returns: {
          total_jaap: number;
          total_mala: number;
          current_mala_count: number;
          total_jyoti: number;
          sync_version?: number;
          last_synced_at?: string | null;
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
  sync_version: number;
  last_synced_at: string | null;
  dailyCounts: Record<string, number>;
};

export function isAnonymousSession(session: RamJyotiSession | null | undefined): boolean {
  return Boolean(session?.user && session.user.is_anonymous === true);
}

export function isRegisteredSession(session: RamJyotiSession | null | undefined): boolean {
  return Boolean(session?.user && session.user.is_anonymous !== true);
}

let browserClient: SupabaseClient<Database> | null = null;
let cachedClientSignature = '';

function readBrowserSupabaseConfig() {
  return resolveSupabasePublicConfig({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}

export { getTurnstileSiteKey, isSoftLaunchMode, isTurnstileEnabled };

function getBrowserAuthRedirectUrl() {
  const origin = typeof window !== 'undefined' ? window.location.origin : null;
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  return resolveAuthRedirectUrl({
    origin,
    pathname,
    publicSiteUrl: resolveConfiguredSiteUrl(),
  });
}

export function isSupabaseConfigured() {
  if (isSoftLaunchMode()) return false;
  return readBrowserSupabaseConfig().configured;
}

export function isGoogleOAuthEnabled() {
  if (isSoftLaunchMode()) return false;
  return process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === 'true'
    || String(process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH ?? '').trim() === 'true';
}

export function isEmailAuthEnabled() {
  if (isSoftLaunchMode()) return false;
  return isEmailAuthFlagEnabled(process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH);
}

export function isAnonymousAuthEnabled() {
  if (isSoftLaunchMode()) return false;
  return isAnonymousAuthFlagEnabled(process.env.NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH);
}

export function getSupabaseBrowserClient() {
  if (!isSupabaseConfigured()) return null;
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

export async function signInWithEmail(email: string, password: string, captchaToken?: string): Promise<RamJyotiSession> {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local.');
  const options = buildAuthCaptchaOptions(captchaToken);
  const { data, error } = await client.auth.signInWithPassword(
    Object.keys(options).length > 0 ? { email, password, options } : { email, password },
  );
  if (error) throw error;
  if (!data.session) throw new Error('Sign-in succeeded but no active session was returned.');
  return data.session;
}

export async function signUpWithEmail(email: string, password: string, captchaToken?: string) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local.');
  const emailRedirectTo = getBrowserAuthRedirectUrl();
  const options = {
    ...(emailRedirectTo ? { emailRedirectTo } : {}),
    ...buildAuthCaptchaOptions(captchaToken),
  };
  const { data, error } = await client.auth.signUp(
    Object.keys(options).length > 0 ? { email, password, options } : { email, password },
  );
  if (error) throw error;
  return { session: data.session, confirmationRequired: !data.session };
}

export async function beginGoogleSignIn() {
  if (!isGoogleOAuthEnabled()) {
    throw new Error('Google sign-in is disabled until Google OAuth is enabled in Supabase.');
  }
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local.');
  const redirectTo = getBrowserAuthRedirectUrl();
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    ...(redirectTo ? { options: { redirectTo } } : {}),
  });
  if (error) throw error;
}

export async function requestPasswordReset(email: string, captchaToken?: string) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local.');
  const redirectTo = getBrowserAuthRedirectUrl();
  const options = {
    ...(redirectTo ? { redirectTo } : {}),
    ...buildAuthCaptchaOptions(captchaToken),
  };
  const { error } = await client.auth.resetPasswordForEmail(email, options);
  if (error) throw error;
}

export async function updateAccountPassword(password: string) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local.');
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) {
    throw new Error('Your password recovery session has expired or is invalid. Please request a new reset link.');
  }
  const { data, error } = await client.auth.updateUser({ password });
  if (error) throw error;
  return data.user;
}

export function subscribeToAuthEvents(
  listener: (event: string, session: RamJyotiSession | null) => void,
) {
  const client = getSupabaseBrowserClient();
  if (!client) return () => undefined;
  const { data } = client.auth.onAuthStateChange((event, nextSession) => {
    listener(event, nextSession);
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

let inFlightOAuthConsumePromise: Promise<RamJyotiSession | null> | null = null;

export async function consumeOAuthCallbackAsync(): Promise<RamJyotiSession | null> {
  const client = getSupabaseBrowserClient();
  if (!client) return null;

  if (inFlightOAuthConsumePromise) {
    return inFlightOAuthConsumePromise;
  }

  inFlightOAuthConsumePromise = (async () => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(
        window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash,
      );
      const oauthErrorDesc = (
        searchParams.get('error_description') ||
        hashParams.get('error_description') ||
        searchParams.get('error') ||
        hashParams.get('error') ||
        ''
      ).trim();
      if (oauthErrorDesc) {
        throw new Error(oauthErrorDesc);
      }

      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (data.session) return data.session;

      const authCode = searchParams.get('code')?.trim();
      if (authCode) {
        const { data: exchanged, error: exchangeError } = await client.auth.exchangeCodeForSession(authCode);
        if (exchangeError) throw exchangeError;
        return exchanged.session ?? null;
      }
      return null;
    }

    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session;
  })().finally(() => {
    inFlightOAuthConsumePromise = null;
  });

  return inFlightOAuthConsumePromise;
}

export async function getValidSession(): Promise<RamJyotiSession | null> {
  const client = getSupabaseBrowserClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function signInAsGuestAnonymously(captchaToken?: string): Promise<RamJyotiSession> {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured. Guest mode continues locally.');
  const options = buildAuthCaptchaOptions(captchaToken);
  const { data, error } = await client.auth.signInAnonymously(
    Object.keys(options).length > 0 ? { options } : undefined,
  );
  if (error) throw error;
  if (!data.session) throw new Error('Anonymous guest session could not be initialized.');
  return data.session;
}

export async function signOut() {
  const client = getSupabaseBrowserClient();
  if (!client) return;
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

function isMissingSchemaObjectError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String(error.code ?? '') : '';
  const message = 'message' in error ? String(error.message ?? '') : '';
  return (
    code === '42703' ||
    code === '42883' ||
    code === 'PGRST202' ||
    /does not exist|could not find the function/i.test(message)
  );
}

export async function loadCloudJaapStats(_session: RamJyotiSession): Promise<CloudJaapStats> {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');

  const [statsQuery, dailyQuery] = await Promise.all([
    client
      .from('jaap_stats')
      .select('total_jaap,total_mala,current_mala_count,total_jyoti,sync_version,last_synced_at,updated_at')
      .maybeSingle(),
    client
      .from('daily_jaap_stats')
      .select('jaap_date,jaap_count')
      .order('jaap_date', { ascending: false })
      .limit(90),
  ]);

  let stats = statsQuery.data as JaapStatsRow | null;
  let statsError = statsQuery.error;

  if (statsError && isMissingSchemaObjectError(statsError)) {
    const legacy = await client
      .from('jaap_stats')
      .select('total_jaap,total_mala,current_mala_count,total_jyoti,updated_at')
      .maybeSingle();
    stats = legacy.data as JaapStatsRow | null;
    statsError = legacy.error;
  }

  if (statsError) throw statsError;
  if (dailyQuery.error) throw dailyQuery.error;
  if (!stats) {
    return {
      total_jaap: 0,
      total_mala: 0,
      current_mala_count: 0,
      total_jyoti: 0,
      sync_version: 0,
      last_synced_at: null,
      dailyCounts: {},
    };
  }
  const dailyCounts: Record<string, number> = {};
  for (const row of dailyQuery.data ?? []) dailyCounts[row.jaap_date] = Number(row.jaap_count) || 0;
  return {
    total_jaap: Number(stats.total_jaap) || 0,
    total_mala: Number(stats.total_mala) || 0,
    current_mala_count: Number(stats.current_mala_count) || 0,
    total_jyoti: Number(stats.total_jyoti) || 0,
    sync_version: Number(stats.sync_version) || 0,
    last_synced_at: stats.last_synced_at ?? stats.updated_at ?? null,
    dailyCounts,
  };
}

export async function recordCloudJaap(_session: RamJyotiSession, requestId: string) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');
  const { data, error } = await client.rpc('record_one_jaap', { p_request_id: requestId });
  if (error) throw error;
  return data as {
    duplicate?: boolean;
    mala_completed?: boolean;
    malas_completed_count?: number;
    total_jaap: number;
    total_mala: number;
    current_mala_count: number;
    total_jyoti: number;
    sync_version?: number;
    last_synced_at?: string | null;
    jaap_date?: string;
    target_date_jaap?: number;
    today_date?: string;
    today_jaap?: number;
  };
}

export async function recordCloudJaapBatch(
  _session: RamJyotiSession,
  { batchId, delta = 1, jaapDate = null }: { batchId: string; delta?: number; jaapDate?: string | null },
) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');
  const { data, error } = await client.rpc('record_jaap_batch', {
    p_batch_id: batchId,
    p_delta: delta,
    p_jaap_date: jaapDate,
  });
  if (!error) {
    return data as {
      duplicate?: boolean;
      mala_completed?: boolean;
      malas_completed_count?: number;
      total_jaap: number;
      total_mala: number;
      current_mala_count: number;
      total_jyoti: number;
      sync_version?: number;
      last_synced_at?: string | null;
      jaap_date?: string;
      target_date_jaap?: number;
      today_date?: string;
      today_jaap?: number;
    };
  }
  if (!isMissingSchemaObjectError(error) || delta !== 1) {
    throw error;
  }
  return recordCloudJaap(_session, batchId);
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

export async function transferGuestJaapToAccount(
  _session: RamJyotiSession,
  {
    migrationId,
    sourceUserId = null,
    snapshot = null,
    strategy = 'merge',
    offlineBatches = [],
  }: {
    migrationId: string;
    sourceUserId?: string | null;
    snapshot?: JaapState | null;
    strategy?: 'merge' | 'keep_account';
    offlineBatches?: Array<{ batchId: string; delta: number; jaapDate: string }>;
  },
) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');
  const { data, error } = await client.rpc('transfer_guest_jaap_to_account', {
    p_migration_id: migrationId,
    p_source_user_id: sourceUserId,
    p_snapshot: snapshot,
    p_strategy: strategy,
    p_offline_batches: offlineBatches,
  });
  if (!error) {
    return data as {
      duplicate?: boolean;
      strategy?: 'merge' | 'keep_account';
      conflict_detected?: boolean;
      imported_total_jaap?: number;
      offline_batches_folded?: number;
      total_jaap: number;
      total_mala: number;
      current_mala_count: number;
      total_jyoti: number;
      sync_version?: number;
      last_synced_at?: string | null;
    };
  }
  if (isMissingSchemaObjectError(error) && strategy === 'merge' && snapshot) {
    return importGuestSnapshot(_session, migrationId, snapshot);
  }
  throw error;
}

export async function resetCloudCurrentMala(_session: RamJyotiSession) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Supabase is not configured.');
  const { data, error } = await client.rpc('reset_current_mala');
  if (error) throw error;
  return data as {
    total_jaap: number;
    total_mala: number;
    current_mala_count: number;
    total_jyoti: number;
    sync_version?: number;
    last_synced_at?: string | null;
  };
}

/**
 * Parses Supabase Auth redirect parameters from query string and hash fragment
 * to detect password recovery callbacks and invalid or expired link errors.
 *
 * @param {string} [search]
 * @param {string} [hash]
 */
export function parseAuthCallbackState(search = '', hash = '') {
  const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);

  const error = (searchParams.get('error') || hashParams.get('error') || '').trim();
  const errorCode = (searchParams.get('error_code') || hashParams.get('error_code') || '').trim();
  const errorDescription = (searchParams.get('error_description') || hashParams.get('error_description') || '').trim();
  const type = (searchParams.get('type') || hashParams.get('type') || '').trim().toLowerCase();

  const hasCode = Boolean(searchParams.get('code'));
  const hasAccessToken = Boolean(hashParams.get('access_token'));
  const hasTokenHash = Boolean(searchParams.get('token_hash'));
  const isRecoveryHint = type === 'recovery';

  return {
    hasError: Boolean(error || errorCode || errorDescription),
    error,
    errorCode,
    errorDescription,
    hasCode,
    hasAccessToken,
    hasTokenHash,
    isRecoveryHint,
    hasAuthParams: Boolean(error || errorCode || errorDescription || hasCode || hasAccessToken || hasTokenHash || type),
  };
}

/**
 * Validates new password inputs for the password recovery update form.
 *
 * @param {string} [password]
 * @param {string} [confirmPassword]
 * @returns {{ valid: boolean, reason: 'too_short' | 'mismatch' | null }}
 */
export function validateRecoveryPassword(password = '', confirmPassword = '') {
  if (typeof password !== 'string' || password.length < 8) {
    return { valid: false, reason: 'too_short' };
  }
  if (password !== confirmPassword) {
    return { valid: false, reason: 'mismatch' };
  }
  return { valid: true, reason: null };
}

/**
 * Validates email and password inputs before calling Supabase Auth endpoints.
 *
 * @param {{ email?: string, password?: string, mode?: 'in' | 'up' | 'forgot' }} input
 * @returns {{ valid: boolean, reason: 'email_required' | 'email_invalid' | 'password_too_short' | null }}
 */
export function validateAuthCredentials({ email = '', password = '', mode = 'in' } = {}) {
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  if (!cleanEmail) {
    return { valid: false, reason: 'email_required' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { valid: false, reason: 'email_invalid' };
  }
  if (mode !== 'forgot' && (typeof password !== 'string' || password.length < 8)) {
    return { valid: false, reason: 'password_too_short' };
  }
  return { valid: true, reason: null };
}

/**
 * Evaluates whether Email + Password login, signup, and password reset controls
 * are explicitly enabled via NEXT_PUBLIC_ENABLE_EMAIL_AUTH.
 * Defaults to false when unset, empty, or anything other than exact 'true'.
 *
 * @param {string | undefined} [flag]
 * @returns {boolean}
 */
export function isEmailAuthFlagEnabled(flag = process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH) {
  return String(flag ?? '').trim() === 'true';
}

/**
 * Evaluates whether background Supabase Anonymous Auth is explicitly enabled
 * via NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH. Defaults to false when unset, empty,
 * or anything other than exact 'true' so guest counting stays in localStorage
 * without hitting disabled `/auth/v1/signup` endpoints.
 *
 * @param {string | undefined} [flag]
 * @returns {boolean}
 */
export function isAnonymousAuthFlagEnabled(flag = process.env.NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH) {
  return String(flag ?? '').trim() === 'true';
}

/**
 * Reads an optional Cloudflare Turnstile public site key from environment configuration.
 *
 * @param {string | undefined} [value]
 * @returns {string | null}
 */
export function getTurnstileSiteKey(value = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Returns true when Cloudflare Turnstile client verification is configured.
 *
 * @param {string | undefined} [value]
 * @returns {boolean}
 */
export function isTurnstileEnabled(value = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
  return getTurnstileSiteKey(value) !== null;
}

/**
 * Builds optional Supabase Auth CAPTCHA options only when a non-empty token is supplied.
 *
 * @param {string | null | undefined} captchaToken
 * @returns {{ captchaToken?: string }}
 */
export function buildAuthCaptchaOptions(captchaToken) {
  if (typeof captchaToken !== 'string') return {};
  const trimmed = captchaToken.trim();
  return trimmed ? { captchaToken: trimmed } : {};
}

/**
 * Resolves a validated absolute redirect URL for email signup confirmation,
 * password recovery, and OAuth callbacks while keeping PKCE same-origin safety.
 *
 * @param {{ origin?: string | null, pathname?: string | null, publicSiteUrl?: string | null }} [input]
 * @returns {string | undefined}
 */
export function resolveAuthRedirectUrl({ origin = null, pathname = '/', publicSiteUrl = null } = {}) {
  const candidates = [origin, publicSiteUrl];
  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    try {
      const parsed = new URL(candidate.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') continue;
      if (parsed.username || parsed.password || parsed.search || parsed.hash) continue;
      const cleanPath =
        typeof pathname === 'string' && pathname.startsWith('/') && !pathname.startsWith('//')
          ? pathname.split('?')[0].split('#')[0] || '/'
          : '/';
      return `${parsed.origin}${cleanPath}`;
    } catch {
      continue;
    }
  }
  return undefined;
}

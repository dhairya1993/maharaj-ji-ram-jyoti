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

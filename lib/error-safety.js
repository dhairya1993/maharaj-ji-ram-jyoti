/**
 * Checks whether an error was caused by offline state or a browser fetch transport failure.
 *
 * @param {unknown} error
 * @param {boolean} [isOnline]
 * @returns {boolean}
 */
export function isNetworkFailureError(
  error,
  isOnline = typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? navigator.onLine : true,
) {
  if (isOnline === false) return true;
  if (error instanceof TypeError) return true;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String(error.message ?? '');
    return /failed to fetch|networkerror|network request failed|load failed/i.test(message);
  }
  return false;
}

const UNSAFE_ERROR_PATTERN =
  /select\s+|insert\s+|update\s+|delete\s+|pg_|sqlstate|constraint|relation\s+"|violates\s+|stack|syntax error|unexpected token|json\.parse|typeerror:|referenceerror:|node_modules|[a-z]:\\|\/app\/|eyJ[a-zA-Z0-9_-]+\.|pkce|code verifier|code_verifier|ssr framework|@supabase\/|sveltekit|next\.js/i;

/**
 * Maps internal runtime, SQL, or browser parse errors to a safe user-facing message
 * without exposing stack traces, filesystem paths, tokens, or database details.
 *
 * @param {unknown} error
 * @param {string} fallback
 * @returns {string}
 */
export function toSafeUserError(error, fallback) {
  if (isNetworkFailureError(error)) return fallback;
  const rawMessage =
    error instanceof Error
      ? error.message
      : error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
        ? error.message
        : '';
  const trimmed = rawMessage.trim();
  if (!trimmed || trimmed.length > 220 || UNSAFE_ERROR_PATTERN.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

/**
 * Normalizes OAuth and recovery callback errors without echoing untrusted
 * URL `error_description` strings or internal SDK/PKCE developer guidance.
 *
 * @param {{
 *   error?: string,
 *   errorDescription?: string,
 *   runtimeError?: unknown,
 *   fallback?: string,
 * }} [input]
 * @returns {string}
 */
export function toSafeAuthCallbackError({
  error = '',
  errorDescription = '',
  runtimeError = null,
  fallback = 'Could not complete sign-in. Please try again.',
} = {}) {
  const code = String(error || '').trim().toLowerCase();
  if (code === 'access_denied' || code.includes('cancel')) {
    return 'Google sign-in was cancelled. Your Guest Jaap remains saved on this device.';
  }

  const runtimeMessage =
    runtimeError instanceof Error
      ? runtimeError.message
      : runtimeError && typeof runtimeError === 'object' && 'message' in runtimeError && typeof runtimeError.message === 'string'
        ? runtimeError.message
        : '';
  const combinedHint = `${code} ${String(errorDescription || '')} ${runtimeMessage}`.toLowerCase();
  if (/pkce|code verifier|code_verifier|expired|otp_expired|invalid_grant|invalid flow/.test(combinedHint)) {
    return 'This sign-in link has expired or could not be completed. Please try again.';
  }

  if (runtimeError && !errorDescription) {
    return toSafeUserError(runtimeError, fallback);
  }
  return fallback;
}

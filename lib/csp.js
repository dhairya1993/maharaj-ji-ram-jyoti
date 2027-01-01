import { getPublicSiteUrl } from './site-url.js';
import { getTurnstileSiteKey } from './auth-recovery.js';
import { isSoftLaunchMode } from './soft-launch.js';

export const TURNSTILE_CSP_ORIGIN = 'https://challenges.cloudflare.com';

/**
 * Returns true only when strict CSP enforcement is explicitly enabled after
 * staging verification of zero Report-Only violations.
 *
 * @param {string | undefined} [flag]
 * @returns {boolean}
 */
export function shouldEnforceCsp(flag = process.env.NEXT_PUBLIC_ENFORCE_CSP) {
  return String(flag ?? '').trim().toLowerCase() === 'true';
}

/**
 * Returns the active CSP HTTP header name (Report-Only by default until tested).
 *
 * @param {string | undefined} [flag]
 * @returns {'Content-Security-Policy' | 'Content-Security-Policy-Report-Only'}
 */
export function getCspHeaderName(flag = process.env.NEXT_PUBLIC_ENFORCE_CSP) {
  return shouldEnforceCsp(flag) ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only';
}

/**
 * Builds a conservative Content-Security-Policy aligned with Next.js 16 static
 * RSC hydration scripts, verified Supabase origins, and optional Turnstile widgets.
 * Never introduces `unsafe-eval` or broad wildcards.
 *
 * @param {string | undefined} [supabaseUrl]
 * @param {string | undefined} [softLaunch]
 * @param {string | undefined} [turnstileSiteKey]
 * @returns {string}
 */
export function buildReportOnlyCsp(
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL,
  softLaunch = process.env.NEXT_PUBLIC_SOFT_LAUNCH,
  turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
) {
  const isSoftLaunch = isSoftLaunchMode(softLaunch);
  const supabaseOrigin = isSoftLaunch ? null : getPublicSiteUrl(supabaseUrl);
  const turnstileEnabled = !isSoftLaunch && Boolean(getTurnstileSiteKey(turnstileSiteKey));

  const scriptSources = turnstileEnabled
    ? `'self' 'unsafe-inline' ${TURNSTILE_CSP_ORIGIN}`
    : "'self' 'unsafe-inline'";
  const connectSources = [
    "'self'",
    ...(supabaseOrigin ? [supabaseOrigin] : []),
    ...(turnstileEnabled ? [TURNSTILE_CSP_ORIGIN] : []),
  ].join(' ');
  const frameSources = turnstileEnabled ? `'self' ${TURNSTILE_CSP_ORIGIN}` : "'none'";

  return [
    "default-src 'self'",
    // Next.js 16 statically prerendered routes emit inline RSC hydration scripts (`self.__next_f`).
    // Keep Report-Only with `'unsafe-inline'` until nonce middleware is introduced; omit `'unsafe-eval'`.
    `script-src ${scriptSources}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connectSources}`,
    `frame-src ${frameSources}`,
    "media-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

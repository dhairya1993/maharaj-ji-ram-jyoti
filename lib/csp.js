import { getPublicSiteUrl } from './site-url.js';
import { isSoftLaunchMode } from './soft-launch.js';

/**
 * Builds a conservative Content-Security-Policy-Report-Only policy aligned with
 * Next.js 16 static RSC hydration scripts and verified Supabase origins.
 * Never introduces `unsafe-eval` or broad wildcards.
 *
 * @param {string | undefined} [supabaseUrl]
 * @param {string | undefined} [softLaunch]
 * @returns {string}
 */
export function buildReportOnlyCsp(
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL,
  softLaunch = process.env.NEXT_PUBLIC_SOFT_LAUNCH,
) {
  const supabaseOrigin = isSoftLaunchMode(softLaunch) ? null : getPublicSiteUrl(supabaseUrl);
  const connectSources = supabaseOrigin ? `'self' ${supabaseOrigin}` : "'self'";

  return [
    "default-src 'self'",
    // Next.js 16 statically prerendered routes emit inline RSC hydration scripts (`self.__next_f`).
    // Keep Report-Only with `'unsafe-inline'` until nonce middleware is introduced; omit `'unsafe-eval'`.
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connectSources}`,
    "media-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

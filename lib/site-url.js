/**
 * Returns a validated absolute public site URL, or null until deployment config is supplied.
 * NEXT_PUBLIC_SITE_URL must be the canonical origin, e.g. https://example.com.
 */
export function getPublicSiteUrl(value = process.env.NEXT_PUBLIC_SITE_URL) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password || parsed.search || parsed.hash) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical public origin for metadata, robots.txt, and sitemap.xml.
 * Uses explicit NEXT_PUBLIC_SITE_URL first, falling back on Vercel Production builds
 * to Vercel's verified VERCEL_PROJECT_PRODUCTION_URL while keeping Preview deployments null.
 *
 * @param {{ siteUrl?: string, vercelEnv?: string, vercelProductionUrl?: string }} [input]
 */
export function resolveConfiguredSiteUrl({
  siteUrl = process.env.NEXT_PUBLIC_SITE_URL,
  vercelEnv = process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV,
  vercelProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL,
} = {}) {
  const explicit = getPublicSiteUrl(siteUrl);
  if (explicit) return explicit;
  const env = String(vercelEnv ?? '').trim().toLowerCase();
  if (env !== 'production' || typeof vercelProductionUrl !== 'string' || !vercelProductionUrl.trim()) {
    return null;
  }
  const host = vercelProductionUrl.trim().replace(/^https?:\/\//i, '');
  return getPublicSiteUrl(`https://${host}`);
}

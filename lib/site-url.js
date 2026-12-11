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

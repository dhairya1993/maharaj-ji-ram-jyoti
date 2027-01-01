/**
 * Detects whether the current build/runtime is a Vercel Preview deployment so
 * preview URLs are excluded from search indexing and canonical tags.
 *
 * @param {string | undefined} [vercelEnv]
 * @returns {boolean}
 */
export function isPreviewDeployment(
  vercelEnv = process.env.VERCEL_ENV ?? process.env.NEXT_PUBLIC_VERCEL_ENV,
) {
  return String(vercelEnv ?? '').trim().toLowerCase() === 'preview';
}

/**
 * Builds valid Schema.org WebSite structured data without fabricating unverified
 * organization addresses, contact points, social links, or production domains.
 *
 * @param {string | null} [publicSiteUrl]
 */
export function buildWebSiteJsonLd(publicSiteUrl = null) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Maharaj Ji Ram Jyoti',
    alternateName: ['महाराज जी राम ज्योति', 'મહારાજ જી રામ જ્યોતિ'],
    description:
      'एक विश्व, एक संकल्प, एक नाम — श्री राम। An independent, non-commercial Global Ram Naam Sankalp and digital seva dedicated to Neem Karoli Baba Maharaj Ji and Lord Hanuman Ji.',
    inLanguage: ['hi', 'en', 'gu'],
    isAccessibleForFree: true,
    about: ['Ram Naam Jaap', 'Neem Karoli Baba', 'Hanuman Ji'],
    ...(publicSiteUrl ? { url: publicSiteUrl } : {}),
  };
}

/**
 * Builds environment-aware robots directives (disallowing all crawling on Preview
 * deployments and protecting non-public routes in Production).
 *
 * @param {{ baseUrl: string | null, isPreview?: boolean }} input
 */
export function buildRobotsConfig({ baseUrl, isPreview = false }) {
  if (isPreview) {
    return {
      rules: { userAgent: '*', disallow: '/' },
    };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/offline'] },
    ...(baseUrl ? { sitemap: `${baseUrl}/sitemap.xml` } : {}),
  };
}

/**
 * Generates sitemap entries strictly for verified public routes in Production.
 *
 * @param {{ baseUrl: string | null, isPreview?: boolean }} input
 */
export function buildSitemapEntries({ baseUrl, isPreview = false }) {
  if (isPreview || !baseUrl) return [];
  return [
    {
      url: baseUrl,
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];
}

/**
 * Serializes JSON-LD safely for embedding inside a <script type="application/ld+json"> element.
 *
 * @param {unknown} data
 * @returns {string}
 */
export function serializeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

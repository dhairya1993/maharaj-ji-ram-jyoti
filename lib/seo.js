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
    alternateName: 'महाराज जी राम ज्योति',
    description:
      'A peaceful, non-commercial Global Ram Naam Sankalp and digital seva dedicated to Neem Karoli Baba Maharaj Ji and Lord Hanuman Ji.',
    inLanguage: ['hi', 'en', 'gu'],
    isAccessibleForFree: true,
    about: ['Ram Naam Jaap', 'Neem Karoli Baba', 'Hanuman Ji'],
    ...(publicSiteUrl ? { url: publicSiteUrl } : {}),
  };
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

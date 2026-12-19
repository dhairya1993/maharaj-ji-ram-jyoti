import type { MetadataRoute } from 'next';
import { getPublicSiteUrl } from '@/lib/site-url.js';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getPublicSiteUrl();
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/offline'] },
    ...(baseUrl ? { sitemap: `${baseUrl}/sitemap.xml` } : {}),
  };
}

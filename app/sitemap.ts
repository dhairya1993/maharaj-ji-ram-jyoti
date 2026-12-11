import type { MetadataRoute } from 'next';
import { getPublicSiteUrl } from '@/lib/site-url.js';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getPublicSiteUrl();
  if (!baseUrl) return [];
  return [{
    url: baseUrl,
    changeFrequency: 'weekly',
    priority: 1,
  }];
}

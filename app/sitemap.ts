import type { MetadataRoute } from 'next';
import { getPublicSiteUrl } from '@/lib/site-url.js';
import { buildSitemapEntries, isPreviewDeployment } from '@/lib/seo.js';

export default function sitemap(): MetadataRoute.Sitemap {
  const isPreview = isPreviewDeployment();
  const baseUrl = isPreview ? null : getPublicSiteUrl();
  return buildSitemapEntries({ baseUrl, isPreview }) as MetadataRoute.Sitemap;
}

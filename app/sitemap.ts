import type { MetadataRoute } from 'next';
import { resolveConfiguredSiteUrl } from '@/lib/site-url.js';
import { buildSitemapEntries, isPreviewDeployment } from '@/lib/seo.js';

export default function sitemap(): MetadataRoute.Sitemap {
  const isPreview = isPreviewDeployment();
  const baseUrl = isPreview ? null : resolveConfiguredSiteUrl();
  return buildSitemapEntries({ baseUrl, isPreview }) as MetadataRoute.Sitemap;
}

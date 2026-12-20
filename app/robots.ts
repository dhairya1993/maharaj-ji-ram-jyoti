import type { MetadataRoute } from 'next';
import { getPublicSiteUrl } from '@/lib/site-url.js';
import { buildRobotsConfig, isPreviewDeployment } from '@/lib/seo.js';

export default function robots(): MetadataRoute.Robots {
  const isPreview = isPreviewDeployment();
  const baseUrl = isPreview ? null : getPublicSiteUrl();
  return buildRobotsConfig({ baseUrl, isPreview });
}

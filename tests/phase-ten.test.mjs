import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getPublicSiteUrl } from '../lib/site-url.js';
import { buildRobotsConfig, buildSitemapEntries, buildWebSiteJsonLd, isPreviewDeployment, serializeJsonLd } from '../lib/seo.js';
import { isNetworkFailureError, toSafeUserError } from '../lib/error-safety.js';
import { buildReportOnlyCsp } from '../lib/csp.js';

const layout = await readFile(new URL('../app/layout.tsx', import.meta.url), 'utf8');
const nextConfig = await readFile(new URL('../next.config.ts', import.meta.url), 'utf8');
const robots = await readFile(new URL('../app/robots.ts', import.meta.url), 'utf8');
const sitemap = await readFile(new URL('../app/sitemap.ts', import.meta.url), 'utf8');
const health = await readFile(new URL('../app/api/health/route.ts', import.meta.url), 'utf8');
const setup = await readFile(new URL('../docs/SUPABASE_SETUP.md', import.meta.url), 'utf8');
const sw = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
const manifest = await readFile(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8');
const offlinePage = await readFile(new URL('../app/offline/page.tsx', import.meta.url), 'utf8');

test('canonical site URL accepts a clean HTTP(S) origin and normalizes paths', () => {
  assert.equal(getPublicSiteUrl('https://example.org/path/'), 'https://example.org');
  assert.equal(getPublicSiteUrl('http://localhost:3000'), 'http://localhost:3000');
});

test('canonical site URL rejects unsafe or malformed values', () => {
  for (const value of ['', 'not a url', 'javascript:alert(1)', 'https://user:pass@example.org', 'https://example.org/?x=1', 'https://example.org/#hash']) {
    assert.equal(getPublicSiteUrl(value), null);
  }
});

test('metadata only uses configured canonical origin and includes Open Graph site identity', () => {
  assert.match(layout, /metadataBase: publicSiteUrl \? new URL\(publicSiteUrl\) : undefined/);
  assert.match(layout, /siteName: 'Maharaj Ji Ram Jyoti'/);
});

test('robots and sitemap are wired to the validated canonical origin and exclude Preview indexing', () => {
  assert.match(robots, /buildRobotsConfig/);
  assert.match(robots, /isPreviewDeployment/);
  assert.match(sitemap, /buildSitemapEntries/);
  assert.match(sitemap, /isPreviewDeployment/);

  assert.equal(isPreviewDeployment('preview'), true);
  assert.equal(isPreviewDeployment('production'), false);
  assert.equal(isPreviewDeployment(undefined), false);

  const prodRobots = buildRobotsConfig({ baseUrl: 'https://maharaj-ji-ram-jyoti.vercel.app', isPreview: false });
  assert.deepEqual(prodRobots, {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/offline'] },
    sitemap: 'https://maharaj-ji-ram-jyoti.vercel.app/sitemap.xml',
  });

  const previewRobots = buildRobotsConfig({ baseUrl: null, isPreview: true });
  assert.deepEqual(previewRobots, {
    rules: { userAgent: '*', disallow: '/' },
  });

  const prodSitemap = buildSitemapEntries({ baseUrl: 'https://maharaj-ji-ram-jyoti.vercel.app', isPreview: false });
  assert.deepEqual(prodSitemap, [
    { url: 'https://maharaj-ji-ram-jyoti.vercel.app', changeFrequency: 'weekly', priority: 1 },
  ]);

  assert.deepEqual(buildSitemapEntries({ baseUrl: 'https://maharaj-ji-ram-jyoti.vercel.app', isPreview: true }), []);
  assert.deepEqual(buildSitemapEntries({ baseUrl: null, isPreview: false }), []);
});

test('health endpoint returns minimal non-sensitive status and disables caching', () => {
  assert.match(health, /status: 'ok'/);
  assert.match(health, /Cache-Control': 'no-store'/);
  assert.doesNotMatch(health, /SUPABASE_SERVICE_ROLE_KEY|process\.env/);
});

test('production HSTS is conditional and defensive headers are present', () => {
  assert.match(nextConfig, /process\.env\.NODE_ENV === 'production'/);
  assert.match(nextConfig, /Strict-Transport-Security/);
  assert.match(nextConfig, /X-Content-Type-Options/);
  assert.match(nextConfig, /X-Frame-Options/);
  assert.match(nextConfig, /Referrer-Policy/);
  assert.match(nextConfig, /Content-Security-Policy-Report-Only/);
});

test('Report-Only CSP scopes connect-src to validated Supabase origin without unsafe-eval or wildcards', () => {
  const cspWithSupabase = buildReportOnlyCsp('https://tbxnnhmkwtohcxlwhzza.supabase.co/', 'false');
  assert.match(cspWithSupabase, /connect-src 'self' https:\/\/tbxnnhmkwtohcxlwhzza\.supabase\.co;/);
  assert.match(cspWithSupabase, /script-src 'self' 'unsafe-inline'/);
  assert.doesNotMatch(cspWithSupabase, /unsafe-eval|\*/);

  const cspWithoutSupabase = buildReportOnlyCsp('', 'false');
  assert.match(cspWithoutSupabase, /connect-src 'self';/);
  assert.match(cspWithoutSupabase, /frame-ancestors 'none'/);
});

test('Supabase setup guide documents offline queue and release checks accurately', () => {
  assert.match(setup, /Offline Jaap queue-and-sync is implemented/);
  assert.match(setup, /Phase 10 — site metadata and operational checks/);
});

test('Open Graph, Twitter, canonical conditional wiring, and safe JSON-LD WebSite schema are valid', () => {
  assert.match(layout, /alternates:\s*\{\s*canonical:\s*'\/'\s*\}/);
  assert.match(layout, /twitter:\s*\{/);
  assert.match(layout, /card:\s*'summary_large_image'/);
  assert.match(layout, /locale:\s*'en_US'/);
  assert.match(layout, /title:\s*'Maharaj Ji Ram Jyoti \| Digital Ram Naam Jaap'/);
  assert.match(layout, /\$\{publicSiteUrl\}\/images\/maharaj-ji-ram-jyoti-og\.jpg/);
  assert.match(layout, /width:\s*1200/);
  assert.match(layout, /height:\s*630/);
  assert.match(layout, /Dedicated to Neem Karoli Baba Maharaj Ji/);
  assert.match(layout, /एक विश्व, एक संकल्प, एक नाम — श्री राम/);
  assert.match(layout, /नीम करोली बाबा/);
  assert.match(layout, /નીમ કરોલી બાબા/);
  assert.match(layout, /previewDeployment\s*\?\s*\{\s*index:\s*false,\s*follow:\s*false,\s*nocache:\s*true\s*\}/);
  assert.match(offlinePage, /robots:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);
  assert.doesNotMatch(layout, /dangerouslySetInnerHTML/);

  const schemaWithoutDomain = buildWebSiteJsonLd(null);
  assert.equal(schemaWithoutDomain['@type'], 'WebSite');
  assert.equal('url' in schemaWithoutDomain, false);

  const schemaWithDomain = buildWebSiteJsonLd('https://maharaj-ji-ram-jyoti.vercel.app');
  assert.equal(schemaWithDomain.url, 'https://maharaj-ji-ram-jyoti.vercel.app');
  assert.deepEqual(schemaWithDomain.alternateName, ['महाराज जी राम ज्योति', 'મહારાજ જી રામ જ્યોતિ']);
  const escaped = serializeJsonLd({ '@type': 'WebSite', name: '</script><script>' });
  assert.equal(escaped.includes('<'), false);
  assert.deepEqual(JSON.parse(serializeJsonLd(schemaWithDomain)), schemaWithDomain);
});

test('service worker atomically precaches app shell and excludes API/auth responses', () => {
  assert.match(sw, /maharaj-ji-ram-jyoti-shell-v5/);
  assert.match(sw, /'\/'/);
  assert.match(sw, /OFFLINE_URL/);
  assert.match(sw, /\/images\/maharaj-ji-emblem\.webp/);
  assert.match(sw, /url\.pathname\.startsWith\('\/api\/'\)/);
  assert.match(sw, /if\s*\(!response\.ok\)/);
  assert.match(sw, /await self\.skipWaiting\(\)/);

  const parsedManifest = JSON.parse(manifest);
  assert.equal(parsedManifest.start_url, '/');
  assert.equal(parsedManifest.icons.length >= 3, true);
  assert.match(offlinePage, /आप अभी ऑफलाइन हैं/);
  assert.match(offlinePage, /You are offline/);
  assert.match(offlinePage, /તમે હાલ ઑફલાઇન છો/);
});

test('error recovery boundaries and safe error mapping omit stack traces and SQL details', async () => {
  const appError = await readFile(new URL('../app/error.tsx', import.meta.url), 'utf8');
  const globalError = await readFile(new URL('../app/global-error.tsx', import.meta.url), 'utf8');
  const notFound = await readFile(new URL('../app/not-found.tsx', import.meta.url), 'utf8');

  assert.match(appError, /^'use client';/);
  assert.match(appError, /useRouter/);
  assert.doesNotMatch(appError, /error\.stack|error\.message/);

  assert.match(globalError, /^'use client';/);
  assert.match(globalError, /<html lang="hi">/);
  assert.doesNotMatch(globalError, /error\.stack|error\.message/);

  assert.match(notFound, /404/);
  assert.match(notFound, /href="\/"/);

  assert.equal(isNetworkFailureError(new TypeError('Failed to fetch'), true), true);
  assert.equal(isNetworkFailureError({ message: 'TypeError: Failed to fetch' }, true), true);
  assert.equal(
    toSafeUserError(new Error('insert or update on table "jaap_stats" violates foreign key constraint'), 'Safe fallback'),
    'Safe fallback',
  );
  assert.equal(toSafeUserError(new Error('Invalid login credentials'), 'Safe fallback'), 'Invalid login credentials');
});

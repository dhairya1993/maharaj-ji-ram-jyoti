import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getPublicSiteUrl } from '../lib/site-url.js';

const layout = await readFile(new URL('../app/layout.tsx', import.meta.url), 'utf8');
const nextConfig = await readFile(new URL('../next.config.ts', import.meta.url), 'utf8');
const robots = await readFile(new URL('../app/robots.ts', import.meta.url), 'utf8');
const sitemap = await readFile(new URL('../app/sitemap.ts', import.meta.url), 'utf8');
const health = await readFile(new URL('../app/api/health/route.ts', import.meta.url), 'utf8');
const setup = await readFile(new URL('../docs/SUPABASE_SETUP.md', import.meta.url), 'utf8');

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

test('robots and sitemap are wired to the validated canonical origin', () => {
  assert.match(robots, /sitemap: `\$\{baseUrl\}\/sitemap\.xml`/);
  assert.match(sitemap, /if \(!baseUrl\) return \[\]/);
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
});

test('Supabase setup guide documents offline queue and release checks accurately', () => {
  assert.match(setup, /Offline Jaap queue-and-sync is implemented/);
  assert.match(setup, /Phase 10 — site metadata and operational checks/);
});

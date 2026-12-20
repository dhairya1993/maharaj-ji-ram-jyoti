# Phase 17A.12 — SEO, Canonical Domain & Website Identity Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration`  
**Base HEAD:** `688ba929c7461926d6e2bc64f67ab88911f7d53e`  
**Approved Canonical URL:** `https://maharaj-ji-ram-jyoti.vercel.app`

---

## 1. Summary of Changes

Phase 17A.12 configures the canonical domain, search-indexing policy (Production vs. Vercel Preview), trilingual metadata, factual `WebSite` JSON-LD, `/robots.txt`, `/sitemap.xml`, `/offline` `noindex` isolation, and PWA/icon verification strictly in local files without modifying Vercel or Supabase remote state.

### Modified Tracked Files (Phase 17A.12)

| File | Purpose |
| --- | --- |
| `lib/seo.js` | Added `isPreviewDeployment()`, `buildRobotsConfig({ baseUrl, isPreview })`, and `buildSitemapEntries({ baseUrl, isPreview })`; updated `buildWebSiteJsonLd` with trilingual `alternateName` (`महाराज जी राम ज्योति`, `મહારાજ જી રામ જ્યોતિ`), `inLanguage: ["hi", "en", "gu"]`, `isAccessibleForFree: true`, `about`, and non-commercial devotional description. |
| `app/layout.tsx` | Wired `isPreviewDeployment()` and `getPublicSiteUrl()`, `metadataBase`, `alternates: { canonical: '/' }`, `robots` (`index: false, follow: false, nocache: true` on Preview; `index: true, follow: true` otherwise), Open Graph, Twitter cards, and trilingual keywords (`hi`, `en`, `gu`). |
| `app/robots.ts` | Wired to `isPreviewDeployment()`, `getPublicSiteUrl()`, and `buildRobotsConfig()`. |
| `app/sitemap.ts` | Wired to `isPreviewDeployment()`, `getPublicSiteUrl()`, and `buildSitemapEntries()`. |
| `app/offline/page.tsx` | Added `export const metadata: Metadata = { title: 'Offline | Maharaj Ji Ram Jyoti', robots: { index: false, follow: false } }`. |
| `.env.example` | Set documented example `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app`. |
| `tests/phase-ten.test.mjs` | Added automated contract tests covering Production vs. Preview `robots`/`sitemap` behavior, trilingual metadata, `/offline` `noindex`, and JSON-LD `alternateName`. |

### Local Ignored Environment Configuration

- `.env.local` (git-ignored): Configured `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` while preserving all existing local secrets unprinted and untouched.

---

## 2. Production vs. Preview SEO Verification (Built `.next` Artifacts)

### A. Normal / Production Build (`NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app`)

1. **`robots.txt` (`.next/server/app/robots.txt.body`):**
   ```txt
   User-Agent: *
   Allow: /
   Disallow: /api/
   Disallow: /offline

   Sitemap: https://maharaj-ji-ram-jyoti.vercel.app/sitemap.xml
   ```
2. **`sitemap.xml` (`.next/server/app/sitemap.xml.body`):**
   ```xml
   <?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://maharaj-ji-ram-jyoti.vercel.app</loc><changefreq>weekly</changefreq><priority>1</priority></url></urlset>
   ```
   Public route `/` only; no private, account, admin, API, recovery, or `/offline` URLs are listed.
3. **`index.html` (`/` metadata & tags):**
   - `<title>Maharaj Ji Ram Jyoti | Dedicated to Neem Karoli Baba Maharaj Ji</title>`
   - `<meta name="robots" content="index, follow"/>`
   - `<link rel="canonical" href="https://maharaj-ji-ram-jyoti.vercel.app"/>`
   - `<meta property="og:url" content="https://maharaj-ji-ram-jyoti.vercel.app"/>`
   - `<meta property="og:image" content="https://maharaj-ji-ram-jyoti.vercel.app/images/maharaj-ji.webp"/>` (alongside `/icon-512.png`)
   - `<meta name="twitter:image" content="https://maharaj-ji-ram-jyoti.vercel.app/images/maharaj-ji.webp"/>`
4. **Structured Data (`WebSite` JSON-LD rendered in `/`):**
   ```json
   {
     "@context": "https://schema.org",
     "@type": "WebSite",
     "name": "Maharaj Ji Ram Jyoti",
     "alternateName": ["महाराज जी राम ज्योति", "મહારાજ જી રામ જ્યોતિ"],
     "description": "एक विश्व, एक संकल्प, एक नाम — श्री राम। An independent, non-commercial Global Ram Naam Sankalp and digital seva dedicated to Neem Karoli Baba Maharaj Ji and Lord Hanuman Ji.",
     "inLanguage": ["hi", "en", "gu"],
     "isAccessibleForFree": true,
     "about": ["Ram Naam Jaap", "Neem Karoli Baba", "Hanuman Ji"],
     "url": "https://maharaj-ji-ram-jyoti.vercel.app"
   }
   ```
   **Factual Accuracy Check:** No fabricated reviews, aggregate ratings, postal addresses, legal organization entities, or misleading claims are included.
5. **`/offline` (`.next/server/app/offline.html`):**
   - Contains `<meta name="robots" content="noindex, nofollow"/>` and is disallowed in `robots.txt`.

### B. Preview Build (`VERCEL_ENV=preview`)

Verified via an isolated `VERCEL_ENV=preview` build followed immediately by a clean normal rebuild (`NORMAL_REBUILD_EXIT=0`):

1. **`robots.txt` (Preview):**
   ```txt
   User-Agent: *
   Disallow: /
   ```
2. **`sitemap.xml` (Preview):**
   ```xml
   <?xml version="1.0" encoding="UTF-8"?>
   <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
   </urlset>
   ```
3. **`index.html` (Preview):**
   - `PREVIEW_ROBOTS=<meta name="robots" content="noindex, nofollow, nocache"/>`
   - `PREVIEW_HAS_CANONICAL=False` (canonical URL suppressed on Preview builds so Preview URLs do not compete with Production indexing).

---

## 3. PWA Manifest, Service Worker & Asset Verification

Inspected `public/manifest.webmanifest`, `public/sw.js`, and `public/` assets:

- **Manifest (`public/manifest.webmanifest`):**
  - `"name": "Maharaj Ji Ram Jyoti"`
  - `"short_name": "Ram Jyoti"`
  - `"start_url": "/"`, `"scope": "/"`
  - `"display": "standalone"`, `"lang": "hi"`
  - Icons: `/icon-192.png` (47,921 bytes), `/icon-512.png` (257,071 bytes), `/favicon.svg` (281 bytes)
- **Service Worker (`public/sw.js`):**
  - Cache name: `maharaj-ji-ram-jyoti-shell-v5`
  - Offline fallback: `/offline`
  - Precached assets verified on disk in `public/`: `/`, `/offline`, `/manifest.webmanifest`, `/favicon.png` (6,896 bytes), `/icon-192.png`, `/icon-512.png`, `/apple-icon.png` (42,780 bytes), `/favicon.svg`, `/images/maharaj-ji-emblem.webp` (21,450 bytes).
- **Trilingual Identity & Devotional Assets:**
  - Hindi (`hi`), Gujarati (`gu`), and English (`en`) metadata, keywords, alternate names, and `एक विश्व, एक संकल्प, एक नाम — श्री राम` slogan verified alongside `Dedicated to Neem Karoli Baba Maharaj Ji`.
  - All 11 `public/images/*.webp` assets verified present on disk.

---

## 4. Automated Verification Results

All four local validation gates passed after all Phase 17A.12 edits (with `.next/` built in normal Production config mode):

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Unit & Contract Tests | `npm test` | **PASS (85/85)** | 85 passed, 0 failed, 0 cancelled, 0 skipped (`node --test tests/*.test.mjs`) |
| TypeScript | `npm run typecheck` | **PASS** | `tsc --noEmit` exited with code 0 |
| ESLint | `npm run lint` | **PASS** | `eslint .` — 0 errors, 7 pre-existing `react-hooks/set-state-in-effect` warnings (`components/phase-four-seva.tsx`, `components/phase-nine-audio.tsx`, `components/phase-seven-library.tsx`, `components/phase-six-admin.tsx`) |
| Production Build | `npm run build` | **PASS** | `next build` (Next.js 16.5.1 Turbopack) generated `/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml` |

---

## 5. Git Status & Remote Isolation Confirmation

- **Branch:** `supabase-mumbai-integration` (HEAD `688ba929c7461926d6e2bc64f67ab88911f7d53e`)
- **Pre-existing + Phase 17A.12 Working Tree Files (`git status --short` before adding this report):**
  - Modified tracked (`M`): `.env.example`, `app/globals.css`, `app/layout.tsx`, `app/offline/page.tsx`, `app/robots.ts`, `app/sitemap.ts`, `components/account-control.tsx`, `lib/auth-recovery.js`, `lib/seo.js`, `tests/auth-contract.test.mjs`, `tests/phase-ten.test.mjs`
  - Untracked (`??`): `docs/PHASE_17A_10_AUTH_UX_REPORT.md`, `docs/PHASE_17A_11_1_AUTH_UX_REMEDIATION_REPORT.md`, `docs/PHASE_17A_11_INDEPENDENT_AUTH_QA_REPORT.md`, `docs/PHASE_17A_7_2_INDEPENDENT_BACKUP_REAUDIT_REPORT.md`, `docs/PHASE_17A_8_PREVIEW_PREFLIGHT_REPORT.md`, `docs/PHASE_17A_9_FULL_CLOUD_TRANSITION_PLAN.md` (+ `docs/PHASE_17A_12_SEO_CANONICAL_REPORT.md`)
- **Remote Isolation Confirmed:**
  - No Git commit, push, merge, rebase, reset, or stash was run.
  - No Vercel environment variable edits or deployments were executed.
  - No Supabase database queries, migrations, or Auth changes were executed.

---

## 6. Remaining Operational / Deployment Blockers

1. **Vercel Production Environment Variable:** When authorized to configure/deploy Production, set `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` in Vercel **Production** environment variables (and keep Preview free of Production canonical indexing via `VERCEL_ENV=preview`).
2. **Live Domain Verification:** After a future authorized Production deployment, verify live HTTP responses for `https://maharaj-ji-ram-jyoti.vercel.app/`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, and `/offline` headers/tags.

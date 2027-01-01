# PHASE 17A.61 — SOCIAL SHARING PREVIEW & OPEN GRAPH IMAGE OPTIMIZATION REPORT

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch / HEAD:** `main` @ `fcab2e3651f2bf26e0709cbfc5a5992df07bb01d` (unchanged — no commits, pushes, or deployments performed)  
**Target Production Domain:** `https://maharaj-ji-ram-jyoti.vercel.app`  
**Execution Scope:** Local implementation, visual inspection, HTTP serving check, automated tests, and build verification only. Zero Vercel, Supabase, Google OAuth, or Git mutations executed.

---

## 1. Existing Metadata Audit (Root Cause Findings)

Before editing any file, `app/layout.tsx`, `app/page.tsx`, `app/privacy/page.tsx`, and existing metadata tests (`tests/phase-ten.test.mjs`, `tests/devotional-images.test.mjs`) were inspected:

1. **Primary Root Cause (`app/layout.tsx` lines 53–71):**
   - `openGraph.images` listed two entries, with the primary entry pointing to `${publicSiteUrl}/images/maharaj-ji.webp` (`453 × 640`, vertical `0.71:1` portrait photo of Maharaj Ji) and the secondary entry pointing to `${publicSiteUrl}/icon-512.png` (`512 × 512`).
   - `twitter.card` was set to `'summary'` and `twitter.images` pointed to `${publicSiteUrl}/images/maharaj-ji.webp`.
   - `openGraph.locale` was `'hi_IN'` with `alternateLocale: ['en_IN', 'gu_IN']`, and `openGraph.title` / `description` used the portrait subtitle instead of the concise digital Jaap preview copy.
2. **Secondary Page Alignment (`app/privacy/page.tsx` lines 31–56):**
   - `app/privacy/page.tsx` also defined route-level `openGraph.images` and `twitter.images` using `${publicSiteUrl}/images/maharaj-ji.webp` (`453 × 640`) with `twitter.card: 'summary'`.
3. **Why Facebook Displayed Maharaj Ji's Portrait:**
   - Facebook, WhatsApp, and LinkedIn crawlers read the first `og:image` tag emitted by `app/layout.tsx`. Because `${publicSiteUrl}/images/maharaj-ji.webp` was the primary `og:image`, Facebook cached and displayed the raw portrait instead of a branded `1200 × 630` link card.
4. **Canonical, `metadataBase`, & Preview Isolation:**
   - `metadataBase` (`publicSiteUrl ? new URL(publicSiteUrl) : undefined`), `alternates: { canonical: '/' }`, and Preview `robots: { index: false, follow: false, nocache: true }` (when `isPreviewDeployment()` returns `true` and `publicSiteUrl` is `null`) were already cleanly guarded in `app/layout.tsx` and preserved intact.

---

## 2. Dedicated Open Graph Image Details

Created **`public/images/maharaj-ji-ram-jyoti-og.jpg`** using locally installed `sharp` compositing vector SVG typography/diya artwork with cutouts of the project's own CC0 Blender Cycles 5-Mukhi Rudraksha render (`assets/blender/renders/cycles_rudraksha_macro.png`):

| Property | Measured Value |
| :--- | :--- |
| **Output Path** | `public/images/maharaj-ji-ram-jyoti-og.jpg` |
| **Dimensions** | `1200 × 630` pixels (`1.91:1` Open Graph landscape ratio) |
| **Format** | JPEG (`mozjpeg`, `quality: 90`, `4:4:4` chroma subsampling) |
| **File Size** | `134,656` bytes (`131.50 KB`, well below `500 KB` limit) |
| **Palette** | Warm ivory gradient (`#FCF9F1` -> `#EBE0C8`), deep forest green (`#18372F` -> `#0E221D`), antique muted gold (`#E5C57B` / `#C89B4B` / `#7D5618`) |
| **Visual Elements** | 26-bead 5-Mukhi Rudraksha Mala ring + Sumeru crimson-gold silk tassel + glowing brass Digital Jyoti diya + subtle Devanagari `श्री राम जय राम जय जय राम` sanctuary watermark |
| **Featured Text** | `108 JAAP · ONE MALA · ONE DIGITAL JYOTI`, `MAHARAJ JI RAM JYOTI`, `Digital Ram Naam Jaap`, `एक विश्व · एक संकल्प · एक नाम — श्री राम`, `Dedicated to Neem Karoli Baba Maharaj Ji` |
| **Safety & Licensing** | Zero AI-generated or imitated Maharaj Ji facial likeness; zero unlicensed third-party assets; existing `public/images/maharaj-ji.webp` preserved untouched |

Visual inspection (`read_file` at high resolution) confirmed balanced safe margins (`>= 72px` content inset), zero pill or tassel text overlap, sharp serif & Devanagari glyph rendering, and natural tactile Rudraksha shadow depth.

---

## 3. Metadata & Test Changes Made

1. **[`app/layout.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx)**
   - Updated `openGraph`:
     - `type: 'website'`
     - `locale: 'en_US'` (`alternateLocale: ['hi_IN', 'gu_IN']`)
     - `siteName: 'Maharaj Ji Ram Jyoti'`
     - `title: 'Maharaj Ji Ram Jyoti | Digital Ram Naam Jaap'`
     - `description: 'Experience Shri Ram Naam Jaap with a Digital Rudraksha Mala and Digital Jyoti.'`
     - `url: publicSiteUrl` (when non-null in Production)
     - Single `images` entry: `{ url: `${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`, width: 1200, height: 630, alt: 'Maharaj Ji Ram Jyoti — Digital Ram Naam Jaap, Rudraksha Mala, and Digital Jyoti' }` (removed conflicting secondary `512 × 512` and `453 × 640` portrait entries)
   - Updated `twitter`:
     - `card: 'summary_large_image'`
     - `title: 'Maharaj Ji Ram Jyoti | Digital Ram Naam Jaap'`
     - `description: 'Experience Shri Ram Naam Jaap with a Digital Rudraksha Mala and Digital Jyoti.'`
     - `images: [`${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`]`
   - Preserved `metadataBase`, `alternates: { canonical: '/' }`, Preview `noindex` (`previewDeployment`), `icons`, `manifest`, keywords, and JSON-LD `WebSite` schema intact.

2. **[`app/privacy/page.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/privacy/page.tsx)**
   - Aligned `openGraph` (`locale: 'en_US'`, single `1200 × 630` `${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`) and `twitter` (`card: 'summary_large_image'`, `${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`) so sharing `/privacy` displays the same branded landscape social card while keeping its page-specific `title`, `description`, `url`, and `/privacy` canonical URL.

3. **[`tests/phase-ten.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/phase-ten.test.mjs)**
   - Updated the Open Graph / Twitter metadata contract test to assert `card: 'summary_large_image'`, `locale: 'en_US'`, `title: 'Maharaj Ji Ram Jyoti | Digital Ram Naam Jaap'`, `${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`, `width: 1200`, and `height: 630`.

---

## 4. Verification Results

| Check | Outcome | Evidence |
| :--- | :--- | :--- |
| **`npm test`** (`node --test tests/*.test.mjs`) | **PASS** | `159` passed, `0` failed, `0` skipped |
| **`npm run typecheck`** (`tsc --noEmit`) | **PASS** | Exited with code `0` |
| **`npm run lint`** | **PASS** | `0` errors (`7` pre-existing `react-hooks/set-state-in-effect` warnings in untouched components) |
| **`npm run build`** (with `VERCEL_ENV=production` & `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app`) | **PASS** | Compiled in `10.2s`, TypeScript `6.6s`, `7/7` static routes built |
| **Compiled `.next/server/app/index.html` Meta Tags** | **PASS** | Verified exact `<meta property="og:image" content="https://maharaj-ji-ram-jyoti.vercel.app/images/maharaj-ji-ram-jyoti-og.jpg"/>`, `og:image:width=1200`, `og:image:height=630`, `og:type=website`, `og:locale=en_US`, `twitter:card=summary_large_image`, `canonical=https://maharaj-ji-ram-jyoti.vercel.app`, `robots=index, follow` |
| **Local `next start -p 3098` HTTP Serving Check** | **PASS** | `GET /images/maharaj-ji-ram-jyoti-og.jpg` -> HTTP `200`, `Content-Type: image/jpeg`, `Content-Length: 134656`, zero redirects/auth; `GET /` -> HTTP `200`; `GET /images/maharaj-ji.webp` -> HTTP `200` |
| **Git Safety Check** | **PASS** | Branch `main`, `HEAD` unchanged (`fcab2e3651f2bf26e0709cbfc5a5992df07bb01d`), zero commits/pushes/deploys; modified/new app files restricted strictly to `app/layout.tsx`, `app/privacy/page.tsx`, `tests/phase-ten.test.mjs`, and `public/images/maharaj-ji-ram-jyoti-og.jpg` |

---

## 5. Social Platform Compatibility & Post-Deploy Cache Refresh Instructions

### Compatibility Matrix
- **Facebook / Meta:** Uses `og:type="website"`, `og:title`, `og:description`, `og:url`, and `1200 × 630` `og:image` (`image/jpeg`, `131.5 KB`).
- **WhatsApp:** Uses `og:title`, `og:description`, and `og:image` (`< 300 KB` limit respected at `131.5 KB` for instant inline thumbnail loading on mobile networks).
- **X / Twitter:** Uses `twitter:card="summary_large_image"`, `twitter:title`, `twitter:description`, and `twitter:image`.
- **LinkedIn & Instagram Link Sharing:** Reads `1200 × 630` (`1.91:1`) `og:image` + `og:title` + `og:description` with generous edge safe margins (`>= 72px`) so rounded link-card crops preserve all text and the Diya + Mala centerpiece cleanly.

### How to Refresh Facebook / Meta Crawler Cache (After Future Approved Production Deployment)
Facebook and WhatsApp aggressively cache previously scraped Open Graph metadata (`maharaj-ji.webp`). After a future explicitly authorized deployment to `https://maharaj-ji-ram-jyoti.vercel.app`:

1. Confirm live `https://maharaj-ji-ram-jyoti.vercel.app/images/maharaj-ji-ram-jyoti-og.jpg` returns HTTP `200`.
2. Open **Meta Sharing Debugger**: https://developers.facebook.com/tools/debug/
3. Enter `https://maharaj-ji-ram-jyoti.vercel.app` and click **Debug**.
4. Click **Scrape Again** (click twice if Facebook still shows an older cached timestamp) until `og:image` displays `/images/maharaj-ji-ram-jyoti-og.jpg` (`1200 × 630`).
5. Also debug and **Scrape Again** `https://maharaj-ji-ram-jyoti.vercel.app/privacy` so shared legal links update too.
6. Test sharing the link in WhatsApp Web/mobile (or append `?v=2` once if testing an older cached chat thread) and optionally inspect via LinkedIn Post Inspector (`https://www.linkedin.com/post-inspector/`).

---

*Local optimization and verification complete. Ready for your review before any future authorized Git commit or Production deployment.*

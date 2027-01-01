# Phase 17A.56 — Complete Website UI/UX Audit & Production Parity Report

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration`  
**Deployed Preview Baseline Commit:** `bc9a4daae18697fc36593614854d0dfcd89bcc10`  
**Master Preview URL:** `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` (`dpl_8D7fndZNwr78BisE4rAs2Bm1bQEf`, `READY`)  
**Current Production URL (Untouched):** `https://maharaj-ji-ram-jyoti.vercel.app` (`dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA`, 15d old)  
**Allowed Status Labels Used:** `PASS` | `FAIL` | `BLOCKED` | `NOT TESTED` | `ACCEPTED RISK`

---

## 1. Complete Route Inventory (`PASS`)

All application routes were inspected in code and verified live on Master Preview + post-fix local build:

| Route | Kind | Live Status | Purpose & Verification |
|---|---|---|---|
| `/` | Static | `200 OK` | Full devotional SPA shell with all sections (`#home`..`#mantra-audio`) (`PASS`) |
| `/api/health` | Dynamic | `200 OK` | Returns non-sensitive readiness (`status: "ok"`, `schemaStatus: "ready"`, `Cache-Control: no-store`) (`PASS`) |
| `/offline` | Static | `200 OK` | Trilingual Hindi/English/Gujarati offline notice with Maharaj Ji portrait and `noindex, nofollow` (`PASS`) |
| `/robots.txt` | Dynamic/Metadata | `200 OK` | Returns `Disallow: /` on Vercel Preview (`PASS`); Production allows `/` while disallowing `/api/` and `/offline` (`PASS` in unit tests) |
| `/sitemap.xml` | Dynamic/Metadata | `200 OK` | Intentionally empty on Preview (`isPreview=true`) and Production until `NEXT_PUBLIC_SITE_URL` / verified prod URL resolves (`PASS` in unit tests; missing `NEXT_PUBLIC_SITE_URL` noted on old Production) |
| `/manifest.webmanifest` | Static | `200 OK` | Valid PWA manifest with `icon-192.png`, `icon-512.png`, `favicon.svg`, `theme_color: "#18372f"` (`PASS`) |
| `/_not-found` (`not-found.tsx`, `error.tsx`, `global-error.tsx`) | Static/Boundaries | Code verified | Trilingual recovery/404 boundaries omitting stack traces & SQL details (`PASS`) |

**Section Anchor Map on `/` (All 7 Navbar Targets Confirmed Present):**  
`#home`, `#global-ram-naam`, `#jaap`, `#history`, `#about`, `#maharaj`, `#darshan-gallery`, `#maharaj-inspiration`, `#hanuman-bhakti`, `#sankalp`, `#ram-naam-wall`, `#bhakti-library-basic`, `#maharaj-ji-library`, `#daily-seva`, `#my-bhakti`, `#cloud-sankalp`, `#community-wall`, `#privacy-controls`, `#pwa-install`, `#moderation`, `#bhakti-library-expanded`, `#daily-bhakti-calendar`, `#mantra-audio`.

---

## 2. Preview Feature Inventory (Areas A–N)

| Area | Status | Evidence Summary |
|---|---|---|
| **A. Homepage & Brand Identity** | `PASS` | `BrandLogo`, Maharaj Ji dedication, historical hero portrait (`/images/maharaj-ji.webp`), Sankalp CTA, live Global Jaap (`408`), header/footer parity. |
| **B. Ram Naam Jaap & 3D Mala** | `PASS` | Blender 5.3.1 sculpted right hand (`anatomical-hand-photorealistic.glb` / mobile variant), 108-bead 5-mukhi Rudraksha loop + Sumēru, Digital Jyoti, `Lightweight` / `3D Mala` toggle, guest localStorage + cloud sync architecture. |
| **C. Maharaj Ji / About Seva** | `PASS` | Authentic biography, non-commercial disclaimer (`Not an official website of any ashram or trust`), editorial care statement, historical photo provenance. |
| **D. Darshan Gallery** | `PASS` | 6 curated gallery frames with lightbox preview; `Escape` key closing fix implemented & verified locally (`FIX-56-02`). |
| **E. Hanuman Ji Bhakti** | `PASS` | 4 custom devotional illustrations (`hanuman-ji.webp`, `hanuman-ji-pranam.webp`, `hanuman-ji-gada.webp`, `hanuman-ji-bhakti.webp`) loading cleanly (`200 OK`). |
| **F. 40-Day Sankalp** | `PASS` (local UI) / `BLOCKED` (cloud write) | Local Sankalp works offline/guest cleanly; cloud Sankalp displays safe guest sign-in prompt (`auth` cloud write awaiting synthetic QA account from Phase 17A.55). |
| **G. Ram Naam Wall** | `PASS` (local & read-only) / `BLOCKED` (cloud submit write) | Local private wall works; approved public community wall RPC works (`200 OK`); pending moderation panel shows non-admin/signed-out states cleanly. |
| **H. Bhakti Library** | `PASS` | Basic (`3` mantras) + Expanded (`9` entries, category filters `All` / `Shri Ram` / `Hanuman` / `Peace prayers`, search `"Hanuman"` -> `3`, persistent `Saved` bookmarks, copy-to-clipboard). |
| **I. Mantra Listening & Jaap (Audio)** | `PASS` (post-fix local build) | Fixed Play/Stop/Restart race condition when TTS voices are unavailable (`FIX-56-01`), ensuring `Play` never locks disabled and fallback `role="status"` note renders cleanly. |
| **J. Account & Authentication** | `PASS` | Google OAuth only (`NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`), guest mode preservation, session persistence, logout, consented transfer dialog, non-disclosing modal copy. |
| **K. Daily Calendar & Spiritual Journal** | `PASS` (post-fix local build) | 14-day grid (`Mon`–`Sun`), streak/days counters, reflection persistence, JSON export; centered Vrindavan Samadhi Mandir badge image (`FIX-56-04`). |
| **L. PWA & Offline Experience** | `PASS` | Valid manifest (`192px`, `512px`, `svg`), `sw.js` `v5` shell precache excluding `/api/` and auth headers, `/offline` route tested `200 OK`, queued sync architecture tested offline/unit. |
| **M. SEO & Accessibility** | `PASS` (Preview) / `FAIL` (old Production) | Preview properly excludes indexing (`Disallow: /`); `app/layout.tsx` includes `WebSite` JSON-LD, trilingual keywords, Open Graph & Twitter; fixed `Escape` handling on Darshan Lightbox & Mala Complete dialog (`FIX-56-02`). Production env needs `NEXT_PUBLIC_SITE_URL` (`PROD-ENV-01`). |
| **N. Technical Quality** | `PASS` | `0` React/app console errors and `0` failed `<img>` loads on Preview; error boundaries omit raw stack/SQL traces. |

---

## 3. Production vs Preview Comparison

| Dimension | Current Production (`maharaj-ji-ram-jyoti.vercel.app`) | Master Preview (`...git-supabase-6eb79a...vercel.app`) |
|---|---|---|
| **Codebase Generation** | 15d old (`dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA`) | Latest `supabase-mumbai-integration` (`dpl_8D7fndZNwr78BisE4rAs2Bm1bQEf`, `bc9a4da`) |
| **Runtime Console Errors** | `FAIL` — `Uncaught Error: Minified React error #418` hydration mismatch | `PASS` — `0` React/app errors (only 1 report-only `vercel.live` toolbar log) |
| **Images (`<img>`)** | `0` `<img>` tags (no Baba Ji portraits, no Hanuman art, no Darshan gallery) | `19` visible `<img>` tags across `15/15` `/_next/image` `200 OK` requests (`0` broken) |
| **Jaap Counter Visual** | Legacy 2D SVG ring (`0` `<canvas>`) | Blender 5.3.1 3D Right Hand + 5-mukhi Rudraksha (`1` `<canvas>`) + `Lightweight` toggle |
| **Navbar** | 6 buttons (missing `Darshan` & `Hanuman Ji`) | 7 buttons (`Ram Naam Jaap`, `Maharaj Ji`, `Darshan`, `Hanuman Ji`, `Sankalp`, `Bhakti`, `Audio`) |
| **Backup & Security Tools** | Legacy plaintext JSON download only | AES-256-GCM + HMAC encrypted backup (`MRJBKUP1`) & restore + unambiguous parser |
| **Account Auth UI** | Exposes Email/Password login & signup without custom SMTP + clips off viewport when opened mid-page + ignores `Escape` | Clean centered Google OAuth modal (`Email Auth` disabled safely, `Escape` & focus trap work cleanly) |
| **PWA Icons & Offline** | SVG icon only in manifest | `192x192`, `512x512`, `apple-icon`, `favicon.png`, `favicon.svg` + `/offline` |
| **SEO (`canonical`, `og:url`, `og:image`, `/sitemap.xml`)** | Missing `canonical`, `og:url`, `og:image`; empty `/sitemap.xml`; `/robots.txt` allows `/` | Intentionally omitted on Preview + `Disallow: /` in `/robots.txt` (`NEXT_PUBLIC_SITE_URL` needed in Production env before launch) |

---

## 4. Missing or Incomplete Sections

- **Production is severely behind Preview (`P0` before Promotion):** Production lacks Maharaj Ji's authentic photography showcase, Darshan gallery, Hanuman Ji section, 3D Mala hand, encrypted backups, hydration fix (`#418`), and updated auth modal.
- **On Master Preview itself:** All major functional sections (`#home`..`#mantra-audio`, `/api/health`, `/offline`, `/manifest.webmanifest`) are present and populated. **Wait — note two small local gaps fixed in Section 10:** stale guest privacy sentence claiming `"this first version. It is not uploaded to a server"` and minor untranslated Diya/history/closing phrases. Also **Live Cloud Write QA** (Phases 3–8 of Phase 17A.55) could not run yet because no synthetic QA Google account exists (`total_users = 1`).

---

## 5. UI/UX Defects (Classified P0 / P1 / P2)

### P0 — Critical Launch Blockers (Before Production Promotion)
1. **`P0` (`PROD-ENV-01` — Production Config & Parity Gap):** Promoting `supabase-mumbai-integration` without configuring Vercel `Production` environment variables will disable Google OAuth (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` is unset in `Production`) and omit `canonical`/`og:url`/`og:image`/non-empty `sitemap.xml` unless `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` is verified alongside `NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_ENFORCE_CSP=true`, and Mumbai `tbxnnhmkwtohcxlwhzza` keys.
2. **`P0` (`QA-CLOUD-01` — Synthetic Cloud Write QA Blocked):** Live `record_jaap_batch`, cloud 108-Mala completion persistence, offline batch replay, and Guest-to-Account transfer remain `BLOCKED` until a separate synthetic QA Google account completes login on Preview (`total_users = 1`, `synthetic_qa_candidates = 0`).

### P1 — Important Defects (Verified & Fixed Locally in Phase 17A.56)
1. **`P1` (`FIX-56-01` — Mantra Audio Play/Stop/Restart Lockout):** Resolved race bug where cancelling `SpeechSynthesisUtterance` after `runId` mutations locked `Play` disabled at `3 / 3` when browser voices were unavailable (`components/phase-nine-audio.tsx`).
2. **`P1` (`FIX-56-02` — Modal `Escape` Dismissal):** Added `Escape` keyboard dismissal & close-button initial focus on Darshan gallery lightbox (`components/maharaj-darshan.tsx`) plus `Escape` & backdrop dismissal on `108 · MALA COMPLETED` modal (`components/ram-jyoti-app.tsx`).
3. **`P1` (`FIX-56-03` — Stale Privacy Claim & Untranslated Strings):** Updated inaccurate `"first version / not uploaded to a server"` footer/history privacy copy across `en`/`hi`/`gu` and localized hardcoded Diya, 7-day chart header, and closing section title (`components/ram-jyoti-app.tsx`).
4. **`P1` (`FIX-56-04` — Calendar Heading Art Crop):** Adjusted `.heading-art-img` `object-position` from `center top` to `center 38%` (`app/globals.css`) so Vrindavan Samadhi Mandir spire renders cleanly centered instead of cropping empty upper sky (`step_16_shot_1_fix_mobile_calendar_badge.png`).

### P2 — Minor / Accepted Items
1. **`P2-01` (`ACCEPTED RISK`):** `public/models/anatomical-hand-photorealistic-mobile.glb` is `3,978,524` bytes (`3.98 MB`); loads `200 OK`, queued for optional post-launch WebP/KTX2 compression.
2. **`P2-02` (`ACCEPTED RISK`):** `eslint .` reports `7` pre-existing `react-hooks/set-state-in-effect` warnings (`0` errors) across `phase-four`..`phase-nine`.
3. **`P2-03` (`ACCEPTED RISK`):** Vercel Preview toolbar emits a harmless report-only CSP console log for `https://vercel.live/` when `frame-src 'none'` is active.

---

## 6. Mobile and Desktop Findings (`PASS`)

- **Desktop `1440 × 900` (`Master Preview` & local fix server):** `0` overflowing elements (`body` width `1425px`), clean 7-link navbar, split Hero + Maharaj Ji portrait, `338×310` 3D Mala canvas, responsive grids across Darshan, Hanuman Ji, Sankalp, Library, Calendar, and Audio.
- **Desktop `1280 × 800` (`Master Preview`):** `0` overflowing elements (`body` width `1265px`), all `7` desktop nav items remain single-row without wrapping into mobile drawer.
- **Mobile `390 × 844` (`Master Preview` & local fix server):** `0` overflowing elements (`body` width `375px`), single-row header, hamburger drawer exposes all 3 languages and 7 sections, `297×246` 3D Mala canvas, readable 7-column calendar cells, centered Vrindavan Samadhi Mandir circular badge (`step_16_shot_1_fix_mobile_calendar_badge.png`), unobstructed bottom navigation bar.
- **Mobile `375 × 812` (`Master Preview`):** `0` overflowing elements (`body` width `360px`), balanced spacing without text truncation.

---

## 7. SEO & Accessibility Findings

- **SEO (`PASS` for Preview / Config required for Production):** Preview properly prevents indexing (`robots.txt` `Disallow: /`, empty `sitemap.xml`). Before promoting to Production, set `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` so Production renders `<link rel="canonical">`, `og:url`, `og:image`, and `/sitemap.xml` dynamically.
- **Accessibility (`PASS` post-fix):** Skip link (`#jaap`), explicit `lang="hi"` / `lang="gu"` blocks, ARIA `role="dialog"`/`aria-modal="true"`/`aria-live="polite"`, `prefers-reduced-motion` support, focus trap in Account & Transfer modals, and newly added `Escape` close support on Darshan Lightbox + Completion modal (`FIX-56-02`).

---

## 8. Image and Licensing Audit (`PASS`)

- **Verified Image Delivery:** All `19` `<img>` tags (`15` unique `/_next/image` URLs) on Master Preview loaded `200 OK` with zero broken frames. Zero AI-generated Baba Ji images exist anywhere in the codebase or assets.
- **3D & Historical Provenance:** Recorded in [docs/IMAGE_LICENSES.md](file:///f:/maharaj-ji-ram-jyoti/docs/IMAGE_LICENSES.md) and [assets/cc0/PROVENANCE.json](file:///f:/maharaj-ji-ram-jyoti/assets/cc0/PROVENANCE.json) (`CC0`, `PD-self`, `CC BY-SA 2.0/3.0/4.0`, `MIT`).

---

## 9. Security Observations (`PASS` / `BLOCKED` QA)

- **Supabase & RLS:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`) has `12` applied migrations, `10/10` RLS-enabled tables, and `15` InitPlan policies (`PHASE_17A_54` read-only check). Zero service-role keys exist in client bundles or Preview env vars.
- **Auth Guardrails:** Google OAuth works end-to-end with Preview (`PHASE_17A_54`); `Email Auth` and `Anonymous Auth` remain disabled (`0` `/auth/v1/signup` calls).
- **CSP:** `NEXT_PUBLIC_ENFORCE_CSP=true` configured in Preview (`Report-Only`/CSP headers validated in unit tests).

---

## 10. Fixes Implemented Locally

1. **`components/phase-nine-audio.tsx` (`FIX-56-01`):** Added monotonic `runIdRef` + `playbackError` handling so `Play`/`Stop`/`Restart` never race or stay disabled in zero-TTS environments.
2. **`components/maharaj-darshan.tsx` (`FIX-56-02`):** Added `Escape` key handler and `lightboxCloseRef` focus management for the Darshan modal.
3. **`components/ram-jyoti-app.tsx` (`FIX-56-02`, `FIX-56-03`):** Added `Escape` & backdrop dismissal for `showComplete`; updated `t.privacy` across `en`/`hi`/`gu`; localized Diya card copy, 7-day history header, and closing section heading.
4. **`app/globals.css` (`FIX-56-04`):** Centered `.heading-art-img` (`object-position: center 38%`) and normalized `.phase-nine-field select` line-height.
5. **`tests/phase-17a-56-ui-audit.test.mjs`:** Added 3 regression contract tests covering all local fixes.

*Local verification on `http://localhost:3105` (post-build): `0` HTTP errors (`48` requests), `0` console errors, Darshan `Escape` close `PASS`, Mantra Audio `Play`/`Stop`/`Restart` recovery `PASS`, localized Hindi/English UI `PASS`, Mobile `390×844` Samadhi Mandir badge centering `PASS` (`0px` overflow).*

---

## 11. Remaining Issues

| ID | Severity | Status | Summary |
|---|---|---|---|
| `PROD-ENV-01` | `P0` | `BLOCKED` | Production Vercel env missing `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_ENFORCE_CSP=true`, `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app`, and Mumbai Supabase verification. |
| `QA-CLOUD-01` | `P0` | `BLOCKED` | Live cloud write QA (`record_jaap_batch`, cloud Mala completion, offline replay, guest transfer) awaits synthetic QA Google login (Phase 17A.55). |
| `PREV-SYNC-01` | `P1` | `NOT TESTED` (on Preview URL) | Today's 4 local Phase 17A.56 UI fixes (`FIX-56-01`..`04`) are verified locally (`http://localhost:3105`) and await separate commit/push/Preview verification. |
| `MOBILE-GLB-01` | `P2` | `ACCEPTED RISK` | Mobile GLB `3.98 MB` (`WebP`/`KTX2` compression deferred). |

---

## 12. Automated Test Results (`PASS`)

Executed on final edited workspace (`EXIT_CODES test=0 typecheck=0 lint=0 build=0`):

- **`npm test`:** `141` tests run -> `141` pass, `0` fail, `0` skipped, `0` todo (`3504.54ms`).
- **`npm run typecheck` (`tsc --noEmit`):** Exit `0` (`0` errors).
- **`npm run lint` (`eslint .`):** Exit `0` (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings).
- **`npm run build` (`next build`):** Exit `0` (`6/6` routes built cleanly).

---

## 13. Final Release Decision & Production Promotion Readiness

- **Is Preview a complete website?** **YES (Feature-complete on Master Preview + polished locally in Phase 17A.56).** All devotional sections (`Hero`, `Global Ram Naam`, `3D Japa Mala`, `Maharaj Ji`, `Darshan Gallery`, `Hanuman Ji`, `40-Day Sankalp`, `Ram Naam Wall`, `Bhakti Library`, `Mantra Audio`, `Daily Calendar`, `Encrypted Backup`, `PWA` & `Offline`) are live, cohesive, and free of placeholder/broken media.
- **Are all major features accessible?** **YES**, across both desktop (`1280×800`, `1440×900`) and mobile (`375×812`, `390×844`) with zero horizontal overflow and keyboard/screen-reader support.
- **Are all pages working?** **YES** (`/`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest` all return `200 OK`).
- **Are there any `P0` blockers?** **YES (`2` operational `P0` blockers before Production):**
  1. `PROD-ENV-01` — Production Vercel environment variables (especially `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SOFT_LAUNCH=false`, Mumbai Supabase config) must be aligned before promoting `main`.
  2. `QA-CLOUD-01` — End-to-end cloud Jaap writes, offline batch replay, and Guest-to-Account transfer still require live synthetic QA verification (Phase 17A.55).
- **What remains before Production?**
  1. Separately authorize committing/pushing `FIX-56-01`..`04` + verifying the updated Preview deployment.
  2. Complete Phase 17A.55 Cloud Sync & Guest-Transfer QA using a separate synthetic QA Google account.
  3. Configure & verify Vercel `Production` environment variables (canonical `NEXT_PUBLIC_SITE_URL`, Mumbai keys, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_ENFORCE_CSP=true`).
  4. Merge `supabase-mumbai-integration` -> `main` and verify live Production (`https://maharaj-ji-ram-jyoti.vercel.app`) smoke test + `/sitemap.xml` / canonical tags.
- **Is Production promotion recommended right now?** **`NO` (`NO-GO` for immediate Production promotion).** Recommend **`GO` for committing Phase 17A.56 local fixes to `supabase-mumbai-integration` Preview first**, then completing synthetic Cloud Write QA and Production env configuration prior to promoting to `main`.

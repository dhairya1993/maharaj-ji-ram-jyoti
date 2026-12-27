# PHASE 17A.60 — PRODUCTION CONFIGURATION ALIGNMENT PLAN

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti` (`supabase-mumbai-integration`)  
**Production URL:** `https://maharaj-ji-ram-jyoti.vercel.app`  
**Master Preview URL:** `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`  
**Supabase Mumbai Project:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`)  
**Audit Mode:** Strict **READ-ONLY** (zero file/code/env edits, zero Vercel/Supabase/Git/Production changes, zero secrets disclosed)  
**Allowed Verdict Labels Used:** `PASS` | `FAIL` | `BLOCKED` | `NOT TESTED` | `ACCEPTED RISK`

---

## 1. Executive Summary

- **Overall Readiness Verdict:** **`NO-GO` for immediate Production switch** (`FAIL` on 4 `P0` alignment prerequisites; **READ-ONLY audit complete**).
- **Master Preview vs Current Production:** Master Preview (`dpl_5eT1cW4hBJVz5xZW8KQyV6a8xFFw`, commit `f4d76208e6f55105dd877d329f485954250f0992`) is validated for Hybrid Option B (Google OAuth + Local Guest Jaap, Email Auth disabled, 3D Blender Rudraksha Mala/Hand, Cloud Sync, SEO, and CSP headers). Live Production (`dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA`, commit `15fafa0fbe040c65272024069e30b90960ccf16b`) runs an older pre-Phase-17A codebase lacking the new features, canonical SEO tags, sitemap URLs, JSON-LD, and CSP response headers.
- **Database Parity:** Both Production and Preview already connect to the same healthy **Mumbai (`tbxnnhmkwtohcxlwhzza`)** Supabase instance with all `12/12` migrations applied and `10/10` public tables protected by RLS (`PASS`).
- **Four `P0` Blockers Preventing Safe Production Switch Today:**
  1. **Stale Production Branch / Code (`main`):** Production runs `15fafa0...` while Master Preview runs `f4d7620...` (`233` files changed vs `origin/main` `729f094`).
  2. **Missing Vercel Production `NEXT_PUBLIC_*` Variables:** `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, `NEXT_PUBLIC_SOFT_LAUNCH`, and `NEXT_PUBLIC_ENFORCE_CSP` are absent on Vercel `production`. Because `NEXT_PUBLIC_*` values are compiled into Next.js client bundles at build time, env vars must be saved **before** building/promoting Production.
  3. **Supabase Auth URL Configuration Excludes Canonical Production Domain:** `Site URL` is set to `https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/` and none of the `5` allowlisted `Redirect URLs` matches `https://maharaj-ji-ram-jyoti.vercel.app` or `https://maharaj-ji-ram-jyoti.vercel.app/**`. With `flowType: 'pkce'`, rejecting `redirectTo` forces cross-origin fallback to `Site URL` and breaks PKCE `code_verifier` exchange.
  4. **Google Cloud OAuth Consent Screen Still in `Testing` Status:** Project `maharaj-ji-ram-jyoti` (`677849525292`) remains in `Testing` mode (test-user allowlist only), blocking public devotees from signing in with Google.

---

## 2. Current Production vs Master Preview Baseline Comparison

| Dimension | Current Production (`main`) | Master Preview (`supabase-mumbai-integration`) | Status |
|---|---|---|---|
| **Vercel Deployment ID** | `dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA` (`READY`) | `dpl_5eT1cW4hBJVz5xZW8KQyV6a8xFFw` (`READY`) | `FAIL` |
| **Git Branch & Commit SHA** | `main` @ `15fafa0fbe040c65272024069e30b90960ccf16b` (`origin/main` is `729f094034d493fb68740dbf99ab4c84c60caf34`) | `supabase-mumbai-integration` @ `f4d76208e6f55105dd877d329f485954250f0992` | `FAIL` |
| **Live Aliases** | `maharaj-ji-ram-jyoti.vercel.app`, `maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app`, `maharaj-ji-ram-jyoti-git-main-dhairyaparekhofficial.vercel.app` | `maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` | `PASS` |
| **Vercel Deployment Protection** | `ssoProtection.deploymentType = all_except_custom_domains` (`maharaj-ji-ram-jyoti.vercel.app` public HTTP `200`; `passwordProtection = null`) | Protected by Vercel SSO (`HTTP 302 -> vercel.com/sso-api`, `X-Robots-Tag: noindex`) | `PASS` |
| **Live `/api/health`** | `HTTP 200` (`configured: true, reachable: true, authAvailable: true, schemaReady: true, schemaStatus: "ready"`) | Verified in authenticated browser QA (Phase 17A.58); `curl` blocked by SSO (`NOT TESTED` anonymously) | `PASS` |
| **Live CSP Header (`/`)** | **Absent** (no `Content-Security-Policy` or `Report-Only` header returned) | Configured via `next.config.ts` + `lib/csp.js` (`Report-Only` when `NEXT_PUBLIC_ENFORCE_CSP=false`) | `FAIL` |
| **Live SEO / Canonical / Sitemap (`/`)** | `canonical=''`, `og:url=''`, `og:image=''`, `hasJsonLd=False`, `/sitemap.xml` empty `<urlset>` | Intentionally suppressed (`noindex`) because `VERCEL_ENV=preview` | `FAIL` (Prod) / `PASS` (Preview) |
| **Vercel Project Runtime** | Next.js (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`), Node `26.x`, Production Branch `main` | Same Vercel project | `PASS` |

---

## 3. Environment Variables Alignment Table (Vercel Project `prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`)

*Secret values, API keys, passwords, and connection URIs are **redacted**; only presence, format class, target scope, Mumbai project-ref match, SHA-256 8-char prefix (`sha8`), or safe non-secret flags are shown.*

| Variable Name | Current Production (`production`) | Master Preview (`preview`) | Required Production Value | Risk if Missing / Wrong | Status |
|---|---|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | **MISSING** | Absent (intentionally suppressed by `VERCEL_ENV=preview`) | `https://maharaj-ji-ram-jyoti.vercel.app` | Missing explicit canonical origin; relies solely on `VERCEL_PROJECT_PRODUCTION_URL` fallback (if team alias ever becomes primary or env absent, SEO/canonical breaks). | `FAIL` |
| `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` | **MISSING** | `'true'` (`encrypted`) | `'true'` | Google Sign-In button stays disabled/hidden in Production (`lib/supabase-browser.ts` requires exact `'true'`). | `FAIL` |
| `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` | **MISSING** | `'false'` (`encrypted`) | `'false'` | Code safely defaults to `false`, but explicit `'false'` guarantees parity with Master Preview and prevents UI drift without Custom SMTP. | `FAIL` (parity) / `PASS` (runtime default) |
| `NEXT_PUBLIC_SOFT_LAUNCH` | **MISSING** | `'false'` (`encrypted`) | `'false'` | Code defaults to `false`, but explicit `'false'` guarantees Cloud Sync remains enabled and matches Preview. | `FAIL` (parity) / `PASS` (runtime default) |
| `NEXT_PUBLIC_ENFORCE_CSP` | **MISSING** | `'false'` (`encrypted`) | `'false'` (initial launch `Report-Only`; flip to `'true'` only after zero Prod violations) | Unset behaves as `false` (`Report-Only` once new `next.config.ts` ships). Setting `'true'` prematurely without Prod verification risks blocking unexpected third-party/browser quirks. | `FAIL` (parity) |
| `NEXT_PUBLIC_SUPABASE_URL` | Present — `REF=MUMBAI(tbxnnhmkwtohcxlwhzza)` | Present — `REF=MUMBAI(tbxnnhmkwtohcxlwhzza)` | `https://tbxnnhmkwtohcxlwhzza.supabase.co` | Already points to Mumbai `tbxnnhmkwtohcxlwhzza`. | `PASS` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Present — `sb_publishable` (`len=46, sha8=0ABCFC72`) | Present — `sb_publishable` (`len=46, sha8=0ABCFC72`) | Same Mumbai publishable key (`sha8=0ABCFC72`) | Exact byte-for-byte match between Preview and Production. | `PASS` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Present — `JWT_eyJ` (`len=208, sha8=05BA0A60`) | **Absent** | Optional legacy alias (`PUBLISHABLE_KEY` alone works; note `NEXT_PUBLIC_SUPABASE_ANON_KEY` takes `??` precedence in `lib/supabase-browser.ts` & `lib/supabase-health.js`, currently returning HTTP `200 ready` on `/api/health`). | Keep only if confirmed Mumbai anon JWT (verified healthy via `/api/health`); do not leave mismatched legacy key. | `PASS` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | **Absent** | **Absent** | Omit until Turnstile is intentionally enabled | Optional per `.env.example`; not needed when Email Auth & Anonymous Auth remain disabled (`ACCEPTED RISK`). | `PASS` |
| `NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH` | **Absent** | **Absent** | Omit (or `'false'`) | Must remain `false`/absent for Hybrid Option B (`external.anonymous_users = false` in Mumbai Auth). | `PASS` |
| Integration / Server Vars (`POSTGRES_*`, `SUPABASE_*` — 15 vars) | Present (`SUPABASE_PROJECT_REF=MUMBAI`, `SUPABASE_URL=MUMBAI`, `POSTGRES_HOST=MUMBAI`, `SUPABASE_PUBLISHABLE_KEY sha8=0ABCFC72`, `SUPABASE_ANON_KEY sha8=05BA0A60`; `type=sensitive` server secrets intentionally hidden on API read) | **Absent** | Preserve integration vars unchanged; zero `SUPABASE_SERVICE_ROLE_KEY` references exist in app runtime (`app/`, `components/`, `lib/`). | No runtime dependency in client/API routes; never expose service-role keys in `NEXT_PUBLIC_*`. | `PASS` |

---

## 4. Security & CSP Compatibility Audit (`lib/csp.js` & `next.config.ts`)

| Capability / Asset | Observed Implementation | CSP Directive Coverage (`lib/csp.js`) | Report-Only vs Enforced Compatibility | Status |
|---|---|---|---|---|
| **3D Hand & Rudraksha GLB/Textures** | `GLTFLoader` (`node_modules/three/examples/jsm/loaders/GLTFLoader.js#L3444-L3445`) fetches `/models/*.glb` + `/textures/**/*.png` from `'self'` and creates `URL.createObjectURL(new Blob(...))` for embedded GLB textures. | `default-src 'self'`, `connect-src 'self' ...`, `img-src 'self' data: blob:` | Compatible with both Report-Only (`NEXT_PUBLIC_ENFORCE_CSP=false`) and Enforced (`true`). | `PASS` |
| **Static Images & Branding** | All images under `public/images/*` and `/favicon.png`, `/icon-192.png`, `/icon-512.png`, `/apple-icon.png`, `/favicon.svg` are local `'self'`. | `img-src 'self' data: blob:` | Compatible with both Report-Only and Enforced. | `PASS` |
| **Typography / Fonts** | Inspected `app/globals.css` (`0` external `@import`/`@font-face`/`http` font URLs); uses system/local font stack. | `font-src 'self'` | Compatible with both Report-Only and Enforced. | `PASS` |
| **Audio & Mantra Speech** | `ram-jyoti-app.tsx#L1091` uses Web Audio API (`AudioContext` chime); `phase-nine-audio.tsx` uses browser `window.speechSynthesis`. Zero external `.mp3`/`.wav` URLs. | `media-src 'self'`, `default-src 'self'` | Compatible with both Report-Only and Enforced. | `PASS` |
| **Service Worker & PWA** | `ServiceWorkerRegister` (`NODE_ENV === 'production'`) registers `/sw.js`; `public/sw.js` precaches `'self'` routes; `manifest.webmanifest` on `'self'`. | `worker-src 'self'`, `manifest-src 'self'`, `connect-src 'self'` | Compatible with both Report-Only and Enforced. | `PASS` |
| **JSON-LD & Next.js Hydration** | `app/layout.tsx` emits inline `<script type="application/ld+json">` and Next.js runtime inline scripts/styles. | `script-src 'self' 'unsafe-inline'`, `style-src 'self' 'unsafe-inline'` | Compatible (`'unsafe-inline'` is explicitly included until nonce middleware is added). | `PASS` |
| **Google OAuth Flow** | `beginGoogleSignIn()` triggers top-level `window.location` OAuth navigation (`accounts.google.com` -> Supabase `/auth/v1/callback` -> `redirectTo`), not `fetch` or iframe. | `frame-ancestors 'none'`, `frame-src 'none'`, `connect-src 'self' https://tbxnnhmkwtohcxlwhzza.supabase.co` | Compatible; Supabase REST/Auth API fetches hit `https://tbxnnhmkwtohcxlwhzza.supabase.co`. | `PASS` |
| **Client JSON/PNG Exports** | `phase-five-tools.tsx` and `phase-eight-journal.tsx` build client `Blob` downloads via `URL.createObjectURL(blob)` attached to `<a download>`. | `<a download>` anchor navigation with `blob:` URL | Wait: verify `<a download>` / `img` `blob:` download in live browser if `NEXT_PUBLIC_ENFORCE_CSP=true` (`navigation` vs `img-src blob:` varies on older browsers). | `PASS` (Report-Only) / `NOT TESTED` (Enforced in Prod browser) |
| **Vercel Toolbar Console Notice (Preview Only)** | Preview QA observed `Framing 'https://vercel.live/' violates ... report-only CSP: "frame-src 'none'"`. | `frame-src 'none'` | Expected on Preview toolbar; Vercel Toolbar is disabled for Production visitors, so Production stays clean. | `ACCEPTED RISK` (Preview-only) |
| **Current Live Production CSP State** | Live `https://maharaj-ji-ram-jyoti.vercel.app/` currently emits **NO** `Content-Security-Policy` or `Content-Security-Policy-Report-Only` header because `dpl_et1ttj...` predates `next.config.ts`. Other headers (`Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`) are already active. | Pending Production deploy of updated `next.config.ts` | Deploy initially with `NEXT_PUBLIC_ENFORCE_CSP=false` (`Content-Security-Policy-Report-Only`), inspect live DevTools/Console on `maharaj-ji-ram-jyoti.vercel.app`, then optionally enforce (`true`) in a follow-up check. | `FAIL` (not yet live on Prod) |

---

## 5. Authentication & OAuth Production Readiness (`tbxnnhmkwtohcxlwhzza` + Google Cloud)

| Check | Current Observed State | Target Production State | Gap / Impact | Status |
|---|---|---|---|---|
| **Live Supabase `/auth/v1/settings`** | `external.google = true`, `external.email = true`, `external.anonymous_users = false`, `mailer_autoconfirm = false`, `disable_signup = false` (queried live 2026-12-27). | Preserve exact settings. | Aligned with Hybrid Option B (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH` unset/`false`). | `PASS` |
| **Supabase Auth `Site URL`** | **`https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/`** (verified in `PHASE_17A_41E`). | **`https://maharaj-ji-ram-jyoti.vercel.app`** | Points to team-scoped alias instead of canonical Production URL. Fallback redirects bounce off canonical domain. | `FAIL` |
| **Supabase Auth `Redirect URLs`** | `5` entries: `...-dhairyaparekhofficial.vercel.app/` & `/**`, `maharaj-*-ji-ram-jyoti-dhairyaparekhofficial.vercel.app` & `/**`, and Preview alias `maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**`. | Retain Preview alias + add **`https://maharaj-ji-ram-jyoti.vercel.app/`** and **`https://maharaj-ji-ram-jyoti.vercel.app/**`**. | **CRITICAL (`P0`):** Neither `Site URL` nor any of the `5` allowlisted Redirect URLs matches `https://maharaj-ji-ram-jyoti.vercel.app`. With `flowType: 'pkce'`, rejecting `redirectTo` sends users to the wrong origin where `localStorage` lacks the PKCE `code_verifier`, breaking login! | `FAIL` |
| **Google Cloud OAuth Callback URI** | `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback` (`Maharaj Ji Ram Jyoti — Supabase Auth`, Project `maharaj-ji-ram-jyoti` / `677849525292`). | Same (`https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`). | Supabase handles Google's callback before forwarding to `redirectTo`; no Google OAuth redirect URI change needed for canonical domain. | `PASS` |
| **Google Cloud OAuth Consent Screen** | User Type: `External`, **Publishing Status: `Testing`** (verified in `PHASE_17A_41B`; only explicitly added test emails can authenticate). Scopes: `openid`, `userinfo.email`, `userinfo.profile` (`0` sensitive/restricted scopes). | **Publish App (`In production`)** in Google Cloud Console → Auth Platform → Audience. | **CRITICAL (`P0`):** Public devotees will fail Google login with `Access blocked / Error 403: access_denied` while status remains `Testing`. | `FAIL` |
| **Email Auth Policy** | Frontend flag `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false` hides Email login/signup/forgot UI on Preview (`PASS`); live Supabase still has `external.email = true`, `mailer_autoconfirm = false`, built-in SMTP (team-only), no Turnstile. | Production Vercel `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`. | Email UI safely hidden for Hybrid Option B. Direct API calls to `/auth/v1/signup` still hit built-in SMTP team-only guard until Custom SMTP + verified domain + Turnstile are configured later. | `ACCEPTED RISK` (for Hybrid Option B) |
| **Anonymous Auth Policy** | Live `external.anonymous_users = false`; frontend `NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH` absent (`false`). | Keep `false` on both Supabase & Vercel Production. | Guest Jaap stays safely in browser `localStorage` with explicit user-initiated transfer after Google sign-in. | `PASS` |

---

## 6. SEO, Metadata & Indexing Alignment

| SEO Element | Current Live Production (`15fafa0`) | Codebase Target (`app/layout.tsx`, `app/robots.ts`, `app/sitemap.ts`, `lib/seo.js`) | Required Config | Status |
|---|---|---|---|---|
| **Canonical Origin Env** | `NEXT_PUBLIC_SITE_URL` unset; stale deployment lacks `resolveConfiguredSiteUrl()` fallback. | `resolveConfiguredSiteUrl()` checks `NEXT_PUBLIC_SITE_URL` first, then `VERCEL_PROJECT_PRODUCTION_URL` in `production`, and suppresses both on `VERCEL_ENV=preview`. | Set `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` in Vercel `production` only (keep absent on `preview`). | `FAIL` |
| **`metadataBase` & `<link rel="canonical">`** | Observed live Prod HTML: `canonical=''` (omitted). | With `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app`, emits `metadataBase` and `<link rel="canonical" href="https://maharaj-ji-ram-jyoti.vercel.app">`. | Configured via `NEXT_PUBLIC_SITE_URL` + Prod deploy. | `FAIL` |
| **`robots.txt` & Meta Robots** | Live `/robots.txt`: `Allow: /` only, **no `Disallow: /api/`** and **no `Sitemap:` directive**. | `buildRobotsConfig` emits `allow: '/'`, `disallow: ['/api/', '/offline']`, and `sitemap: https://maharaj-ji-ram-jyoti.vercel.app/sitemap.xml` in Production; `disallow: '/'` + `noindex, follow: false` in Preview. | Resolved upon Prod deploy with `NEXT_PUBLIC_SITE_URL`. | `FAIL` |
| **`sitemap.xml`** | Live `/sitemap.xml`: empty `<urlset>`. | `buildSitemapEntries` emits canonical root URL (`changeFrequency: 'weekly', priority: 1`). | Resolved upon Prod deploy with `NEXT_PUBLIC_SITE_URL`. | `FAIL` |
| **Open Graph, Twitter & JSON-LD** | Observed live Prod HTML: `og:url=''`, `og:image=''`, `hasJsonLd=False`. | Emits `og:url`, `og:image` (`/images/maharaj-ji.webp`, `/icon-512.png`), `twitter.images`, and `WebSite` JSON-LD (`hi`, `en`, `gu`, Neem Karoli Baba / Hanuman Ji). | Resolved upon Prod deploy with `NEXT_PUBLIC_SITE_URL`. | `FAIL` |
| **Preview Indexing Isolation** | Preview SSO (`HTTP 302`, `X-Robots-Tag: noindex`) + `isPreviewDeployment()` (`noindex`, `Disallow: /`). | Keep `VERCEL_ENV=preview` non-indexed; do not set `NEXT_PUBLIC_SITE_URL` on Preview. | Preserve existing Preview configuration. | `PASS` |

---

## 7. Supabase Database, Migrations & RLS Parity Check (`tbxnnhmkwtohcxlwhzza`)

| Check | Observed Live State (`supabase_mcp.execute_sql` / `get_advisors`) | Parity Assessment | Status |
|---|---|---|---|
| **Database Target Sharing** | Production and Master Preview both target `tbxnnhmkwtohcxlwhzza` (`ap-south-1`). | Zero separate staging-to-prod DB migration gap (`12/12` local migrations match `supabase_migrations.schema_migrations` through `20261223173753` `optimize_rls_initplan`). | `PASS` |
| **RLS Coverage** | `public_tables_total = 10`, `public_tables_without_rls = 0`. | All `10` public tables enforce RLS (verified across Phases 17A.16B–17A.58). | `PASS` |
| **Security Advisors** | `anon_security_definer_function_executable` (2 intentional public RPCs: `get_global_jaap_totals`, `get_approved_ram_wall`, no PII); `authenticated_security_definer_function_executable` (14 RPCs verified with `auth.uid()` / `search_path` / admin `app_metadata.role`); `auth_leaked_password_protection` (Supabase Free tier limitation). | Verified safe for Hybrid Option B on ₹0 plan. | `ACCEPTED RISK` |
| **Performance Advisors** | `unindexed_foreign_keys` (`INFO`): `public.sankalp_progress` FK `sankalp_progress_user_id_fkey`. | Low-impact `INFO` note (`sankalp_progress` has `user_id` inside primary/unique lookup or small cardinality; documented in Phase 17A.24). | `ACCEPTED RISK` |
| **Auth Users & Synthetic QA Data** | `total_auth_users = 2`: Primary Owner (`ee39763e-••••-ad96`, untouched checksum) + Synthetic QA account (`d7ec8d57-••••-5d77`, holding `117` synthetic Jaap, `1` Mala, `1` Diya, `110` batches, `1` guest import). | **Action Check Needed:** Because `get_global_jaap_totals()` sums all `jaap_stats` rows, `d7ec8d57`'s `117` synthetic Jaap are currently reflected in global community stats unless explicitly cleaned up with owner authorization. | `FAIL` (data hygiene before public launch, unless accepted) |

---

## 8. Prioritized Findings Summary

### `P0` — Critical Launch Blockers (Must Complete Before Production Switch)

| ID | Category | Status | Finding & Impact | Exact Remediation Required |
|---|---|---|---|---|
| **P0-01** | Git / Deployment | `FAIL` | Production (`dpl_et1ttj...` @ `15fafa0`) is far behind Master Preview (`dpl_5eT1cW...` @ `f4d7620`). `origin/main` is at `729f094` (`233` files behind). Users on `https://maharaj-ji-ram-jyoti.vercel.app` still see the legacy app without 3D Mala/Hand, Google OAuth, SEO, or CSP. | After completing config steps below and committing approved `docs/` (or updating `main` via fast-forward/merge from `supabase-mumbai-integration`), trigger a clean Production deployment from `main`. |
| **P0-02** | Vercel Env | `FAIL` | Production lacks `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, `NEXT_PUBLIC_SOFT_LAUNCH`, and `NEXT_PUBLIC_ENFORCE_CSP`. Google OAuth and canonical URL remain disabled/unpinned until saved **before** build. | Add the `5` variables cleanly to Vercel `production` environment **before** triggering the Production build/deploy. |
| **P0-03** | Supabase Auth URL | `FAIL` | `Site URL` is `https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/` and `https://maharaj-ji-ram-jyoti.vercel.app/**` is missing from `Redirect URLs`. PKCE OAuth from the canonical Production domain will redirect to the wrong origin and fail `code_verifier` validation. | In Mumbai Dashboard (`tbxnnhmkwtohcxlwhzza`) → **Authentication → URL Configuration**: set `Site URL` to `https://maharaj-ji-ram-jyoti.vercel.app` and add `https://maharaj-ji-ram-jyoti.vercel.app/` + `https://maharaj-ji-ram-jyoti.vercel.app/**` to `Redirect URLs` (keeping existing Preview/team aliases until verified). |
| **P0-04** | Google Cloud OAuth | `FAIL` | OAuth consent screen (`maharaj-ji-ram-jyoti` / `677849525292`) is still `Testing`. Only test users can sign in; public devotees will be blocked. | In Google Cloud Console → **Auth Platform → Audience**, click **Publish App** (`In production`) for non-sensitive identity scopes (`openid`, `email`, `profile`). Confirm ₹0 / no billing change. |

### `P1` — High-Priority Operational & Hygiene Items

| ID | Category | Status | Finding & Impact | Exact Remediation Required |
|---|---|---|---|---|
| **P1-01** | Data Hygiene | `FAIL` | Synthetic QA account (`d7ec8d57-...-5d77`) still holds `117` synthetic Jaap / `1` Mala in Mumbai `tbxnnhmkwtohcxlwhzza`, contributing `+117` to `get_global_jaap_totals()`. | Decide whether to purge synthetic QA records/account under a dedicated authorized cleanup step before or right after Production launch. |
| **P1-02** | CSP Strategy | `FAIL` | Live Production currently sends **zero** CSP header. Next.js code emits `Content-Security-Policy-Report-Only` when `NEXT_PUBLIC_ENFORCE_CSP=false`. | Set `NEXT_PUBLIC_ENFORCE_CSP=false` for initial launch, monitor DevTools Console for zero CSP violations on canonical Production (including GLB, audio, SW, JSON/PNG export), then optionally evaluate `'true'` later. |
| **P1-03** | Git Working Tree | `PASS` (clean code) | Working tree currently has `0` modified tracked files and `23` untracked files (`assets/blender/maharaj-japa-hand-source.blend1` backup + `22` `docs/PHASE_17A_*` reports). | Exclude `.blend1` from commits (add or ignore; never discard unexpectedly); commit/organize docs cleanly if syncing `main`. |
| **P1-04** | Offline Browser E2E | `NOT TESTED` | Live browser offline toggle (`setOffline`) was unsupported in the sandboxed browser tool during Phase 17A.58 (`tests/dual-mode-cloud-jaap.test.mjs` + delta batch RPC passed). | Manually verify Chrome DevTools Network → **Offline** toggle + reconnect sync after Production deployment. |

### `P2` — Low-Severity Enhancements & Accepted Risks

| ID | Category | Status | Finding & Impact | Note |
|---|---|---|---|---|
| **P2-01** | 3D First-Frame Flash | `PASS` (non-blocking) | Brief blank frame in `.mala-stage` on reload while `8.35 MB` desktop GLB decodes (Phase 17A.58). | Optional UX enhancement (loading placeholder) in a future polish release. |
| **P2-02** | Footer Button Gap | `PASS` (non-blocking) | `"Reset current mala"` and `"Import ... saved guest Jaap"` sit flush horizontally on desktop when both appear. | Optional CSS spacing polish later. |
| **P2-03** | HIBP / DB Advisors | `ACCEPTED RISK` | `auth_leaked_password_protection` (requires paid Supabase Pro tier), `sankalp_progress_user_id_fkey` (`INFO`), and 2 public `SECURITY DEFINER` RPCs (no PII) remain on Free tier. | Accepted on ₹0 plan. |
| **P2-04** | Email Auth Future Path | `ACCEPTED RISK` | `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false` avoids Supabase built-in SMTP team-only failure (`email_address_not_authorized`). | Revisit only if a verified custom domain + ₹0 transactional SMTP (e.g., Brevo/Resend) + Turnstile are added later. |

---

## 9. Exact Proposed Configuration Changes (NOT Executed in Phase 17A.60)

### 9.1 Vercel Production Environment Variables (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`, Target = `production` ONLY)

| Action | Key | Value | Target Scope |
|---|---|---|---|
| **ADD** | `NEXT_PUBLIC_SITE_URL` | `https://maharaj-ji-ram-jyoti.vercel.app` | `production` |
| **ADD** | `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` | `true` | `production` |
| **ADD** | `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` | `false` | `production` |
| **ADD** | `NEXT_PUBLIC_SOFT_LAUNCH` | `false` | `production` |
| **ADD** | `NEXT_PUBLIC_ENFORCE_CSP` | `false` | `production` |
| **KEEP** | `NEXT_PUBLIC_SUPABASE_URL` | *(existing Mumbai URL `tbxnnhmkwtohcxlwhzza`)* | `production` |
| **KEEP** | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | *(existing Mumbai key `sha8=0ABCFC72`)* | `production` |
| **KEEP** | Existing `NEXT_PUBLIC_SUPABASE_ANON_KEY` & 15 Postgres/Supabase integration vars | *(unchanged)* | `production` |

### 9.2 Supabase Auth URL Configuration (`tbxnnhmkwtohcxlwhzza`)

1. **Authentication → URL Configuration → Site URL:** Change from `https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/` to **`https://maharaj-ji-ram-jyoti.vercel.app`**.
2. **Authentication → URL Configuration → Redirect URLs:** Add:
   - `https://maharaj-ji-ram-jyoti.vercel.app/`
   - `https://maharaj-ji-ram-jyoti.vercel.app/**`
   - Retain existing Preview URL `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**` and legacy team-scoped aliases (can review removing legacy aliases only after verifying everything works).

### 9.3 Google Cloud Console (`maharaj-ji-ram-jyoti`, Project Number `677849525292`)

1. Navigate to **Google Auth Platform → Audience**.
2. Click **Publish App** to move Publishing Status from **`Testing`** to **`In production`**.
3. Confirm scopes remain strictly `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` (`₹0`, no billing).

### 9.4 Git Branch & Release Alignment

1. Review & handle the `23` local untracked files (preserve/commit approved `docs/PHASE_17A_*.md` if desired; keep/exclude `.blend1`).
2. Align `main` (`origin/main`) with approved Master Preview commit `f4d76208e6f55105dd877d329f485954250f0992` (e.g., fast-forward / PR merge into `main`) **after** Vercel Production env vars are saved.

---

## 10. Required Owner Approvals Before Execution

Each group requires explicit owner sign-off before execution:

1. **Approval A — Vercel Production Env Setup:** Authorize adding the `5` Production `NEXT_PUBLIC_*` environment variables on Vercel `production`.
2. **Approval B — Supabase Auth URL Configuration:** Authorize updating `Site URL` and adding `https://maharaj-ji-ram-jyoti.vercel.app` + `/**` to `Redirect URLs` in Mumbai `tbxnnhmkwtohcxlwhzza`.
3. **Approval C — Google Cloud Consent Screen Publishing:** Authorize publishing OAuth Consent Screen from `Testing` to `In production` (`₹0` non-sensitive scopes).
4. **Approval D — Git Merge to `main` & Production Build/Deploy:** Authorize merging `supabase-mumbai-integration` (`f4d7620...`) to `main` and building/deploying Production on Vercel.
5. **Approval E — Synthetic QA Cleanup (Optional / Recommended):** Authorize deleting synthetic test rows and/or user `d7ec8d57-...-5d77` while preserving primary owner `ee39763e-...-ad96`.

---

## 11. Safe Step-by-Step Production Deployment Sequence

*Order matters: `NEXT_PUBLIC_*` env vars are inlined during `next build`, so configure envs and Auth allowlists BEFORE triggering the Production build!*

1. **Step 1 — Configure Google Cloud Consent Screen (`Testing` -> `In production`) & Supabase Auth URLs (`Site URL` + `Redirect URLs`).** Verify `GET /auth/v1/settings` still returns `external.google=true`, `external.anonymous_users=false`. *(Zero impact on current Prod users because current Prod has Google OAuth UI disabled anyway.)*
2. **Step 2 — Add the `5` Vercel Production Environment Variables (`production` target only).** Verify all `5` names/values and confirm Preview & Supabase keys remain intact.
3. **Step 3 — Commit any approved remaining docs / verify `main` PR diff cleanly** (excluding `.blend1` / temporary files; run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` if any doc/config commit occurred).
4. **Step 4 — Merge / push to `main` (or deploy exact verified commit to Vercel Production).** Trigger **one fresh Vercel Production build** so `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_SOFT_LAUNCH=false`, and `NEXT_PUBLIC_ENFORCE_CSP=false` compile cleanly into the Production bundle.
5. **Step 5 — Run Post-Deployment Production Verification Checklist (Section 13).**
6. **Step 6 — Optional Authorized QA Cleanup:** Remove `d7ec8d57-...-5d77` synthetic rows if authorized, and re-verify owner checksum (`ee39763e-...-ad96`) remains 100% untouched.

---

## 12. Rollback & Recovery Plan

| Failure Layer | Rollback Trigger | Immediate Zero-Downtime Recovery Action |
|---|---|---|
| **Vercel Production UI / App Regression** | Broken rendering, hydration error, OAuth regression, or critical bug on `https://maharaj-ji-ram-jyoti.vercel.app`. | Run Vercel Dashboard / CLI **Instant Rollback** to prior deployment `dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA` (seconds, no rebuild needed) or restore previous `main` commit. |
| **Auth / OAuth Misbehavior in Production** | Unintended Google OAuth error or abuse. | Toggle `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=false` in Vercel Production & redeploy (`<2 min`), or toggle Google Provider OFF in Supabase Dashboard immediately (no rebuild needed). |
| **CSP Blocking Assets** | Only applies if `NEXT_PUBLIC_ENFORCE_CSP` were later flipped to `'true'`. | Keep `false` (`Report-Only`) at launch; if `'true'` ever causes issues, revert to `'false'` and redeploy. |
| **Mumbai Database Recovery** | Any unexpected future schema/data incident (note no DB migrations are needed for Phase 17A.60 -> Launch!). | Verified encrypted `public`-schema backup exists outside Git: `C:\Users\Dhairya\mrj-backups\ram_jyoti_mumbai_public_20261221T175827Z.dump.mrjbkup` + `.sha256` sidecar. |

---

## 13. Post-Deployment Verification Checklist (Run After Production Launch)

1. **HTTP & Security Headers (`curl -I https://maharaj-ji-ram-jyoti.vercel.app/`):**
   - `HTTP 200 OK` (no SSO redirect on canonical public domain).
   - `Content-Security-Policy-Report-Only` present with `connect-src 'self' https://tbxnnhmkwtohcxlwhzza.supabase.co`, `img-src 'self' data: blob:`, `worker-src 'self'`, `frame-ancestors 'none'`.
   - `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` present.
2. **Health Endpoint (`GET /api/health`):** `200 OK`, `schemaStatus: "ready"`, zero leaked URLs/keys.
3. **SEO & Crawling:**
   - `<link rel="canonical" href="https://maharaj-ji-ram-jyoti.vercel.app">`, `og:url`, `og:image`, `twitter:image`, and `application/ld+json` `WebSite` schema present in live HTML.
   - `/robots.txt` includes `Allow: /`, `Disallow: /api/`, `Disallow: /offline`, and `Sitemap: https://maharaj-ji-ram-jyoti.vercel.app/sitemap.xml`.
   - `/sitemap.xml` lists `https://maharaj-ji-ram-jyoti.vercel.app`.
4. **3D Mala, Audio & PWA:**
   - Desktop & mobile WebGL render realistic 5-mukhi Rudraksha Mala & anatomical hand with **zero Console CSP errors** and **zero 404s** on `/models/*.glb` and `/textures/**`.
   - Mantra speech (`window.speechSynthesis`), Mala bell (`AudioContext`), JSON/PNG export (`blob:` download), and `/sw.js` Service Worker registration succeed cleanly.
   - Test Chrome DevTools → Network → **Offline** tap queuing + online reconnect flush.
5. **Google OAuth PKCE & Cloud Sync:**
   - Verify Guest localStorage mode works without errors and shows clear non-mandatory Sign-In modal with **Google OAuth visible** and **Email Signup/Reset hidden**.
   - Click `"Continue with Google"` from `https://maharaj-ji-ram-jyoti.vercel.app` -> complete consent using **a fresh public/non-test Google account** (proving `Testing` -> `In production` works!) -> verify return to `https://maharaj-ji-ram-jyoti.vercel.app/` authenticated cleanly via PKCE (`0` redirect errors, session persists on reload, Cloud Sync writes `200 OK`).

---

## 14. Security & Non-Disclosure Confirmation

- Zero passwords, database URIs, JWTs, OAuth client IDs/secrets, publishable/anon keys, service-role keys, Vercel tokens, or user email PII are printed or stored in this report or command outputs.
- All `.env*` files on disk were left untouched and unprinted.

## 15. Non-Mutation Confirmation

Verified zero modifications to application source code, `next.config.ts`, `lib/`, `components/`, `.env*`, Vercel environment variables, Vercel deployments/domains/protection, Supabase `tbxnnhmkwtohcxlwhzza` database/migrations/Auth settings, Google Cloud Console, or Git commits/branches/tags. Only this report file (`docs/PHASE_17A_60_PRODUCTION_CONFIGURATION_ALIGNMENT_PLAN.md`) was created.

## 16. Go / No-Go Verdict for Immediate Production Switch

- **Verdict:** **`NO-GO`** until **`P0-01` through `P0-04`** are explicitly authorized and executed in the exact Section 11 sequence.
- **Technical Readiness Confidence:** **High (`PASS` on Preview app code & Mumbai schema/RLS parity)** — the codebase and database are already aligned and proven; only Production configuration & branch promotion remain.

## 17. Recommended Next Phase

**Phase 17A.61 — Authorized Production Config Alignment (`Approval A + B + C`) followed by Controlled Production Promotion (`Approval D`)**:
1. Execute Supabase Auth URL update + Google Cloud Consent Screen publish (`In production`) + Vercel Production env var setup.
2. Verify all three read-only before merging `supabase-mumbai-integration` -> `main` and triggering the single Production deployment.

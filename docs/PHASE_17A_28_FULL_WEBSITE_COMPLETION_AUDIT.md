# Phase 17A.28 — Full Website Completion & Production Readiness Audit

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Repository:** `https://github.com/dhairya1993/maharaj-ji-ram-jyoti.git`  
**Active Branch / HEAD:** `supabase-mumbai-integration` at `921571fa420180162d7b5baabd4b8b0b19e4a954`  
**Production Branch (`origin/main`):** `729f094` (`Initial commit`)  
**Target Supabase Project:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`, Mumbai)  
**Canonical / Production URL:** `https://maharaj-ji-ram-jyoti.vercel.app`  
**Audit Date:** 2026-12-23  
**Audit Mode:** Strictly read-only inspection across Git, local files, local validation commands, Vercel CLI/endpoints, and Supabase Mumbai (`tbxnnhmkwtohcxlwhzza`). Zero code edits, zero SQL mutations, zero Auth/Vercel/Git changes were performed.

---

## 1. Executive Summary

The **Mumbai PostgreSQL database (`tbxnnhmkwtohcxlwhzza`)** and the **local/branch codebase (`supabase-mumbai-integration` + 16 uncommitted workspace entries)** are substantially ahead of what is currently live on `https://maharaj-ji-ram-jyoti.vercel.app`.

Key findings observed directly in this audit:

1. **Severe Production Deployment Drift (`FAIL`):** Live Production (`https://maharaj-ji-ram-jyoti-5rxw4ph38-dhairyaparekhofficial.vercel.app`, created 11 days ago on Dec 13, 2026) is still serving `main` (`729f094`), missing all Phase 12–17A work (`921571f` plus local uncommitted `lib/supabase-health.js`, `tests/security-boundaries.test.mjs`, and `supabase/migrations/20261222181500_optimize_rls_initplan.sql`).
2. **Broken Live SEO & Missing CSP Headers (`FAIL`):** Vercel `Production` does not define `NEXT_PUBLIC_SITE_URL`. Live `GET /sitemap.xml` returns an empty `<urlset>`, live `GET /robots.txt` omits `Sitemap:`, and live `GET /` emits neither `Content-Security-Policy` nor `Content-Security-Policy-Report-Only`.
3. **Public Registered Auth Blocked on `₹0` Pure-Free Hosting (`BLOCKED`):** Mumbai `/auth/v1/settings` confirms `mailer_autoconfirm: false` and `external.email: true`. Supabase built-in SMTP restricts email delivery to organization team members only; public user signup confirmation and forgot-password emails fail unless paired with a custom sending domain (~`₹500–₹1,000/yr`) and a free SMTP/API provider such as Brevo or Resend (`₹0/mo`).
4. **Guest Cloud Mode Blocked (`BLOCKED` + `FAIL`):** Mumbai `/auth/v1/settings` confirms `external.anonymous_users: false`. Although the database schema and client (`lib/supabase-browser.ts`) support Supabase Anonymous Auth (`signInAnonymously`), enabling it without Cloudflare Turnstile CAPTCHA exposes `auth.users` to bot flooding, and `lib/supabase-browser.ts` does not yet wire `captchaToken`. In practice, Guest users silently fall back to `localStorage`.
5. **Cloud Staging Preview Blocked (`FAIL`):** The latest Vercel Preview (`1ya5f6zbd`, Dec 20) is gated behind Vercel Deployment Protection (`title="Login – Vercel"`), has only `NEXT_PUBLIC_SOFT_LAUNCH` set (no Supabase env vars), and cannot test Cloud Jaap or Auth flows.
6. **Local Codebase & Database Strong (`PASS`):** Mumbai has `12/12` migrations applied (`0` `auth_rls_initplan` findings, all `10` tables RLS-enabled), `/api/health` returns `200` (`schemaStatus: "ready"`), and local validation passes cleanly (`104/104` tests, `typecheck` 0 errors, `lint` 0 errors / 7 pre-existing hook warnings, `next build` passes).

---

## 2. Production Deployment & Infrastructure Audit

### 2.1 Git & Working Tree State

- **Current branch:** `supabase-mumbai-integration` -> `origin/supabase-mumbai-integration` at `921571fa420180162d7b5baabd4b8b0b19e4a954` (`feat(cloud): add dual-mode cloud Jaap storage, auth UX polish, and SEO canonicalization`)
- **`origin/main` HEAD:** `729f094` (`Initial commit`); local `main` branch does not exist
- **Uncommitted workspace items (`16` entries):**
  - Modified: `lib/supabase-health.js`, `tests/supabase-health.test.mjs`
  - Untracked: `supabase/migrations/20261222181500_optimize_rls_initplan.sql`, `tests/security-boundaries.test.mjs`, and 12 report files (`docs/PHASE_17A_17` through `docs/PHASE_17A_26`)
- **Migration timestamp alignment note:** Remote Mumbai `schema_migrations` holds versions applied via MCP `apply_migration` (`20261222141740`, `20261222175219`, `20261223173753`), whereas the corresponding local SQL files are named `20261218201500_consolidate_guest_import_rpc.sql`, `20261219180000_dual_mode_cloud_jaap.sql`, and `20261222181500_optimize_rls_initplan.sql`. Schema/SQL definitions match Mumbai live state, but filename timestamps do not match remote `schema_migrations` version IDs for Supabase CLI parity.

### 2.2 Vercel Deployments & Environment Variables (Names Only)

| Target | Deployment URL & Age | Git Alias / Source | Env Var Names Configured | Missing / Misconfigured |
| :--- | :--- | :--- | :--- | :--- |
| **Production** | `https://maharaj-ji-ram-jyoti-5rxw4ph38-dhairyaparekhofficial.vercel.app` (11d ago, Dec 13) | `maharaj-ji-ram-jyoti-git-main-dhairyaparekhofficial.vercel.app` (`729f094`) | 18 vars (`POSTGRES_*`, `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) | Missing `NEXT_PUBLIC_SITE_URL`; `NEXT_PUBLIC_SOFT_LAUNCH` unset (false); code is 11d behind `supabase-mumbai-integration` |
| **Preview** | `https://maharaj-ji-ram-jyoti-1ya5f6zbd-dhairyaparekhofficial.vercel.app` (3d ago, Dec 20) | `maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` | 1 var (`NEXT_PUBLIC_SOFT_LAUNCH`) | Behind Vercel Deployment Protection (`Login – Vercel`); lacks `NEXT_PUBLIC_SUPABASE_*` and `NEXT_PUBLIC_SITE_URL` |
| **Local `.env.local`** | `http://localhost:3000` (local dev/build) | Working tree on `supabase-mumbai-integration` | `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `VERCEL_OIDC_TOKEN` | Matches Mumbai target; `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` not required (defaults false) |

### 2.3 Live Production HTTP Endpoint Probes (`https://maharaj-ji-ram-jyoti.vercel.app`)

| Endpoint | HTTP Status | Observed Result |
| :--- | :--- | :--- |
| `GET /` | `200` | `len=83474`. Both `Content-Security-Policy` and `Content-Security-Policy-Report-Only` headers are **absent**. |
| `GET /api/health` | `200` | `{"status":"ok","service":"maharaj-ji-ram-jyoti","application":"healthy","supabase":{"configured":true,"reachable":true,"authAvailable":true,"schemaReady":true,"schemaStatus":"ready"}}`. Compatible with current Mumbai RPCs, though running older pre-Phase-17A.18 `supabase-health.js`. |
| `GET /robots.txt` | `200` | `User-Agent: *\nAllow: /` — **missing `Sitemap:` directive** (`NEXT_PUBLIC_SITE_URL` absent in Production + old `main` build). |
| `GET /sitemap.xml` | `200` | Empty `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`. |
| `GET /manifest.webmanifest` | `200` | `475` bytes. |
| `GET /offline` | `200` | `11055` bytes. |
| `GET /non-existent-check-404` | `404` | Returns `404` as expected. |

### 2.4 Supabase Mumbai Auth & Schema Status (`tbxnnhmkwtohcxlwhzza`)

- **Live `/auth/v1/settings` (`HTTP 200`):**
  - `external.email`: `true`
  - `disable_signup`: `false`
  - `mailer_autoconfirm`: `false`
  - `external.anonymous_users`: `false`
  - `external.google`: `false`
  - `phone`: `false`, `saml_enabled`: `false`, `passkeys_enabled`: `false`
- **Dashboard settings not exposed in public `/auth/v1/settings`:** Site URL, Redirect URLs allowlist, server-side minimum password length enforcement, and CAPTCHA configuration remain unverified in this endpoint and must be confirmed in Supabase Dashboard before launch.
- **Database Schema & Advisors:** `12` migrations applied remotely; all `10` public tables have RLS enabled; `0` `auth_rls_initplan` findings; `0` exposed PII in public RPCs; `auth_leaked_password_protection` remains `1` Pro-Plan-only finding.

---

## 3. Feature-by-Feature Completion Audit

Status definitions:
- **PASS:** Verified working cleanly across code/tests/configuration with no blocking production gap.
- **FAIL:** Explicitly broken, missing, or misconfigured on live Production or in local code.
- **BLOCKED:** Implemented or partially ready, but cannot operate on live Production without upstream approval, deployment, external configuration, or paid infrastructure.
- **NOT TESTED:** Exists in code/DB, but live Production behavior could not be verified under read-only/unauthenticated audit rules.
- **ACCEPTED RISK:** Known intentional limitation or Free Plan constraint documented and mitigated.

### 3A. Core Feature — Ram Naam Jaap & Offline Sync

| ID | Feature / Component | File / Route / Migration | Status | Current vs Expected Behavior | Root Cause & Exact Fix Needed | Flags (`Local` / `Prod Appr.` / `Paid`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `3A-1` | Guest Jaap Counter, 108 Mala & Digital Jyoti | [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [lib/jaap.js](file:///f:/maharaj-ji-ram-jyoti/lib/jaap.js) | **PASS** | `+1` Jaap, keyboard/touch action, 108-bead Mala completion, and Digital Jyoti increment cleanly with IST (`Asia/Kolkata`) daily key tracking. | Verified via `104/104` unit tests and live homepage availability. | Local: No / Prod Appr.: No / Paid: No |
| `3A-2` | Registered Cloud Jaap Sync (`record_cloud_jaap_batch`, `jaap_sync_batches`) | [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), Mumbai `dual_mode_cloud_jaap` | **BLOCKED** | Implemented & tested in `supabase-mumbai-integration` and applied on Mumbai DB, but live Production serves stale `729f094` without durable `jaap_sync_batches` client calls. | Production `main` is behind by >10 phases and public email auth is blocked. Merge `supabase-mumbai-integration` -> `main` (with approval) and configure public auth/SMTP. | Local: No / Prod Appr.: Yes / Paid: Email domain |
| `3A-3` | Offline Queue Persistence & Reconnect Batch Sync | [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx) (`OFFLINE_JAAP_QUEUE_KEY`, `sealOfflineBatch`, `isNonRetryableSyncError`) | **BLOCKED** | Offline queue & non-retryable quarantine work in local branch and passed tests, but are absent from stale Production `5rxw4ph38`. | Pending deployment of `supabase-mumbai-integration` and real cloud staging E2E verification. | Local: No / Prod Appr.: Yes / Paid: No |
| `3A-4` | Cross-Tab `BroadcastChannel` & Auth Transition Snapshot Isolation | [lib/jaap-sync.js](file:///f:/maharaj-ji-ram-jyoti/lib/jaap-sync.js), [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx) (`transitionSnapshotIdentity`, `shouldAcceptCloudSnapshot`) | **BLOCKED** | Epoch-guarded, user-scoped snapshot tracker is implemented and tested locally, but not yet deployed to Production. | Pending deployment of `supabase-mumbai-integration` -> `main`. | Local: No / Prod Appr.: Yes / Paid: No |
| `3A-5` | Reset Current Mala (`reset_current_mala`) | [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) | **NOT TESTED** | Cloud reset RPC is present in Mumbai DB and client code, but not tested live on `maharaj-ji-ram-jyoti.vercel.app` (no test accounts created on Prod). | Verify in cloud staging once Preview Deployment Protection & test auth are unlocked. | Local: No / Prod Appr.: Yes / Paid: No |
| `3A-6` | 7-Day Daily Jaap Chart (`Asia/Kolkata`) | [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [lib/jaap.js](file:///f:/maharaj-ji-ram-jyoti/lib/jaap.js) | **PASS** | Renders daily Jaap breakdown consistently using `Asia/Kolkata` timezone keys (`YYYY-MM-DD`). | Verified in `lib/jaap.js` and `components/ram-jyoti-app.tsx`. | Local: No / Prod Appr.: No / Paid: No |

### 3B. Guest & Registered Account System

| ID | Feature / Component | File / Route / Migration | Status | Current vs Expected Behavior | Root Cause & Exact Fix Needed | Flags (`Local` / `Prod Appr.` / `Paid`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `3B-1` | Guest Cloud Mode (`signInAnonymously`) | [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), Mumbai Auth settings | **BLOCKED** | Client invokes `signInAnonymously()`, and Mumbai RLS allows anonymous JWTs, but Mumbai `/auth/v1/settings` shows `external.anonymous_users: false`, so visitors silently drop back to `localStorage`. | Anonymous Sign-ins are disabled remotely and unprotected by Turnstile CAPTCHA. Wire Turnstile `captchaToken` locally, configure Turnstile in Supabase Auth, then enable Anonymous Sign-ins with explicit approval. | Local: Yes (Turnstile) / Prod Appr.: Yes / Paid: No (Turnstile Free) |
| `3B-2` | Guest Local Fallback & Session Persistence | [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) | **PASS** | Guest Jaap persists in `localStorage` seamlessly when anonymous auth is disabled/offline; branch adds `guestCloudNotice` warning explaining browser-session risk. | Local fallback works cleanly; deploy `supabase-mumbai-integration` to surface updated `guestCloudNotice` copy in Production. | Local: No / Prod Appr.: Yes / Paid: No |
| `3B-3` | Public Email + Password Signup (`signUpWithEmail`) | [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) | **BLOCKED** | `mailer_autoconfirm` is `false` and Supabase built-in SMTP refuses delivery to public email addresses (`email_address_not_authorized`). Also `signUpWithEmail` omits `emailRedirectTo` in `lib/supabase-browser.ts`. | Requires custom domain + Brevo/Resend SMTP or Auth Hook for public emails, plus explicit `emailRedirectTo` using canonical origin in `lib/supabase-browser.ts`. | Local: Yes (`emailRedirectTo`) / Prod Appr.: Yes / Paid: Custom Domain (~₹500–₹1,000/yr) |
| `3B-4` | Email + Password Login & Cross-Device Persistence | [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) | **BLOCKED** | Login code & PKCE client exist, but public users cannot receive confirmation emails to activate new accounts; cross-device restore was not tested on live `5rxw4ph38`. | Blocked behind public signup email delivery (`3B-3`) and Production deployment sync (`3E-1`). | Local: No / Prod Appr.: Yes / Paid: Shared with 3B-3 |
| `3B-5` | Forgot Password & Recovery Link Flow | [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [lib/auth-recovery.js](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js), [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) | **FAIL** | Phase 12.1 + 17A.10/11.1 password recovery UI, password toggles, validation, and modal focus work in `supabase-mumbai-integration`, **but are absent on live Production (`5rxw4ph38` / `729f094`)** and fail to deliver reset emails to public addresses under Supabase built-in SMTP. | Deploy `supabase-mumbai-integration` to Production, configure custom SMTP/domain (`3B-3`), and verify Supabase Redirect URLs include `https://maharaj-ji-ram-jyoti.vercel.app/**`. | Local: No / Prod Appr.: Yes / Paid: Shared with 3B-3 |
| `3B-6` | Guest-to-Registered Transfer & Conflict Modal | [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) (`transferGuestJaapToAccount`), Mumbai `transfer_guest_jaap_to_account` | **BLOCKED** | Merge/keep-account/later flow is implemented locally and in Mumbai DB, but live Production runs `729f094` and lacks Anonymous Auth + Public Email Auth. | Pending `3E-1`, `3B-1`, and `3B-3`. | Local: No / Prod Appr.: Yes / Paid: Shared with 3B-3 |
| `3B-7` | Google OAuth Button Gating | [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [lib/soft-launch.js](file:///f:/maharaj-ji-ram-jyoti/lib/soft-launch.js) | **FAIL** | `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` gating (`false` default matching `external.google: false`) exists on `supabase-mumbai-integration`, **but is NOT deployed to live Production (`729f094`, Dec 13)**. | Merge & deploy `supabase-mumbai-integration` so live users are not shown an unconfigured Google sign-in path. | Local: No / Prod Appr.: Yes / Paid: No |
| `3B-8` | Anti-Bot / CAPTCHA Protection (Cloudflare Turnstile) | [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) | **FAIL** | Neither `signUpWithEmail`, `requestPasswordReset`, nor `signInAsGuestAnonymously` passes `captchaToken`, and no Turnstile widget is rendered or configured on Mumbai Auth. | Add optional/env-driven Cloudflare Turnstile widget (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) passing `captchaToken`, and enable Turnstile in Supabase Auth Dashboard before enabling Anonymous Sign-ins. | Local: Yes / Prod Appr.: Yes / Paid: No (Turnstile Free) |

### 3C. Global & Local Devotional Features

| ID | Feature / Component | File / Route / Migration | Status | Current vs Expected Behavior | Root Cause & Exact Fix Needed | Flags (`Local` / `Prod Appr.` / `Paid`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `3C-1` | Global Jaap Totals (`get_global_jaap_totals`) | [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [lib/supabase-health.js](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js), Mumbai RPC | **PASS** | Public visitors receive aggregate total Jaap, Mala, Jyoti, and participant counts only — no individual user IDs or PII exposed. Live `/` & `/api/health` connect cleanly to Mumbai. | Verified via Mumbai schema inspection & security boundary tests (`tests/security-boundaries.test.mjs`). | Local: No / Prod Appr.: No / Paid: No |
| `3C-2` | Registered Cloud 40-Day Sankalp (`start_my_sankalp`, `end_my_sankalp`) | [components/phase-five-tools.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx) | **NOT TESTED** | Registered-user cloud Sankalp RPCs and UI exist and pass local contracts, but live Production execution with a test account was not performed in Phase 17A.28. | Verify in an isolated cloud staging deployment once email/staging auth is enabled. | Local: No / Prod Appr.: Yes / Paid: No |
| `3C-3` | Moderated Community Ram Naam Wall | [components/phase-five-tools.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx) (`submit_ram_wall_entry`, `get_my_ram_wall_submissions`, `get_approved_ram_wall`) | **NOT TESTED** | Pending privacy and public approved feed are enforced by Mumbai RPCs/RLS, but interactive live Production flow was not exercised here. | Verify end-to-end submission -> pending -> approved visibility in cloud staging. | Local: No / Prod Appr.: Yes / Paid: No |
| `3C-4` | Admin Moderation Panel (`app_metadata.role = 'admin'`) | [components/phase-six-admin.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-six-admin.tsx) (`get_pending_ram_wall_entries`, `moderate_ram_wall_entry`) | **NOT TESTED** | Checks `app_metadata.role = 'admin'` and surfaces `42501` error cleanly; tested via contract/SQL boundary suite (`tests/security-boundaries.test.mjs`), not interactively on live Vercel. | Verify live admin vs non-admin moderation workflow in staging. | Local: No / Prod Appr.: Yes / Paid: No |
| `3C-5` | Encrypted Personal Backup & Restore (`MRJBKUP1`) | [lib/personal-backup.js](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js), [lib/backup-crypto.js](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js), [components/phase-five-tools.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx) | **BLOCKED** | AES-256-GCM + HKDF + HMAC-SHA256 + SHA-256 checksum + fixed `F-03` envelope parser and legacy JSON fallback are implemented & pass tests locally, but are **not deployed to live Production (`729f094`)**. | Deploy `supabase-mumbai-integration` to Production (`3E-1`). | Local: No / Prod Appr.: Yes / Paid: No |
| `3C-6` | Self-Service Cloud Data Clear / Account Deletion (`delete_my_personal_seva_data`) | [components/phase-five-tools.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx), Mumbai RPC | **FAIL** | Clears user Jaap/Mala/Wall/Sankalp plans in `public`, **but leaves `profiles` row, legacy `sankalp_progress` table data, and `auth.users` identity intact**. Expect full self-service delete option or clear UI disclosure. | Add cleanup of `sankalp_progress` / clear disclosure, and if full account deletion is desired, implement a verified Edge Function deleting `auth.users` via service role. | Local: Yes (migration + UI disclosure / Edge Function) / Prod Appr.: Yes / Paid: No |
| `3C-7` | Bhakti Library Bookmarks, 14-Day Bhakti Calendar/Journal & Local Sankalp/Wall | [components/phase-four-seva.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-four-seva.tsx), [components/phase-seven-library.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-seven-library.tsx), [components/phase-eight-journal.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-eight-journal.tsx) | **ACCEPTED RISK** | All features work locally with trilingual UI and JSON journal export, **but store data only in `localStorage`** (not synced to Supabase across devices). Hanuman Chalisa complete text has a verification placeholder note. | Documented as local-device storage (personal journal export covers portability); cloud sync can be added in a future post-launch phase if desired. | Local: Optional later / Prod Appr.: No / Paid: No |
| `3C-8` | Maharaj Darshan, Hanuman Bhakti Artwork & Mantra Player | [components/maharaj-darshan.tsx](file:///f:/maharaj-ji-ram-jyoti/components/maharaj-darshan.tsx), [components/hanuman-bhakti.tsx](file:///f:/maharaj-ji-ram-jyoti/components/hanuman-bhakti.tsx), [components/phase-nine-audio.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-nine-audio.tsx) | **PASS** | 6 properly attributed Wikimedia/CC Maharaj Ji photos, 4 Hanuman artworks, and Web Speech `speechSynthesis` mantra player with honest browser-speech disclosure. | Compliant with non-AI-face policy and ₹0 budget. | Local: No / Prod Appr.: No / Paid: No |

### 3D. Privacy, Security & Database Hardening

| ID | Feature / Component | File / Route / Migration | Status | Current vs Expected Behavior | Root Cause & Exact Fix Needed | Flags (`Local` / `Prod Appr.` / `Paid`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `3D-1` | Mumbai Schema State, Migrations & `/api/health` | [app/api/health/route.ts](file:///f:/maharaj-ji-ram-jyoti/app/api/health/route.ts), [lib/supabase-health.js](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js), `supabase/migrations/*` | **PASS** | `12/12` migrations live on Mumbai; `/api/health` returns `200` `schemaReady: true`. Minor hygiene issue: local filenames (`20261218201500`, `20261219180000`, `20261222181500`) differ in timestamp from MCP-recorded `schema_migrations` IDs (`20261222141740`, `20261222175219`, `20261223173753`). | Document or align local migration filename timestamps with remote `schema_migrations` before running `supabase db push` in future phases. | Local: Filename reconciliation doc/script / Prod Appr.: No / Paid: No |
| `3D-2` | Row-Level Security & `auth_rls_initplan` Optimization | `supabase/migrations/20261222181500_optimize_rls_initplan.sql`, [tests/security-boundaries.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/security-boundaries.test.mjs) | **PASS** | All `10` public tables enforce RLS; `0` `auth_rls_initplan` findings; all `15` policies use `(SELECT auth.uid())` / `(SELECT auth.jwt())`. | Verified live on Mumbai in Phase 17A.27 and via local security boundary tests. | Local: No / Prod Appr.: No / Paid: No |
| `3D-3` | SECURITY DEFINER RPC Hardening & Grants | `supabase/migrations/*`, [tests/security-boundaries.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/security-boundaries.test.mjs) | **PASS** | All `14` `SECURITY DEFINER` functions pin `search_path`, enforce `auth.uid()` ownership, reject anonymous users on registered-only RPCs, and use `app_metadata.role` for admins. | Verified via Phase 17A.23B/27 audit and `tests/security-boundaries.test.mjs`. | Local: No / Prod Appr.: No / Paid: No |
| `3D-4` | HTTP Security Headers & Content Security Policy (CSP) | [next.config.ts](file:///f:/maharaj-ji-ram-jyoti/next.config.ts), [lib/csp.js](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js) | **FAIL** | Live `https://maharaj-ji-ram-jyoti.vercel.app` emits **no `Content-Security-Policy` or `Content-Security-Policy-Report-Only` header**. Even on `supabase-mumbai-integration`, `next.config.ts` only emits `Content-Security-Policy-Report-Only`. | Deploy `supabase-mumbai-integration` to Production, verify zero CSP report-only violations in browser staging, then promote `Content-Security-Policy-Report-Only` to enforced `Content-Security-Policy`. | Local: Yes (promote CSP once verified) / Prod Appr.: Yes / Paid: No |
| `3D-5` | Personal Backup Parser Security (`F-03` Fix) | [lib/personal-backup.js](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js) | **BLOCKED** | Encrypted `MRJ-PERSONAL-BACKUP-V1` detection and malformed-file rejection fixed locally and unit-tested (`104/104`), **not yet deployed to live Production (`729f094`)**. | Deploy `supabase-mumbai-integration` to Production (`3E-1`). | Local: No / Prod Appr.: Yes / Paid: No |
| `3D-6` | Supabase Auth Leaked Password Protection | Mumbai Auth Dashboard | **ACCEPTED RISK** | HaveIBeenPwned leaked-password checking is unavailable on Supabase Free Plan. | Mitigated by minimum 8-character password validation; enable if project upgrades to Pro Plan later. | Local: No / Prod Appr.: No / Paid: Pro Plan (\$25/mo) |
| `3D-7` | Secret Hygiene & `.gitignore` / `.env.example` | [.env.example](file:///f:/maharaj-ji-ram-jyoti/.env.example), `.gitignore`, `.env.local` | **PASS** | `.env.example` contains only safe non-secret defaults; `.env.local` remains untracked locally; `/api/health` exposes zero secrets or URLs. | Verified in workspace inspection. | Local: No / Prod Appr.: No / Paid: No |

### 3E. Website Quality, SEO, PWA & Deployment

| ID | Feature / Component | File / Route / Migration | Status | Current vs Expected Behavior | Root Cause & Exact Fix Needed | Flags (`Local` / `Prod Appr.` / `Paid`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `3E-1` | Production Deployment Code Parity | Git `main` (`729f094`) vs `supabase-mumbai-integration` (`921571f` + 16 uncommitted items) | **FAIL** | Live Production runs Dec 13 `main` (`729f094`), missing Auth UX fixes, SEO metadata/canonicalization, Phase 12.2/12.3 error recovery & SW `shell-v5`, Dual-Mode Cloud Jaap, `MRJBKUP1` backup, and updated `/api/health`. | Commit reviewed local changes on `supabase-mumbai-integration`, test in accessible cloud staging, then fast-forward/merge to `main` and deploy to Vercel Production with user approval. | Local: Git prep / Prod Appr.: Yes / Paid: No |
| `3E-2` | Canonical Domain, `NEXT_PUBLIC_SITE_URL`, `robots.txt` & `sitemap.xml` | [app/layout.tsx](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx), [app/robots.ts](file:///f:/maharaj-ji-ram-jyoti/app/robots.ts), [app/sitemap.ts](file:///f:/maharaj-ji-ram-jyoti/app/sitemap.ts), [lib/seo.js](file:///f:/maharaj-ji-ram-jyoti/lib/seo.js), [lib/site-url.js](file:///f:/maharaj-ji-ram-jyoti/lib/site-url.js) | **FAIL** | Vercel `Production` is missing `NEXT_PUBLIC_SITE_URL`, causing live `GET /sitemap.xml` to return an empty `<urlset>` and `GET /robots.txt` to omit `Sitemap:`. | Set `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` (or approved custom domain) in Vercel Production env vars and deploy `supabase-mumbai-integration`. | Local: No / Prod Appr.: Yes / Paid: No |
| `3E-3` | Accessible Cloud Staging / Preview Environment | Vercel Preview `1ya5f6zbd` | **FAIL** | Preview is behind Vercel Deployment Protection (`Login – Vercel`) and sets `NEXT_PUBLIC_SOFT_LAUNCH=true` with zero Supabase env vars, blocking automated/QA testing of Cloud Jaap & Auth prior to Production release. | Configure an authorized staging Preview (or isolated Supabase staging project + Vercel Preview env vars + temporary protection bypass secret for QA only). | Local: No / Prod Appr.: Yes / Paid: No (Vercel Hobby allows Preview vars; separate Supabase Free project if slot available) |
| `3E-4` | PWA Manifest, Service Worker (`shell-v5`) & Error/Offline Recovery | [public/manifest.webmanifest](file:///f:/maharaj-ji-ram-jyoti/public/manifest.webmanifest), [public/sw.js](file:///f:/maharaj-ji-ram-jyoti/public/sw.js), [app/offline/page.tsx](file:///f:/maharaj-ji-ram-jyoti/app/offline/page.tsx), [app/error.tsx](file:///f:/maharaj-ji-ram-jyoti/app/error.tsx), [app/global-error.tsx](file:///f:/maharaj-ji-ram-jyoti/app/global-error.tsx) | **BLOCKED** | Endpoints (`/manifest.webmanifest`, `/offline`, `/non-existent-check-404`) return expected HTTP statuses on Production, **but updated `shell-v5` SW and Phase 12.3 error boundaries are only in `supabase-mumbai-integration`**. | Deploy `supabase-mumbai-integration` to Production (`3E-1`) and verify offline shell caching in real browser against deployed origin. | Local: No / Prod Appr.: Yes / Paid: No |
| `3E-5` | Local Automated Verification Suite | `package.json` scripts (`test`, `typecheck`, `lint`, `build`) | **PASS** | `npm test`: `104/104` passed; `npm run typecheck`: `0` errors; `npm run lint`: `0` errors (`7` pre-existing `react-hooks/set-state-in-effect` warnings); `npm run build`: passed (Next.js `16.5.1`). | Executed cleanly on current working tree during Phase 17A.28. | Local: No / Prod Appr.: No / Paid: No |
| `3E-6` | Zero-Cost (`₹0`) Public Transactional Email Feasibility | Supabase Auth SMTP & DNS | **BLOCKED** | Under strict `₹0` with only `maharaj-ji-ram-jyoti.vercel.app`, no public SMTP provider (Brevo/Resend) can authenticate domain DKIM/SPF because users do not control `vercel.app` DNS. Supabase native SMTP prohibits emailing non-team public users. | **Decision required:** either purchase a custom domain (`~₹500–₹1,000/yr`) + connect Brevo/Resend free tier (`₹0/mo`), OR keep public Signup confirmation off / Google OAuth only (both have security/UX trade-offs). | Local: No / Prod Appr.: Yes / Paid: Domain (~₹500–₹1,000/yr) |
| `3E-7` | Live Cloud Browser E2E Verification (Post-Deployment) | Live Vercel Staging / Production | **NOT TESTED** | Registered Login, Password Reset, Cloud Jaap, Sankalp, Ram Wall, and Admin moderation have not been tested end-to-end against live Vercel because Preview is soft-launch+locked and Production is stale. | Execute full browser E2E checklist after `3E-1`, `3E-2`, and `3E-3`. | Local: No / Prod Appr.: Yes / Paid: No |

---

## 4. `₹0` Budget Constraints & Architectural Decisions Required

1. **Custom Domain vs `₹0` Public Email Auth:**
   - **Hard constraint:** On `maharaj-ji-ram-jyoti.vercel.app`, you cannot add DKIM/SPF DNS records required by Brevo or Resend, and Supabase's built-in SMTP only delivers to organization team members when `mailer_autoconfirm = false`.
   - **Option A (Recommended for real public platform):** Purchase a low-cost custom domain (`~₹500–₹1,000/yr`), keep Vercel Hobby (`₹0`) + Supabase Free (`₹0`) + Brevo/Resend Free Tier (`₹0/mo`, up to ~3,000–9,000 emails/mo) + Cloudflare Free DNS & Turnstile (`₹0`).
   - **Option B (Strict `₹0` forever, no domain purchase):** Email signup confirmation and forgot-password email delivery **cannot work publicly**. You would have to enable `Google OAuth` (`external.google = true`, `₹0`) as the primary verified public login method, or keep Guest-only / soft-launch access. Enabling `mailer_autoconfirm = true` in production without email verification risks fake/typosquatting accounts and locks users out of password recovery.
2. **Anonymous Guest Cloud Storage (`signInAnonymously`):**
   - Technically `₹0` on Supabase Free + Cloudflare Turnstile Free, **but MUST NOT be enabled** remotely until Turnstile `captchaToken` is wired in `lib/supabase-browser.ts` & `components/account-control.tsx` and enabled in Supabase Auth Dashboard (`auth.users` quota & abuse protection).

---

## 5. Prioritized Implementation Roadmap (`P0` – `P5`)

### P0 — Local Pre-Launch Code & Hygiene Fixes (Safe Local Workspace Next Step: Phase 17A.29)
1. **Wire `emailRedirectTo` in `lib/supabase-browser.ts` (`signUpWithEmail`)** using `window.location.origin` / canonical site origin so confirmation links target the live domain reliably.
2. **Add optional env-driven Cloudflare Turnstile CAPTCHA support** (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) in `components/account-control.tsx` and `lib/supabase-browser.ts` (`signUpWithEmail`, `requestPasswordReset`, `signInAsGuestAnonymously`) with graceful fallback when unset in local/dev tests.
3. **Fix self-service deletion gap (`delete_my_personal_seva_data`)**: create a local forward-only migration cleanly clearing legacy `sankalp_progress` (if present for user) alongside documented scope disclosure in `components/phase-five-tools.tsx`, and document exact Edge Function requirements if full `auth.users` account deletion is desired.
4. **Promote `Content-Security-Policy-Report-Only` verification plan** and ensure CSP directives cover Turnstile (`challenges.cloudflare.com`) when configured.
5. **Reconcile local migration timestamp docs / verify uncommitted Phase 17A.18–17A.26 files** (`lib/supabase-health.js`, `tests/security-boundaries.test.mjs`, `20261222181500_optimize_rls_initplan.sql`).

### P1 — Git Integration & Cloud Staging Environment (Requires User Approval)
1. Review and commit the clean working tree on `supabase-mumbai-integration`.
2. Deploy an accessible staging Preview (or configure Preview Vercel env vars with `NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_SITE_URL`, and an isolated test setup or QA bypass token) so live Next.js + Supabase cloud integration can be verified end-to-end before touching Production.

### P2 — Anti-Bot & Email Delivery Infrastructure Decision (Requires User Decision / ~₹500–₹1,000/yr or OAuth Pivot)
1. Choose Option A (custom domain + Brevo/Resend SMTP + Cloudflare Turnstile, ~`₹500–₹1,000/yr`) or Option B (strict `₹0`: Google OAuth for registered accounts + Guest Cloud).
2. Configure Supabase Dashboard Auth **Site URL**, **Redirect URLs**, **Minimum Password Length (8+)**, **Turnstile CAPTCHA**, and **SMTP / Email Hook**.
3. Only after Turnstile CAPTCHA is verified active, approve enabling `external.anonymous_users = true` for Guest Cloud Jaap.

### P3 — Production Release & Environment Alignment (Requires User Approval)
1. Add `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` (or custom domain) in Vercel `Production` environment variables.
2. Fast-forward/merge `supabase-mumbai-integration` -> `main` and deploy to Vercel Production.
3. Verify live `/`, `/api/health`, `/robots.txt` (`Sitemap:` present), `/sitemap.xml` (non-empty), `/manifest.webmanifest`, `/offline`, and security headers.

### P4 — Post-Deployment Live Browser QA & CSP Enforcement (Requires User Approval)
1. Execute non-owner QA checklist on live deployed URL: Guest local/cloud Jaap, Signup/Email Confirmation, Login, Password Reset, Offline Queue & Sync, Guest-to-Registered Merge/Conflict modal, 40-day Cloud Sankalp, Ram Wall submission + Admin moderation, `MRJBKUP1` encrypted backup/restore.
2. Confirm zero CSP report-only errors in live browser console, then switch `Content-Security-Policy-Report-Only` -> enforced `Content-Security-Policy`.

### P5 — Optional Post-Launch Enhancements (`₹0`)
1. Optional cloud sync for Bhakti Library bookmarks and 14-day Bhakti Journal (`PhaseSevenLibrary`, `PhaseEightJournal`).
2. Authoritative verification and addition of complete Hanuman Chalisa text.
3. Fix the 7 pre-existing ESLint `react-hooks/set-state-in-effect` warnings for cleaner CI signals.

---

## 6. Final Audit Metrics & Summary

### 6.1 Overall Completion Percentage & Transparent Calculation Method

- **Formula:**  
  `Live Production Readiness % = PASS / (PASS + FAIL + BLOCKED + NOT TESTED)`  
  *(with `ACCEPTED RISK` tracked separately so accepted limitations neither inflate nor penalize active gates)*
- **Observed Result:**  
  `10 / (10 + 8 + 10 + 5) = 10 / 33 = 30.3%` **Live Production Ready**
- **Context note:** The majority of remaining `FAIL` and `BLOCKED` gates (`12` of `18`) reflect code that is already built and verified locally (`npm test: 104/104`, `typecheck`, `lint`, `build`) on `supabase-mumbai-integration` + Mumbai DB (`12/12` migrations), but has not yet been deployed over Dec 13 `main` (`729f094`) or paired with public email/Turnstile infrastructure.

### 6.2 Exact Audit Counts

| Status | Count | Audited Item IDs |
| :--- | :---: | :--- |
| **PASS** | **10** | `3A-1`, `3A-6`, `3B-2`, `3C-1`, `3C-8`, `3D-1`, `3D-2`, `3D-3`, `3D-7`, `3E-5` |
| **FAIL** | **8** | `3B-5`, `3B-7`, `3B-8`, `3C-6`, `3D-4`, `3E-1`, `3E-2`, `3E-3` |
| **BLOCKED** | **10** | `3A-2`, `3A-3`, `3A-4`, `3B-1`, `3B-3`, `3B-4`, `3B-6`, `3C-5`, `3E-4`, `3E-6` |
| **NOT TESTED** | **5** | `3A-5`, `3C-2`, `3C-3`, `3C-4`, `3E-7` |
| **ACCEPTED RISK** *(separated)* | **2** | `3C-7`, `3D-6` |
| **Total Audited Gates** | **35** | **33 Active Readiness Gates + 2 Accepted Risks** |

### 6.3 Top 5 Remaining Blockers

1. **Stale Production Deployment (`3E-1`):** `https://maharaj-ji-ram-jyoti.vercel.app` is still serving Dec 13 `main` (`729f094`), missing all Phase 12–17A security, Auth UX, SEO, Backup, and Dual-Mode Cloud Jaap work.
2. **Missing `NEXT_PUBLIC_SITE_URL` in Vercel Production (`3E-2`):** Live `/sitemap.xml` is empty and `/robots.txt` lacks `Sitemap:`.
3. **Public Transactional Email Delivery Blocked (`3B-3`, `3E-6`):** `mailer_autoconfirm: false` with Supabase built-in SMTP blocks public signups and password resets unless a custom domain (~`₹500–₹1,000/yr`) + Brevo/Resend SMTP or Google OAuth (`₹0` pivot) is configured.
4. **Anonymous Cloud Auth Disabled & Unprotected by CAPTCHA (`3B-1`, `3B-8`):** `external.anonymous_users: false` on Mumbai, and Cloudflare Turnstile `captchaToken` is not yet wired in client code or Supabase Auth.
5. **Missing Accessible Cloud Staging + Enforced CSP (`3E-3`, `3D-4`):** Preview `1ya5f6zbd` is login-locked and pinned to Soft Launch without Supabase env vars, blocking cloud E2E QA, while live Production has zero CSP headers and local code only runs `Content-Security-Policy-Report-Only`.

---

## 7. Next Recommended Phase Prompt (`Phase 17A.29`)

```text
# PHASE 17A.29 — LOCAL PRE-PRODUCTION CODE REMEDIATION & STAGING PREP
## Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)

Continue from `docs/PHASE_17A_28_FULL_WEBSITE_COMPLETION_AUDIT.md` on branch `supabase-mumbai-integration`.

### STRICT SAFETY RULES
- Local code, local tests, and local documentation updates ONLY.
- Do NOT commit, push, merge, reset, stash, clean, or deploy to Vercel.
- Do NOT execute remote SQL, apply remote migrations, or modify Mumbai Supabase Auth/RLS/settings.
- Do NOT modify owner data or create real Production users.
- Preserve all existing uncommitted work (`lib/supabase-health.js`, `tests/security-boundaries.test.mjs`, `20261222181500_optimize_rls_initplan.sql`, and `docs/PHASE_17A_*.md`).

### OBJECTIVES (P0 LOCAL CODE FIXES FROM PHASE 17A.28)
1. In `lib/supabase-browser.ts`:
   - Pass explicit `emailRedirectTo` in `signUpWithEmail()` using safe origin resolution compatible with `https://maharaj-ji-ram-jyoti.vercel.app` and localhost.
   - Add optional env-gated Cloudflare Turnstile `captchaToken` support (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) to `signUpWithEmail()`, `requestPasswordReset()`, and `signInAsGuestAnonymously()`.
2. In `components/account-control.tsx`:
   - Render an accessible, optional Cloudflare Turnstile verification widget when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is configured, resetting token cleanly on submit/mode switch/error; preserve full existing behavior when the env key is absent.
3. In `lib/csp.js` and `next.config.ts`:
   - Include `https://challenges.cloudflare.com` in the relevant CSP directives so Turnstile works cleanly when enabled.
   - Add a controlled flag/env option or documented readiness check for enforcing `Content-Security-Policy` once staging reports zero violations.
4. In `components/phase-five-tools.tsx` and migration planning docs:
   - Clarify the exact UI disclosure for `delete_my_personal_seva_data` (clearing personal Jaap/Mala/Wall/Sankalp data while retaining the login account) and document any schema cleanup (`sankalp_progress`) safely for the next approved DB maintenance window.
5. Reconcile and document the local migration timestamp vs Mumbai remote `schema_migrations` ID mapping in `docs/PHASE_17A_29_LOCAL_REMEDIATION_REPORT.md` so no operator runs `supabase db push` blindly against already-applied MCP versions.
6. Update `.env.example` with `NEXT_PUBLIC_TURNSTILE_SITE_KEY=` (empty placeholder) and verify zero secrets.
7. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` after edits, and produce `docs/PHASE_17A_29_LOCAL_REMEDIATION_REPORT.md`.
```

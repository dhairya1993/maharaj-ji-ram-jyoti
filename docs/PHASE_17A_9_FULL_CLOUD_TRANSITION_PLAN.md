# PHASE 17A.9 — FULL CLOUD WEBSITE TRANSITION & PRODUCTION READINESS PLAN
## Maharaj Ji Ram Jyoti (`v1.0.0-rc.1`)

**Repository:** `F:\maharaj-ji-ram-jyoti` (`https://github.com/dhairya1993/maharaj-ji-ram-jyoti.git`)  
**Branch:** `supabase-mumbai-integration` (HEAD: `688ba929c7461926d6e2bc64f67ab88911f7d53e`)  
**Target Supabase Production Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`, PostgreSQL `17.12.0.002`)  
**Target Budget:** `₹0` (Vercel Hobby + Supabase Free Tier)  
**Audit Scope:** Strict read-only transition architecture and readiness audit (`0` code/config/DB/deployment changes executed).

---

## 1. Existing Architecture Overview

| Layer | Implemented Stack & Design |
| :--- | :--- |
| **Frontend & Rendering** | Next.js `16.5.1` (App Router, Turbopack), React `19`, static shell prerendering (`/`, `/offline`, `/robots.txt`, `/sitemap.xml`) + dynamic `/api/health`. Trilingual (`hi`, `en`, `gu`) UI in [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx). |
| **Authentication & Client DB** | `@supabase/supabase-js` with PKCE flow ([`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts)), recovery callback parser ([`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js)), explicit guest-import consent fingerprinting ([`lib/guest-import.js`](file:///f:/maharaj-ji-ram-jyoti/lib/guest-import.js)), and aggregate public client ([`lib/supabase-public.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-public.ts)). |
| **Database & Security** | Supabase PostgreSQL `17.12` (`9` public tables with RLS enabled, `11` policies, `13` `SECURITY DEFINER` RPCs pinned with `search_path = public, pg_temp`, JWT `app_metadata.role = 'admin'` moderation gates, auth trigger `on_auth_user_created_ram_jyoti`). |
| **Offline & Backup Layer** | Signed-in offline queue (`mrj-offline-jaap-queue-v1` tagged by `userId` + idempotent `request_id`, bounded at `500` items), Service Worker shell cache `v5` ([`public/sw.js`](file:///f:/maharaj-ji-ram-jyoti/public/sw.js)), authenticated personal backup `MRJ-PERSONAL-BACKUP-V1` ([`lib/personal-backup.js`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js)), and archive CLI `MRJBKUP1` ([`lib/backup-crypto.js`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js)). |
| **Security Headers & Errors** | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, production `HSTS`, `Content-Security-Policy-Report-Only` ([`next.config.ts`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts), [`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js)), React error boundaries ([`app/error.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/error.tsx), [`app/global-error.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/global-error.tsx)), and SQL/stack error sanitizer ([`lib/error-safety.js`](file:///f:/maharaj-ji-ram-jyoti/lib/error-safety.js)). |

---

## 2. Current Soft-Launch Restrictions (`NEXT_PUBLIC_SOFT_LAUNCH=true`)

Currently, the Vercel Preview deployment **`dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`** (`https://maharaj-ji-ram-jyoti-jq8qrmsbr-dhairyaparekhofficial.vercel.app`) builds from `688ba92` with `NEXT_PUBLIC_SOFT_LAUNCH=true` on Preview. When active, [`isSoftLaunchMode()`](file:///f:/maharaj-ji-ram-jyoti/lib/soft-launch.js#L9-L11) enforces complete cloud isolation:

| Disabled / Hidden Path | File & Location | Behavior Under `NEXT_PUBLIC_SOFT_LAUNCH=true` |
| :--- | :--- | :--- |
| Public Supabase Config | [`lib/soft-launch.js:36-56`](file:///f:/maharaj-ji-ram-jyoti/lib/soft-launch.js#L36-L56) | `resolvePublicSupabaseConfig()` returns `{ configured: false, url: '', anonKey: '' }` even if URL/key exist. |
| Browser Client Init | [`lib/supabase-browser.ts:145-168`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L145-L168) | `isSupabaseConfigured()` returns `false`; `getSupabaseBrowserClient()` returns `null`. |
| Auth & Recovery Modal | [`components/account-control.tsx:128-130,256`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L256) | Hides Email/Password form, Forgot Password, Recovery password update, and Google OAuth; displays `softLaunchSetup` notice. |
| Auth Init & Callbacks | [`components/ram-jyoti-app.tsx:144`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L144) | Skips `consumeOAuthCallbackAsync()`, `getValidSession()`, and recovery callback state. |
| Global Community Totals | [`lib/supabase-public.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-public.ts), [`ram-jyoti-app.tsx:262,617`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L262) | Zero RPC fetches; displays `t.globalSoftLaunch` card notice. |
| Cloud Sankalp & Ram Wall | [`components/phase-five-tools.tsx:71,208,226`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L71) | Skips `sankalp_plans`, `get_my_ram_wall_submissions`, and `get_approved_ram_wall`; hides personal data deletion button (`!session`) and shows `softLaunchSankalp` / `softLaunchWall`. |
| Admin Moderation Desk | [`components/phase-six-admin.tsx:49`](file:///f:/maharaj-ji-ram-jyoti/components/phase-six-admin.tsx#L49) | Disables `Check pending entries` button and shows `t.softLaunch`. |
| `/api/health` Readiness | [`lib/supabase-health.js:32-40`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js#L32-L40) | Skips Auth/PostgREST probes and returns `schemaStatus: 'not_configured'`. |
| CSP `connect-src` | [`lib/csp.js:17-18`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js#L17-L18) | Restricts `connect-src` to `'self'` alone, omitting Supabase origin. |

Setting `NEXT_PUBLIC_SOFT_LAUNCH=false` (alongside valid Mumbai `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`/`PUBLISHABLE_KEY`) re-enables **every** cloud path automatically without deleting any local devotional or backup functionality.

---

## 3. Complete Login & Authentication Implementation Status

Inspected [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js), [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), and live Mumbai `tbxnnhmkwtohcxlwhzza` `/auth/v1/settings`:

| Auth Capability | Code Status | Live Verification Status | Notes |
| :--- | :--- | :--- | :--- |
| **Email + Password Login (`signInWithEmail`)** | **Implemented** | **NOT TESTED** on `688ba92` *(Historical Phase 11.4 pass)* | Supports PKCE, `persistSession: true`, `autoRefreshToken: true`, trilingual labels. |
| **Email + Password Signup (`signUpWithEmail`)** | **Implemented** | **NOT TESTED** (`mailer_autoconfirm = false` live QA `BLOCKED`) | Shows `t.confirm` ("Check your email...") when email confirmation is required. Live `tbxnnhmkwtohcxlwhzza` `/auth/v1/settings` verified `disable_signup: false`, `email_enabled: true`, `mailer_autoconfirm: false`. |
| **Password Recovery Request (`requestPasswordReset`)** | **Implemented** | **BLOCKED** *(Inbox delivery untested)* | Uses `resetPasswordForEmail(email, { redirectTo: origin + pathname })` + non-enumerating `t.forgotSent` message. |
| **Password Recovery Callback & Update (`updateAccountPassword`)** | **Implemented** | **BLOCKED** *(Inbox callback untested)* | `parseAuthCallbackState` + `PASSWORD_RECOVERY` listener opens `Set a new password` modal, strips URL auth params via `replaceState`, validates `>= 8` chars & match (`validateRecoveryPassword`). |
| **Google OAuth (`beginGoogleSignIn`)** | **Feature-Flagged Off** | **PASS** *(Intentionally disabled)* | Live `/auth/v1/settings` confirms `google_enabled: false`; `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=false` hides button in UI. |
| **Password Visibility Toggle (`Show / Hide`)** | **MISSING (`FAIL` UX gap)** | — | `#auth-password`, `#auth-new-password`, and `#auth-confirm-password` hardcode `type="password"` with no toggle button (`Eye`/`EyeOff`). |
| **Form Semantics & Localized Placeholders** | **PARTIAL (`UX gap`)** | — | Uses `<button type="button" onClick={submit}>` instead of `<form onSubmit>` (Enter key does not submit), placeholders `"At least 8 characters"` / `"you@example.com"` are untranslated English, and modal lacks explicit focus-trap / initial-focus wiring. |

---

## 4. Full Cloud Feature Status Matrix

| Feature | Implementation & Architecture | Current Status (HEAD `688ba92`) |
| :--- | :--- | :--- |
| **Guest & Authenticated Jaap + 108 Mala / Jyoti** | [`lib/jaap.js`](file:///f:/maharaj-ji-ram-jyoti/lib/jaap.js), [`record_one_jaap(uuid)`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0001_jaap_foundation.sql#L81-L152), [`reset_current_mala()`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0003_authenticated_jaap_controls.sql#L5-L28) | Guest & Unit logic: **PASS**; Authenticated Cloud on `688ba92`: **NOT TESTED** *(Historical Phase 11.4 pass prior to Soft Launch & F-03 edits)* |
| **Offline Queue & Idempotent Reconnect Sync** | [`lib/offline-jaap.js`](file:///f:/maharaj-ji-ram-jyoti/lib/offline-jaap.js), `syncOfflineJaapQueue` ([`ram-jyoti-app.tsx:201-225`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L201-L225)) | Unit contract: **PASS**; Real-device HTTPS offline cutover: **NOT TESTED** / **BLOCKED** |
| **Guest-to-Account Snapshot Import** | [`lib/guest-import.js`](file:///f:/maharaj-ji-ram-jyoti/lib/guest-import.js), [`20261218201500_consolidate_guest_import_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql) | Cancel/Confirm/Fingerprint unit tests: **PASS**; Live UI sync on `688ba92`: **NOT TESTED** |
| **Global Statistics (`get_global_jaap_totals`)** | Aggregate-only SQL query ([`0002:141-155`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0002_global_community_and_guest_import.sql#L141-L155)), [`lib/supabase-public.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-public.ts) | Unit/SQL security: **PASS**; Live full-cloud Production toggle: **BLOCKED** |
| **Cloud 40-Day Sankalp & Moderated Ram Wall** | `start_my_sankalp`, `end_my_sankalp`, `submit_ram_wall_entry` (`10/hr` cap + `<>/cntrl` filter), `get_approved_ram_wall`, `get_my_ram_wall_submissions` | Unit/SQL parity: **PASS**; Live UI on `688ba92`: **NOT TESTED** |
| **Admin Moderation (`PhaseSixAdmin`)** | `get_pending_ram_wall_entries`, `moderate_ram_wall_entry` (`jwt app_metadata.role = 'admin'`) | SQL & UI contract (`42501`): **PASS**; Non-owner admin staging QA: **BLOCKED** |
| **Personal Data Deletion** | `delete_my_personal_seva_data()` deletes all 7 user tables (retains `auth.users`) + clears localStorage (`mrj-personal-data-deleted`) | SQL/UI contract: **PASS**; Note: full `auth.users` deletion requires future server-side Edge/Route Admin API or support workflow (`ACCEPTED RISK`) |
| **Encrypted Backup (`MRJ-PERSONAL-BACKUP-V1` & `MRJBKUP1`)** | [`lib/personal-backup.js`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js), [`lib/backup-crypto.js`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js), [`scripts/backup-archive.mjs`](file:///f:/maharaj-ji-ram-jyoti/scripts/backup-archive.mjs) | **`F-03` Fixed — PASS (`83/83` tests)** |
| **Bhakti Library, Journal, Daily Seva, Darshan, Hanuman, Audio** | Local-first React components (`phase-four`, `phase-seven`, `phase-eight`, `phase-nine`, `maharaj-darshan`, `hanuman-bhakti`) | Unit & Phase 17A.6 local UAT: **PASS** |
| **SEO, Accessibility, Error Boundaries & PWA** | `app/layout.tsx`, `sitemap.ts`, `robots.ts`, `error.tsx`, `global-error.tsx`, `not-found.tsx`, `public/sw.js` | Non-domain SEO/A11y/Errors: **PASS**; Domain SEO (`NEXT_PUBLIC_SITE_URL`): **BLOCKED**; CSP Enforcement: **ACCEPTED RISK (`Report-Only`)** |

---

## 5. Supabase Mumbai Readiness & Security Audit (`tbxnnhmkwtohcxlwhzza`)

Verified via **read-only** Supabase MCP catalog queries and `get_advisors` against `tbxnnhmkwtohcxlwhzza` (`ap-south-1`, PG `17.12.0.002`, status `ACTIVE_HEALTHY`):

1. **Migration Parity (`1` Pending Forward-Only Migration):**
   - Remote `supabase_migrations.schema_migrations` has **`9`** applied versions (`20261212144942` through `20261214183456`, including `fix_guest_import_jsonb_key_count` + `0009_fix_guest_import_date_regex`).
   - Local [`20261218201500_consolidate_guest_import_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql) is **NOT** yet applied remotely (`BLOCKED` pending staging & approval). While live Mumbai `import_guest_jaap_snapshot` already contains both fixes due to `0009`'s remote timestamp (`20261214183456`), applying `20261218201500` ensures clean CLI parity.
2. **Tables, RLS & Policies (`PASS`):**
   - All **`9/9`** public tables (`profiles`, `jaap_stats`, `jaap_events`, `daily_jaap_stats`, `mala_completions`, `guest_jaap_imports`, `sankalp_plans`, `sankalp_progress`, `ram_wall_submissions`) have `relrowsecurity = true` and **`11`** scoped `auth.uid() = user_id` policies (`3` on `profiles`, `1` select-only policy on each of the remaining `8` tables). Zero direct client write policies exist on Jaap/Sankalp/Wall tables.
3. **Functions, Search Path, Triggers & Grants (`PASS`):**
   - All **`13/13`** public functions are `SECURITY DEFINER` with `search_path = public, pg_temp` and `public_exec = false`.
   - `handle_new_ram_jyoti_user()` has `anon_exec = false, auth_exec = false` and is bound to `auth.users` trigger `on_auth_user_created_ram_jyoti`.
   - `anon_exec = true` exists **strictly** on public read-only functions `get_approved_ram_wall()` and `get_global_jaap_totals()`; all `10` mutation/private RPCs require `authenticated` (`auth.uid()` or `app_metadata.role = 'admin'`).
4. **Supabase Security Advisors (`get_advisors`):**
   - `anon_security_definer_function_executable` (`2` intentional public read RPCs) — **ACCEPTED RISK**.
   - `authenticated_security_definer_function_executable` (`12` intentional RPCs gated by `auth.uid()` / admin JWT check) — **ACCEPTED RISK**.
   - `auth_leaked_password_protection` (**WARN — Disabled**) — Requires Supabase **Pro** plan; unavailable at `₹0` Free tier.
5. **Vercel Production Env Warning (`BLOCKED` Verify Required):**
   - `vercel env ls` shows `Production` holds Supabase integration vars created `7d` ago (`POSTGRES_*`, `SUPABASE_*`, `NEXT_PUBLIC_SUPABASE_*`, created around `Dec 12/13`). Because both legacy Seoul (`yqxvprfutxmzjmixlqpm`) and Mumbai (`tbxnnhmkwtohcxlwhzza`) were created in that window, **confirm in Vercel Dashboard that Production `NEXT_PUBLIC_SUPABASE_URL` targets `tbxnnhmkwtohcxlwhzza`** (never `yqxvprfutxmzjmixlqpm`) before going live. Also confirm Vercel Production builds from `main` cleanly (`dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA` is currently `7d` old).

---

## 6. Free-Tier Operating Cost Assessment (`₹0` Target)

| Service / Resource | `₹0` Free Tier Allocation & Feasibility | Exact Free-Tier Ceiling & Operational Caveat |
| :--- | :--- | :--- |
| **Vercel Hobby (`₹0/mo`)** | **Feasible** (`PASS`) — Non-commercial spiritual/open-source project aligns with Hobby terms; `https://maharaj-ji-ram-jyoti.vercel.app` subdomain, SSL, CDN, and `100 GB` bandwidth / hobby compute included free. | Commercial monetization prohibited on Hobby. Preview deployments behind SSO protection stay private to team owner. |
| **Supabase Free (`₹0/mo`)** | **Feasible With Limits** (`ACCEPTED RISK` / `WARN`) — `500 MB` PostgreSQL DB, `5 GB` egress, `50,000 MAU`, `1 GB` File Storage (`0` buckets needed since images live in Git `public/images/`). | **1. Project Pause:** Free projects pause after **7 days of DB inactivity** (can delay `/api/health` or first visitor until unpaused manually). **2. `2/2` Slot Limit:** Org `Neem_Karoli_Baba` currently uses both slots (`tbxnnhmkwtohcxlwhzza` + `yqxvprfutxmzjmixlqpm`), blocking a dedicated cloud staging project without retiring Seoul or using a second free org. |
| **Email Confirmation & Password Reset (`₹0`)** | **HIGH CONSTRAINT (`WARN`)** — Supabase default built-in SMTP is free (`₹0`). | **Default Supabase Auth SMTP allows only ~2 emails/hour (and shared-sender deliverability/spam filtering risk).** Custom SMTP free tiers (e.g., Resend `100/day`, Brevo `300/day`) normally require DNS ownership of a custom domain! At strict `₹0` without buying a domain, multi-user signup/reset traffic can hit Supabase's default hourly email cap (`BLOCKED`/`WARN` until tested or custom SMTP configured). |
| **Domain Name (`NEXT_PUBLIC_SITE_URL`)** | **₹0 via `.vercel.app` (`PASS`)** — Use `https://maharaj-ji-ram-jyoti.vercel.app` at `₹0`. Custom `.in`/`.org`/`.com` domains cost ~`₹600–₹1,200/yr` (NOT free). | Using `maharaj-ji-ram-jyoti.vercel.app` unlocks canonical SEO, `sitemap.xml`, `robots.txt`, OG URLs, and Auth redirect URLs at `₹0`, but still leaves custom-domain SMTP DNS verification unavailable. |
| **Automated DB Backups, PITR & HIBP Password Protection** | **NOT AVAILABLE at `₹0`** | Automated daily backups, PITR, and Leaked Password Protection require **Supabase Pro (`$25/mo`, ~₹2,100/mo)**. Free workaround: periodic encrypted logical `pg_dump --schema=public` via [`scripts/backup-archive.mjs`](file:///f:/maharaj-ji-ram-jyoti/scripts/backup-archive.mjs) (`₹0`), accepting that managed `auth.users` hashes cannot be cold-restored without user password resets. |
| **Jaap Rate Limiting / DB Flood Protection** | **SQL Wall Cap Present (`10/hr`)** | `submit_ram_wall_entry` enforces `10/hr/user`. `record_one_jaap` enforces UUID idempotency (`unique(user_id, request_id)`) without per-minute rate throttling (`ACCEPTED RISK` against 500 MB cap for trusted community scale; server-side rate throttle can be added later if needed). |

---

## 7. Required UI / UX Improvements Before Full Cloud Release

1. **Password Visibility Toggle (`components/account-control.tsx`):** Add localized Show/Hide (`Eye` / `EyeOff`) buttons with accessible `aria-label` and `aria-pressed` on `#auth-password`, `#auth-new-password`, and `#auth-confirm-password`.
2. **HTML `<form>` Submission & Enter-Key Handling (`components/account-control.tsx`):** Wrap Sign in / Create account / Forgot password / Set new password inputs in `<form onSubmit={...}>` with `type="submit"` primary button so Enter submits cleanly and password managers detect forms properly.
3. **Full Localization & Accessibility Polish (`components/account-control.tsx`):** Translate `"At least 8 characters"` and `"you@example.com"` placeholders across `hi`/`gu`/`en`, move initial keyboard focus to `#auth-email` / `#auth-new-password` on open, and ensure `tabIndex` / Escape handling remains clean.
4. *(Optional `F-05` cleanup)* Ensure `restoreBackupFile` checks local guest `maharaj-ji-ram-jyoti-jaap-v1` storage accurately when signed in so users aren't prompted unnecessarily when local guest Jaap is `0`.

---

## 8. Production Blockers Summary

1. **Auth UI UX Gaps (Local):** Password visibility toggle + `<form>` submit + Hindi/Gujarati placeholders in [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx).
2. **Vercel Production Environment & Branch Alignment (`BLOCKED`):** Confirm Vercel `Production` env vars target Mumbai `tbxnnhmkwtohcxlwhzza` (not Seoul `yqxvprfutxmzjmixlqpm`), decide `NEXT_PUBLIC_SITE_URL` (`https://maharaj-ji-ram-jyoti.vercel.app` at `₹0` vs custom domain), ensure `NEXT_PUBLIC_SOFT_LAUNCH=false` on Production/full-cloud Preview, and merge/promote verified commits to `main` (currently `7d` behind `supabase-mumbai-integration`).
3. **Supabase Staging Capacity & Remote Migration Parity (`BLOCKED`):** `2/2` Free slots occupied (`yqxvprfutxmzjmixlqpm` legacy Seoul + `tbxnnhmkwtohcxlwhzza` Mumbai); forward-only [`20261218201500_consolidate_guest_import_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql) pending on Mumbai.
4. **Live Auth Email & Redirect Configuration (`BLOCKED`):** Set Supabase Auth **Site URL** + **Redirect URLs** to the chosen origin (`https://maharaj-ji-ram-jyoti.vercel.app/**`), test real inbox signup confirmation, password reset, and expired links with disposable non-owner QA accounts, and verify built-in SMTP limits vs user volume.
5. **Real-Device Full-Cloud PWA & Offline Sync QA (`NOT TESTED`):** Verify iOS Safari / Android Chrome HTTPS offline Jaap queuing + reconnect sync + two-user isolation on `688ba92+` full-cloud build.
6. **CSP Report-Only -> Enforced CSP (`ACCEPTED RISK` / Future Hardening):** Nonce `proxy.ts` migration + violation endpoint deferred cleanly without blocking initial cloud launch (`0` XSS sinks).

---

## 9. Exact Implementation Sequence (After Owner Approval)

1. **Step 1 — Local Auth UI Polish & Tests (Approved Local Code Pass):**
   - Add password visibility toggles (`Eye`/`EyeOff`), `<form onSubmit>`, and trilingual placeholders/a11y polish in [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) + styles in `app/globals.css` + contract assertions in [`tests/auth-contract.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/auth-contract.test.mjs).
   - Run full `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` (`NEXT_PUBLIC_SOFT_LAUNCH=false`).
2. **Step 2 — Clear Staging Slot & Sync Remote Migration (Approved Supabase Ops):**
   - Retire/pause unused Seoul `yqxvprfutxmzjmixlqpm` (or create staging org) -> provision isolated cloud staging -> apply `0001–20261218201500` -> apply forward-only `20261218201500_consolidate_guest_import_rpc.sql` cleanly onto Mumbai `tbxnnhmkwtohcxlwhzza` (with owner pre-migration encrypted dump).
3. **Step 3 — Full-Cloud Preview Validation (Non-Production):**
   - Temporarily set `NEXT_PUBLIC_SOFT_LAUNCH=false` + Mumbai URL/Publishable Key + Preview/Production origin URL on a **Full-Cloud Preview** build -> verify `/api/health` (`schemaStatus: "ready"`), real disposable-inbox signup/confirm/login/forgot-password/reset, guest import Cancel/Manual/Confirm, Sankalp, Ram Wall submit & non-admin reject, offline queue sync/isolation, and mobile viewports (`320px–1440px`). Delete disposable QA accounts cleanly afterward.
4. **Step 4 — Canonical URL, Auth Redirects & Git Promotion:**
   - Set `NEXT_PUBLIC_SITE_URL` (e.g. `https://maharaj-ji-ram-jyoti.vercel.app`), configure matching Supabase **Authentication -> URL Configuration** (`Site URL` & `Redirect URLs`), commit and push `supabase-mumbai-integration`, and merge to `main`.
5. **Step 5 — Production Deployment & Smoke Check:**
   - Verify Vercel `Production` env vars (`NEXT_PUBLIC_SOFT_LAUNCH=false`, Mumbai `tbxnnhmkwtohcxlwhzza` URL + Publishable Key, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=false`, `NEXT_PUBLIC_SITE_URL`), deploy Production, verify `/api/health` (`ready`), headers, `/sitemap.xml`, `/robots.txt`, and public global stats without touching owner records.

---

## 10. Explicit Approval Requirements Matrix

| Remote / Sensitive Operation | Requires Separate Owner Approval? | Exact Scope & Safeguard |
| :--- | :--- | :--- |
| Edit Auth UI (`components/account-control.tsx`, `app/globals.css`, tests) | **Yes** | Authorized local code phase; zero remote impact. |
| Pause/retire legacy Seoul `yqxvprfutxmzjmixlqpm` or create Staging project | **Yes** | Frees 1 of 2 Free slots cleanly without touching Mumbai data. |
| Execute `20261218201500_consolidate_guest_import_rpc.sql` on Mumbai `tbxnnhmkwtohcxlwhzza` | **Yes** | Forward-only RPC consolidation; take encrypted pre-migration dump first. |
| Update Supabase `Authentication -> URL Configuration` (`Site URL` & redirects) | **Yes** | Required for email confirmation & password reset callbacks on production origin. |
| Create & later clean up disposable non-owner QA accounts for email inbox QA | **Yes** | Never touch owner UUID `ee39763e-a89c-42ed-b323-0a65b9a7ad96`. |
| Commit, push `supabase-mumbai-integration`, and merge into `main` | **Yes** | Publishes reviewed full-cloud codebase + docs to GitHub. |
| Modify Vercel `Preview` / `Production` env vars (`NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_SITE_URL`, verify Mumbai Supabase link) & deploy Production | **Yes** | Switches live Vercel Production from `7d`-old baseline to verified full-cloud Mumbai release. |

---

## 11. Final Recommendation

- **Transition Verdict:** **Technically Ready to Plan & Implement (`READY FOR OWNER-APPROVED TRANSITION EXECUTION`)**, currently **`BLOCKED` for Production Launch** until Steps 1–5 above complete cleanly.
- **Recommended First Execution Step (Upon Your Approval):** Authorize **Step 1 (Local Auth UI Polish)** alongside confirming your canonical origin choice (`https://maharaj-ji-ram-jyoti.vercel.app` for strict **`₹0`** budget vs. a custom domain) and approving how you want to free/provision a Supabase staging slot (`yqxvprfutxmzjmixlqpm` vs. alternate org) so real inbox Auth + full-cloud Preview QA can verify every cloud workflow end-to-end safely before promoting Production.

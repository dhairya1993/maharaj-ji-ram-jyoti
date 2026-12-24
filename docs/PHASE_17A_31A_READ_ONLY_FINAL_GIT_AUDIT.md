# Phase 17A.31A — Read-Only Final Git & Secret Audit (Stage A)

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration` (tracks `origin/supabase-mumbai-integration`)  
**Local HEAD:** `921571fa420180162d7b5baabd4b8b0b19e4a954`  
**Production Baseline (`origin/main`):** `729f094034d493fb68740dbf99ab4c84c60caf34` (`Initial commit`)  
**Selected Auth Architecture:** Hybrid Option B — Google OAuth (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`) + Local Guest Jaap (`localStorage`)  
**Authorized Scope:** **Stage A ONLY** (strictly read-only Git, secret, `.gitignore`, and compatibility inspection).  
**Date:** 2026-12-24  

> **Safety Compliance Confirmation:** Zero existing files were modified, staged, committed, pushed, merged, reset, stashed, or deleted. `.env.local`, `.vercel/`, Vercel settings, Supabase settings, and Mumbai data remain untouched. Zero secret values were printed or recorded.

---

## 1. Git Status & Branch Comparison

- **Current branch:** `supabase-mumbai-integration` (`ahead` of `origin/main` by `5` commits: `2eedcf2`, `3418112`, `db55445`, `688ba92`, `921571f`; synchronized cleanly at `921571f` with `origin/supabase-mumbai-integration`).
- **Git staging index (`git diff --cached --name-only`):** **`NONE`** (nothing staged).
- **Working-tree count before authoring this report:** **`35` entries** (`16` modified tracked files + `19` untracked files; `36` after creating `docs/PHASE_17A_31A_READ_ONLY_FINAL_GIT_AUDIT.md`).
- **Tracked diff volume:** `16` files modified (`+527` / `-63` lines).

---

## 2. Modified & Untracked File Inventory

### 2.1 Modified Tracked Files (`16`)

| File | Category | Delta (`+/-`) | Summary of Change Since `921571f` |
| :--- | :--- | :---: | :--- |
| [`.env.example`](file:///f:/maharaj-ji-ram-jyoti/.env.example) | Config Template | `+6 / -0` | Added empty placeholders `NEXT_PUBLIC_TURNSTILE_SITE_KEY=` and `NEXT_PUBLIC_ENFORCE_CSP=false`. |
| [`app/globals.css`](file:///f:/maharaj-ji-ram-jyoti/app/globals.css) | UI Styling | `+1 / -1` | Added `.auth-captcha` layout styling. |
| [`app/layout.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx) | SEO / Metadata | `+2 / -2` | Uses `resolveConfiguredSiteUrl()` for Vercel Production origin fallback while keeping Preview `null`. |
| [`app/robots.ts`](file:///f:/maharaj-ji-ram-jyoti/app/robots.ts) | SEO | `+2 / -2` | Uses `resolveConfiguredSiteUrl()` for Production `Sitemap:` declaration (`Disallow: /` on Preview). |
| [`app/sitemap.ts`](file:///f:/maharaj-ji-ram-jyoti/app/sitemap.ts) | SEO | `+2 / -2` | Uses `resolveConfiguredSiteUrl()` for Production canonical route entry (`[]` on Preview). |
| [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) | Auth UI | `+142 / -9` | Env-gated Cloudflare Turnstile support, widget reset hygiene, `useCallback` lint fix (`0` warnings). |
| [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx) | Privacy / Seva UI | `+4 / -4` | Multilingual (EN/HI/GU) `delete_my_personal_seva_data()` scope disclosure (deletes seva/device cache; keeps login account). |
| [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx) | Core App / Sync | `+31 / -8` | `anonBootstrapDisabledRef` + Turnstile check preventing `/auth/v1/signup` spam; offline `chant()` uses `stateRef.current`. |
| [`docs/SUPABASE_SETUP.md`](file:///f:/maharaj-ji-ram-jyoti/docs/SUPABASE_SETUP.md) | Documentation | `+30 / -0` | Added Section 11: exact `12`-row local-to-Mumbai migration version mapping + `supabase db push` guard + Turnstile/CSP notes. |
| [`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js) | Auth Helpers | `+61 / -0` | Added `getTurnstileSiteKey()`, `isTurnstileEnabled()`, `buildAuthCaptchaOptions()`, `resolveAuthRedirectUrl()`. |
| [`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js) | Security Headers | `+43 / -5` | Dynamic Turnstile origin allowance when configured; `shouldEnforceCsp()` / `getCspHeaderName()` defaulting to Report-Only. |
| [`lib/site-url.js`](file:///f:/maharaj-ji-ram-jyoti/lib/site-url.js) | SEO Helper | `+22 / -0` | Added `resolveConfiguredSiteUrl()` supporting `VERCEL_PROJECT_PRODUCTION_URL` fallback on `VERCEL_ENV === 'production'`. |
| [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) | Supabase Client | `+41 / -12` | Wired `emailRedirectTo` in `signUpWithEmail()`, unified redirect URL resolution, optional `captchaToken` parameters. |
| [`lib/supabase-health.js`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js) | Health Check | `+63 / -12` | Phase 17A.18 strict schema validation across dual-mode Cloud Jaap tables and RPCs. |
| [`next.config.ts`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts) | Next Config | `+6 / -2` | Conditional `shouldEnforceCsp()` header switching (`Content-Security-Policy-Report-Only` by default). |
| [`tests/supabase-health.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/supabase-health.test.mjs) | Automated Test | `+71 / -4` | Tests for strict schema/RPC health verification. |

### 2.2 Untracked Files (`19` prior to this report + `1` Stage A report = `20`)

- **Database Migration (`1`):**
  - [`supabase/migrations/20261222181500_optimize_rls_initplan.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261222181500_optimize_rls_initplan.sql) *(SQL already applied on Mumbai under version `20261223173753`)*
- **Automated Tests (`2`):**
  - [`tests/security-boundaries.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/security-boundaries.test.mjs)
  - [`tests/phase-17a-29-remediation.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/phase-17a-29-remediation.test.mjs)
- **Phase Audit & Operational Documentation (`17` including this file):**
  - `docs/PHASE_17A_17_MUMBAI_CLOUD_READINESS_AUDIT_REPORT.md` through `docs/PHASE_17A_30_1_AUTH_DECISION_AND_RELEASE_PLAN.md` (`16` reports) + `docs/PHASE_17A_31A_READ_ONLY_FINAL_GIT_AUDIT.md` (`1`).

---

## 3. Non-Disclosing Secret Scan & `.gitignore` Audit

### 3.1 Secret Scan Findings (Zero Values Disclosed)
Scanned all **`35` candidate-delta files** and all **tracked files in Git (`git ls-files`)** for private keys, JWT tokens, credentialed PostgreSQL URIs, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWT_SECRET`, `POSTGRES_PASSWORD`, `DB_DIRECT_URL`, `MRJ_BACKUP_PASSPHRASE`, `sb_publishable_`/`sb_secret_`, and third-party API token prefixes.

- **Real Secrets / Credentials Found:** **`0`** (PASS).
- **Redacted Pattern Matches Classified (All Benign Test Fixtures / Masked Templates / Localhost Dev Strings):**

| File Path | Line(s) | Matched Category / Variable | Classification |
| :--- | :--- | :--- | :--- |
| `tests/security-boundaries.test.mjs` | `213` | `SupabaseJWT` (dummy unit-test string testing `toSafeUserError()` redaction) | Safe synthetic test fixture |
| `tests/soft-launch.test.mjs` | `30, 43, 51, 147, 154, 169, 178` | `PublishableOrAnonKeyValue` (dummy placeholder key in soft-launch unit tests) | Safe synthetic test fixture |
| `docs/PHASE_17A_19_*.md`, `20_STEP_2A_*.md`, `20_STEP_2B_*.md` | `99-100`, `41-42`, `44, 47, 51` | `PostgresConnectionURI` / `SecretKeyAssignment` (`DB_DIRECT_URL`, `MRJ_BACKUP_PASSPHRASE`) | Masked documentation placeholders only (`[YOUR-DATABASE-PASSWORD]`, `<YOUR_24_PLUS_CHAR_PASSPHRASE>`) |
| `docs/PHASE_17A_25_*.md`, `docs/PHASE_17B_*.md` | `6, 32, 34` & `24` | `PostgresConnectionURI` | Local ephemeral Docker loopback URI (`127.0.0.1:54322`) |
| `docs/PHASE_17A_3_*.md`, `docs/PHASE_17A_7_*.md` | `22`, `36` | `ServiceRoleAssignment` | Empty template reference (`SUPABASE_SERVICE_ROLE_KEY=`) |
| `docs/PHASE_17A_20_STEP_2_*.md`, `docs/PHASE_17A_25_*.md` | `17`, `32` | `GenericProviderToken` | Substring false positive inside English words (`P_RE_BACKUP`, `BEFO_RE_=3925`) |
| `.env.example` | `18` | `SUPABASE_SERVICE_ROLE_KEY` | Empty placeholder (`SUPABASE_SERVICE_ROLE_KEY=`) |
| `.env.local` *(untracked, ignored)* | *Not scanned/printed* | Local dev variables present (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `VERCEL_OIDC_TOKEN`) | Ignored by `.gitignore` (`!! .env.local`) — **excluded from Git** |

### 3.2 `.gitignore` Coverage Assessment ([`.gitignore`](file:///f:/maharaj-ji-ram-jyoti/.gitignore))
- **Properly Ignored (`PASS`):** `node_modules`, `.next`, `out`, `.env`, `.env.local`, `.env.*.local`, `.env.production`, `.env.staging` (`!.env.example` and `!.env.*.example` explicitly allowed), `.vercel`, `coverage`, `*.log`, `*.tsbuildinfo`, `supabase/.temp/`.
- **Minor Hardening Note (`WARNING` — non-blocking for Stage B):** `.gitignore` does not explicitly list `*.mrjbkup`, `*.mrjbkup.sha256`, `*.dump`, `*.age`, `.env.development` (without `.local`), or `scratch/`. Verified today via `git status --ignored -s`: zero backup/dump/age files or scratch credentials exist anywhere inside `F:\maharaj-ji-ram-jyoti` (`scratch/` is empty, encrypted backups reside externally under `C:\Users\Dhairya\mrj-backups`).

---

## 4. Compatibility Review: Hybrid Option B (`Google OAuth` + Local Guest Jaap)

### 4.1 Code-Level Verification (Inspection Only, Zero Edits)
1. **Local Guest Jaap Persistence ([components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx)):**
   - Verified `ensureGuestCloudSession()` (`lines 769-774`) skips silent anonymous sign-ins cleanly once `anonBootstrapDisabledRef` detects `external.anonymous_users = false` (current Mumbai state) or if Turnstile is active.
   - Guest chanting falls through to `addOneJaap(stateRef.current)` (`108` Mala = `1` Digital Jyoti, IST daily counts), persisted in `localStorage` under `STORAGE_KEY = 'maharaj-ji-ram-jyoti-jaap-v1'` (`lines 382-386`).
2. **Google OAuth Flow ([components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts)):**
   - Clicking **"Continue with Google"** (`account-control.tsx:617`) invokes `await onBeforeAuthSwitch?.()` -> `captureGuestTransferBeforeAuthSwitch()`, persisting guest counts in `PENDING_GUEST_TRANSFER_KEY = 'mrj-pending-guest-transfer-v1'` before redirecting via `beginGoogleSignIn()` (`PKCE` flow, `redirectTo` from `getBrowserAuthRedirectUrl()`).
   - **No code conflicts exist** between Google OAuth (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`) and Local Guest Jaap or Cloud Jaap/Sankalp/Wall/Admin.
3. **Guest-to-Registered Account Transfer Upon Google OAuth Return ([components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [lib/guest-import.js](file:///f:/maharaj-ji-ram-jyoti/lib/guest-import.js)):**
   - After returning from Google OAuth (`?code=...`), `initialize()` exchanges the PKCE code (`consumeOAuthCallbackAsync()`), cleans URL params (`window.history.replaceState`), and calls `activateAccount(currentSession, guestState, 'session_restore')` (`line 366`).
   - Inside `resolveGuestTransferConflict()` (`lib/guest-import.js:122-124, 221-235`), `trigger === 'session_restore'` returns `'manual_only'` / `'conflict_manual'`: **zero silent overwrites or automatic merges happen**. Instead, `pendingGuestImport` / `pendingTransfer` remain safely staged in state + `localStorage`, and the Jaap card displays **"Import X saved guest Jaap"** (`ram-jyoti-app.tsx:1287-1293`) which opens the 3-choice Transfer Conflict Modal (`Combine both` / `Keep account only` / `Decide later`) wired to `transfer_guest_jaap_to_account`.
   - *(UX Observation — non-breaking):* Because OAuth is a full-page redirect rather than an inline email/password promise, the user sees the inline **"Import X saved guest Jaap"** button on the Jaap card upon return rather than the modal auto-popping on mount. Safe and functional as-is; can optionally be enhanced later if auto-open on fresh OAuth login is desired.

### 4.2 Necessity of Email-Auth UI Toggle (`NEXT_PUBLIC_ENABLE_EMAIL_AUTH`) Before Public Launch
- **Inspecting [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) (`lines 616-679`):** Even when `googleOAuthEnabled === true`, `AccountControl` **unconditionally renders** the `OR` divider, Email + Password form (`Sign in` / `Create account`), `Forgot password?` button, and `New here? Create an account` toggle.
- **Assessment (`RECOMMENDED BEFORE PUBLIC LAUNCH`):** Under **Hybrid Option B** without Option C custom SMTP, public visitors clicking `Create account` or `Forgot password?` will hit Supabase built-in SMTP errors (`email_address_not_authorized`). Adding a clean env-gated flag (e.g., `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, defaulting/set to `false` when launching Google-only) before **Production launch (Stage F)** — or even before Preview QA if desired — prevents confusing public email failures while preserving all Email+Password and Recovery code for future Option C adoption.

---

## 5. Proposed Commit Manifest (Without Staging or Committing)

### Commit 1 — Core Release Candidate, Health Checks, RLS Migration & Tests
Explicit paths to include (`git add -- <paths>` — **never `git add -A`**):
- Source & config (`14`):
  - `.env.example`, `app/globals.css`, `app/layout.tsx`, `app/robots.ts`, `app/sitemap.ts`, `components/account-control.tsx`, `components/phase-five-tools.tsx`, `components/ram-jyoti-app.tsx`, `lib/auth-recovery.js`, `lib/csp.js`, `lib/site-url.js`, `lib/supabase-browser.ts`, `lib/supabase-health.js`, `next.config.ts`
- Applied migration record (`1`):
  - `supabase/migrations/20261222181500_optimize_rls_initplan.sql`
- Tests (`3`):
  - `tests/supabase-health.test.mjs`, `tests/security-boundaries.test.mjs`, `tests/phase-17a-29-remediation.test.mjs`

**Suggested commit message:** `feat(release): complete pre-launch cloud Jaap, auth redirect, Turnstile, CSP, and SEO readiness`

### Commit 2 — Operational Setup & Phase 17A Audit Documentation (`18` files)
- `docs/SUPABASE_SETUP.md` (Section 11 migration history mapping)
- `docs/PHASE_17A_17_MUMBAI_CLOUD_READINESS_AUDIT_REPORT.md` through `docs/PHASE_17A_31A_READ_ONLY_FINAL_GIT_AUDIT.md` (`17` Phase 17A reports; matching prior committed `PHASE_17A_3`..`16E` convention on this branch — optional to omit if user prefers compact docs history).

**Suggested commit message:** `docs(audit): record Phase 17A release readiness, migration mapping, and Stage A audit reports`

### Files Explicitly Excluded (Never Commit)
- `.env.local` (live local URL/keys & `VERCEL_OIDC_TOKEN`)
- `.vercel/` (Vercel workspace binding)
- `.next/`, `node_modules/`, `coverage/`, `*.tsbuildinfo`, `supabase/.temp/`
- Any external backups in `C:\Users\Dhairya\mrj-backups`

---

## 6. Remaining Risks & Blockers Before Live Launch

1. **Optional Email-Auth UI Gating (`AccountControl`):** Email signup/forgot-password forms stay visible alongside Google OAuth unless gated behind an explicit `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` env flag prior to public Production launch.
2. **External Google OAuth & Redirect Configuration (Stage D):** `external.google` is still `false` on Mumbai (`tbxnnhmkwtohcxlwhzza`), requiring Google Cloud OAuth 2.0 client setup + Supabase URL allowlist configuration.
3. **Preview Protection & Missing Preview Env Vars (Stage C):** Preview `1ya5f6zbd` is login-locked and pinned to `NEXT_PUBLIC_SOFT_LAUNCH`, preventing Cloud QA until updated with approval.
4. **Remote Backup/Restore Exclusion in Git Ignore:** Minor `.gitignore` addition for `*.mrjbkup`, `*.dump`, `*.age`, `scratch/` can be included later if desired (zero files affected currently).
5. **Production Drift (`main` `729f094`):** Production remains 12 days behind until Stage E Cloud QA passes and Stage F release approval is granted.

---

## 7. Exact Approval Needed for Stage B

Stage A audit is complete and clean (`0` secret leaks, `0` staged files). Before proceeding to **Stage B**, please reply with:

1. **Stage B Git Approval:**  
   *"I approve committing Commit 1 (core release candidate, migration `20261222181500`, and tests) and Commit 2 (docs & Phase 17A reports) on branch `supabase-mumbai-integration` and pushing to `origin/supabase-mumbai-integration` (do not touch `main`)."*
2. *(Optional Pre-Commit Polish Question)* Also state whether you want `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` UI gating added locally (so Email Signup/Reset controls hide cleanly under Option B until custom SMTP is configured) **before** committing Stage B, OR prefer keeping Stage B strictly as audited now and adding that flag later before Stage F.

# Phase 17A.29 — Core Cloud Jaap, Auth & Security Local Remediation Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration`  
**Audit Baseline:** `docs/PHASE_17A_28_FULL_WEBSITE_COMPLETION_AUDIT.md`  
**Supabase Target:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`, Mumbai — untouched in this phase)  
**Production URL:** `https://maharaj-ji-ram-jyoti.vercel.app` (untouched in this phase)  
**Date:** 2026-12-23  
**Execution Boundary:** Local code, local tests, and local documentation changes only. Zero commits, pushes, merges, deployments, remote SQL, Auth config changes, or Vercel changes were performed. All pre-existing uncommitted work (`lib/supabase-health.js`, `tests/supabase-health.test.mjs`, `supabase/migrations/20261222181500_optimize_rls_initplan.sql`, `tests/security-boundaries.test.mjs`, `docs/PHASE_17A_*.md`) was preserved.

---

## 1. Files Modified & Added

### Modified Local Files
1. [lib/auth-recovery.js](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js) — Added `getTurnstileSiteKey()`, `isTurnstileEnabled()`, `buildAuthCaptchaOptions()`, and origin-safe `resolveAuthRedirectUrl()`.
2. [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) — Wired `emailRedirectTo` into `signUpWithEmail()`, unified `getBrowserAuthRedirectUrl()` across signup/reset/OAuth, added optional `captchaToken` support across `signInWithEmail()`, `signUpWithEmail()`, `requestPasswordReset()`, and `signInAsGuestAnonymously()`, and exported `getTurnstileSiteKey` / `isTurnstileEnabled`.
3. [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) — Added env-gated, zero-dependency Cloudflare Turnstile explicit widget loading, localized validation/error copy (EN/HI/GU), token resets on submit/mode switch/modal close, and `useCallback` hook hygiene (0 lint warnings).
4. [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx) — Guarded `ensureGuestCloudSession()` against repeated `/auth/v1/signup` calls when the server reports anonymous sign-ins disabled (`anonBootstrapDisabledRef`) or when Turnstile requires interactive challenge; aligned offline `chant()` fallback to use `stateRef.current` with consistent haptic/audio feedback.
5. [components/phase-five-tools.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx) — Updated EN/HI/GU UI copy and confirmation prompts for `delete_my_personal_seva_data()` to explicitly disclose cloud/device seva removal scope and retention of the login account/profile.
6. [lib/csp.js](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js) — Added `TURNSTILE_CSP_ORIGIN`, dynamic inclusion of `https://challenges.cloudflare.com` in `script-src`, `connect-src`, and `frame-src` only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is configured (and not soft-launch), and `shouldEnforceCsp()` / `getCspHeaderName()` defaulting strictly to `Content-Security-Policy-Report-Only`.
7. [next.config.ts](file:///f:/maharaj-ji-ram-jyoti/next.config.ts) — Wired conditional `shouldEnforceCsp()` header key switching (keeps `Content-Security-Policy-Report-Only` active until `NEXT_PUBLIC_ENFORCE_CSP=true`).
8. [lib/site-url.js](file:///f:/maharaj-ji-ram-jyoti/lib/site-url.js), [app/layout.tsx](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx), [app/robots.ts](file:///f:/maharaj-ji-ram-jyoti/app/robots.ts), [app/sitemap.ts](file:///f:/maharaj-ji-ram-jyoti/app/sitemap.ts) — Added `resolveConfiguredSiteUrl()` so explicit `NEXT_PUBLIC_SITE_URL` wins and Vercel Production builds can safely fall back to `VERCEL_PROJECT_PRODUCTION_URL` while Preview deployments remain excluded.
9. [app/globals.css](file:///f:/maharaj-ji-ram-jyoti/app/globals.css) — Added responsive `.auth-captcha` layout styling for optional Turnstile rendering.
10. [.env.example](file:///f:/maharaj-ji-ram-jyoti/.env.example) — Added `NEXT_PUBLIC_TURNSTILE_SITE_KEY=` and `NEXT_PUBLIC_ENFORCE_CSP=false` placeholders (no secrets).
11. [docs/SUPABASE_SETUP.md](file:///f:/maharaj-ji-ram-jyoti/docs/SUPABASE_SETUP.md) — Added Section 11 mapping all `12` local migration filenames to live Mumbai `schema_migrations.version` IDs, warning against running `supabase db push` or creating duplicate migrations, and documenting `NEXT_PUBLIC_SITE_URL`, Turnstile, and CSP rollout order.

### New Test File Added
12. [tests/phase-17a-29-remediation.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/phase-17a-29-remediation.test.mjs) — `6` targeted test suites covering Priorities 1–4 & 6.

---

## 2. Feature Remediation & Honest Live Readiness Status

Status rules followed strictly: features depending on undeployed code, remote Supabase Auth settings, live E2E browser testing, or custom domain SMTP are **never** marked `PASS` merely because local code exists.

| Feature / Scope | Status | Verification Basis & Exact Gap |
| :--- | :--- | :--- |
| Local Jaap Counter, `108` Mala = `1` Jyoti, IST Daily History | **PASS** | Pure logic + React handler verified across unit suite (`110/110`) and active local/Production loop. |
| Offline Queue Compact Batching, Sealing & Safe `stateRef` Fallback | **BLOCKED** | Implemented & unit-tested locally (`lib/offline-jaap.js`, `components/ram-jyoti-app.tsx`); live Production still serves stale `729f094` until deployment approval. |
| Registered Cloud Jaap Persistence (`record_jaap_batch`, `jaap_sync_batches`) & Cross-Device Recovery | **BLOCKED** | Mumbai DB schema & local client verified (`110/110`), but live Production deployment and public email signup/delivery remain blocked (`mailer_autoconfirm=false` + Supabase built-in SMTP limits). |
| Guest Cloud Mode (`signInAnonymously`) & Client Retry Suppression | **BLOCKED** | Local client stops repeating failed requests (`anonBootstrapDisabledRef`, Turnstile skip) cleanly; remote Mumbai `/auth/v1/settings` still has `external.anonymous_users: false` and needs Turnstile enabled first. |
| Email Signup Confirmation Redirect (`emailRedirectTo`) & Password Reset Redirect | **BLOCKED** | Redirect construction fixed & unit-tested in `lib/auth-recovery.js` + `lib/supabase-browser.ts`; live public email delivery still fails on Supabase Free built-in SMTP without a custom domain (`~₹500–₹1,000/yr`) + Brevo/Resend SMTP. |
| Login / Logout & Session Persistence | **NOT TESTED** | Code preserved intact (`PKCE`, `persistSession`, `autoRefreshToken`), not interactively tested against live Vercel Staging/Production in this local phase. |
| Guest-to-Registered Transfer (`merge`, `keep_account`, `later`) | **BLOCKED** | Conflict modal + durable idempotency verified in local unit/simulation tests; live Production still runs `729f094` and lacks public/anonymous auth. |
| Optional Env-Gated Cloudflare Turnstile (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) | **BLOCKED** | Client widget, CSP allowance, and `captchaToken` wiring implemented & unit-tested locally; remains inactive until `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is provisioned and Turnstile secret is enabled in Supabase Auth Dashboard. |
| `delete_my_personal_seva_data()` UI Scope Disclosure | **PASS** *(Local Copy)* / **BLOCKED** *(Live Prod)* | Clear EN/HI/GU disclosure verified in UI + unit tests locally (seva/device removal vs retained auth account/profile); awaits deployment to live Production. Note: legacy `sankalp_progress` cleanup awaits an approved DB maintenance window if ever used. |
| Admin Authorization, Input Validation, Error Safety & Public API Data Minimization | **PASS** | Preserved intact (`app_metadata.role = 'admin'`, `toSafeUserError`, aggregate-only `get_global_jaap_totals`, minimal `/api/health`); verified in `security-boundaries.test.mjs` and `supabase-health.test.mjs`. |
| `NEXT_PUBLIC_SITE_URL` Production Fallback, `/robots.txt`, `/sitemap.xml` | **BLOCKED** | `resolveConfiguredSiteUrl()` tested locally for Vercel Production fallback + Preview exclusion; Vercel Production still runs Dec 13 `main` (`729f094`) without these updates. |
| CSP + Turnstile Header Configuration (`Content-Security-Policy-Report-Only`) | **BLOCKED** | `buildReportOnlyCsp` tested cleanly locally with & without Turnstile; live Production currently sends no CSP header until deployed, and strict `Content-Security-Policy` enforcement (`NEXT_PUBLIC_ENFORCE_CSP=true`) remains intentionally off until staging shows zero violations. |
| Migration Mapping (`0001`–`0009` + 3 MCP-timestamped migrations) | **PASS** | Exact 12-row mapping from `supabase_migrations.schema_migrations` (`list_migrations`) documented in `docs/SUPABASE_SETUP.md`; zero duplicate migrations created; `supabase db push` blocked/avoided cleanly. |

---

## 3. Targeted Tests Added

Added [tests/phase-17a-29-remediation.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/phase-17a-29-remediation.test.mjs) with `6` test cases:
1. Guest/registered `108` Mala = `1` Digital Diya invariant, compact offline queue batching, sealed batch immutability, `jaap_sync_batches` durable PK verification, and `anonBootstrapDisabledRef` contract.
2. Guest-to-registered transfer (`computeMergedJaapPreview`, `resolveGuestTransferConflict` for `conflict_prompt` vs dismissed `conflict_manual` across combine / keep-account / decide-later workflows).
3. Auth redirect origin safety (`resolveAuthRedirectUrl`) and client wiring of `emailRedirectTo` in `signUpWithEmail` plus `redirectTo` in `requestPasswordReset` / `beginGoogleSignIn`.
4. Optional Turnstile env gating (`getTurnstileSiteKey`, `isTurnstileEnabled`, `buildAuthCaptchaOptions`), `.env.example` placeholder, `captchaToken` client signatures, and UI Turnstile widget load/reset hooks.
5. CSP policy generation with & without Turnstile (`https://challenges.cloudflare.com`), zero `unsafe-eval`/`*`, Report-Only default via `shouldEnforceCsp()`, and `resolveConfiguredSiteUrl()` Production fallback vs Preview `null`.
6. Multilingual deletion-scope disclosure assertions (`delete_my_personal_seva_data()` in EN/HI/GU).

---

## 4. Verification Results (Post-Final Edit)

| Check Command | Scope | Result | Notes |
|---|---|---|---|
| `npm test` | `node --test tests/*.test.mjs` | **110/110 PASS** | `0` failed, `0` cancelled, `0` skipped (~2.87s). Includes `6` new Phase 17A.29 tests. |
| `npm run typecheck` | `tsc --noEmit` | **PASS** | `0` TypeScript errors. |
| `npm run lint` | `eslint .` | **PASS** | `0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings (`0` warnings in modified files). |
| `npm run build` | `next build` (Next.js 16.5.1) | **PASS** | Compiled cleanly; routes built: `/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml`. |

---

## 5. Remaining Blockers

1. **Production Code Drift:** `https://maharaj-ji-ram-jyoti.vercel.app` still serves `origin/main` (`729f094`, Dec 13). All Phase 12–17A.29 work sits on `supabase-mumbai-integration` + local working tree.
2. **Public Email Delivery:** `mailer_autoconfirm=false` with Supabase built-in SMTP blocks non-team public signups and password reset emails (`email_address_not_authorized`).
3. **Cloud Staging Accessibility:** Vercel Preview (`1ya5f6zbd`) is login-locked by Vercel Deployment Protection and pinned to `NEXT_PUBLIC_SOFT_LAUNCH`.
4. **Live Anonymous Auth & Bot Guard:** `external.anonymous_users` is `false` on Mumbai, waiting on Turnstile keys + approval before remote activation.
5. **Enforced CSP & Live E2E Verification:** Report-Only CSP has not been tested against deployed production/staging traffic yet.

---

## 6. Features Requiring Remote Supabase Configuration (With User Approval)

- **Authentication -> URL Configuration:** Confirm canonical Site URL (`https://maharaj-ji-ram-jyoti.vercel.app` or final custom domain) and allowed Redirect URLs (`https://<domain>/**`).
- **Authentication -> Attack Protection (Turnstile):** Configure Cloudflare Turnstile secret key in Supabase Dashboard once site key is created.
- **Authentication -> Providers (Anonymous Sign-ins):** Enable `external.anonymous_users = true` **only after** Turnstile CAPTCHA is active.
- **Authentication -> SMTP / Email Hook:** Configure verified custom SMTP (e.g., Brevo/Resend) if public email signup confirmation & password reset are desired, OR obtain explicit product decision on Google OAuth (`external.google = true`, zero-domain-cost alternative).
- *(Optional DB hygiene)* Include `DELETE FROM public.sankalp_progress WHERE user_id = auth.uid()` in a future reviewed migration if legacy `sankalp_progress` rows exist.

---

## 7. Features Requiring Vercel Configuration (With User Approval)

- Set `NEXT_PUBLIC_SITE_URL` in **Vercel Production** (fallback `VERCEL_PROJECT_PRODUCTION_URL` helps automatically on Vercel Production builds, but explicit `NEXT_PUBLIC_SITE_URL` remains best practice for custom domains and metadata parity).
- Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in **Vercel Production / Preview** once provisioned in Cloudflare Turnstile.
- Configure an accessible **Cloud Staging Preview** (removing `NEXT_PUBLIC_SOFT_LAUNCH=true`, adding Supabase env vars / isolated test strategy) so E2E verification runs before Production merge.
- Merge approved `supabase-mumbai-integration` -> `main` and promote to Production; after verifying zero console CSP Report-Only violations, optionally set `NEXT_PUBLIC_ENFORCE_CSP=true`.

---

## 8. Features Requiring Paid Infrastructure

- **Public Email Signup Confirmation & Forgot-Password Delivery via Brevo/Resend SMTP:** Requires a verified **custom sending domain** (`~₹500–₹1,000/year`; Brevo/Resend free tiers themselves are `₹0/mo`, as are Cloudflare DNS/Turnstile Free and Vercel Hobby). Impossible reliably on `*.vercel.app` alone because Vercel owns `vercel.app` DNS.
- **Leaked Password Protection (HaveIBeenPwned check):** Requires **Supabase Pro Plan (`$25/mo`)**; currently accepted risk on Free Plan with 8-character minimum password policy.

---

## 9. Exact Next Recommended Phase — `Phase 17A.30`

```text
# PHASE 17A.30 — GIT COMMIT PREPARATION, CLOUD STAGING SETUP & INFRASTRUCTURE DECISION
## Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)

Continue from `docs/PHASE_17A_29_LOCAL_REMEDIATION_REPORT.md` on branch `supabase-mumbai-integration`.

### OBJECTIVE
Prepare the verified local codebase cleanly for commit and cloud staging verification, and guide/execute approved non-production staging setup without touching Production `main` or owner data.

### TASKS (REQUIRING EXPLICIT USER APPROVAL FOR GIT / VERCEL / SUPABASE DASHBOARD ACTIONS)
1. Inspect full `git status --short` and `git diff` across all modified & untracked files, verifying zero secrets (`.env.local` stays untracked).
2. Present a clean, logical commit plan for `supabase-mumbai-integration` (separating app/test changes, migration 20261222181500, and audit/remediation reports) and wait for approval to commit/push `supabase-mumbai-integration` (NOT `main`).
3. Present the exact two launch-auth choices to the user for decision:
   - Option A (~₹500–₹1,000/yr): Register custom domain + Cloudflare DNS/Turnstile (`₹0`) + Brevo/Resend Free SMTP (`₹0`) for full public Email+Password signup/reset + Turnstile-protected Guest Cloud.
   - Option B (Strict ₹0): Configure Google OAuth (`external.google = true`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`) + Cloudflare Turnstile (`₹0`) + Guest Cloud (`external.anonymous_users = true`), avoiding unverified built-in SMTP failures.
4. Once approved, configure an accessible Cloud Staging Preview (`NEXT_PUBLIC_SOFT_LAUNCH=false`, staging-safe QA verification) and execute full live browser E2E testing (Guest Cloud Jaap, Offline Queue, Auth Login/Recovery, Transfer Modal, Cloud Sankalp, Ram Naam Wall, Admin Moderation, CSP Report-Only check) before touching Production `main`.
```

# Phase 17A.31C — Final Commit Manifest Review (Pre-Stage B)

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration` (tracks `origin/supabase-mumbai-integration`)  
**Current HEAD:** `921571fa420180162d7b5baabd4b8b0b19e4a954` (`feat(cloud): add dual-mode cloud Jaap storage, auth UX polish, and SEO canonicalization`)  
**Inputs Reviewed:** [`PHASE_17A_31A_READ_ONLY_FINAL_GIT_AUDIT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_31A_READ_ONLY_FINAL_GIT_AUDIT.md) & [`PHASE_17A_31B_LOCAL_REMEDIATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_31B_LOCAL_REMEDIATION_REPORT.md)  
**Date:** 2026-12-25  
**Execution Boundary:** Strictly read-only review except authoring this manifest file. Zero staging, commits, pushes, merges, resets, deletes, Vercel edits, or Supabase mutations occurred.

---

## Final Recommendation: **`GO` (for Stage B on `supabase-mumbai-integration` ONLY)**

- **Stage B Branch Commit & Push (`supabase-mumbai-integration`):** **`GO`** — All `40` candidate files (`20` Commit 1 + `20` Commit 2) are clean, secret-free, intentional, and backed by `114/114` passing tests, clean TypeScript, 0-error ESLint, and clean `next build`.
- **Production (`main` / `https://maharaj-ji-ram-jyoti.vercel.app`):** **`NO-GO`** until Stages C, D, and E (Vercel Preview configuration, Google OAuth setup, and disposable-account Cloud Preview QA) complete cleanly.

---

## 1. Exact Commit 1 File List (`20` Files — Application, Config, Migration & Tests)

| # | Git Status | File Path | Purpose / Verification |
|---:|:---:|---|---|
| 1 | `M` | [`.env.example`](file:///f:/maharaj-ji-ram-jyoti/.env.example) | Safe placeholders only (`NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY=`, `NEXT_PUBLIC_ENFORCE_CSP=false`, empty `SUPABASE_SERVICE_ROLE_KEY=`). |
| 2 | `M` | [`.gitignore`](file:///f:/maharaj-ji-ram-jyoti/.gitignore) | Excludes `.env.local`, `.vercel`, `*.mrjbkup`, `*.mrjbkup.sha256`, `*.dump`, `*.age`, `scratch/` while keeping `!.env.example`. Verified `git ls-files -i -c --exclude-standard` = `NONE`. |
| 3 | `M` | [`app/globals.css`](file:///f:/maharaj-ji-ram-jyoti/app/globals.css) | `.auth-captcha` styling within responsive modal. |
| 4 | `M` | [`app/layout.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx) | Canonical URL via `resolveConfiguredSiteUrl()`, Preview `noindex`/no-canonical preserved. |
| 5 | `M` | [`app/robots.ts`](file:///f:/maharaj-ji-ram-jyoti/app/robots.ts) | Production `Sitemap:` declaration via `resolveConfiguredSiteUrl()`, Preview `Disallow: /`. |
| 6 | `M` | [`app/sitemap.ts`](file:///f:/maharaj-ji-ram-jyoti/app/sitemap.ts) | Production route entry via `resolveConfiguredSiteUrl()`, Preview `[]`. |
| 7 | `M` | [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) | `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` default `false`, independent `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH`, optional Turnstile widget, accessible focus & `useCallback` hygiene. |
| 8 | `M` | [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx) | Explicit EN/HI/GU disclosure for `delete_my_personal_seva_data()` scope. |
| 9 | `M` | [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx) | `anonBootstrapDisabledRef` + Turnstile check preventing `/auth/v1/signup` spam; `stateRef.current` offline sync consistency. |
| 10 | `M` | [`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js) | `isEmailAuthFlagEnabled()`, `getTurnstileSiteKey()`, `isTurnstileEnabled()`, `buildAuthCaptchaOptions()`, `resolveAuthRedirectUrl()`. |
| 11 | `M` | [`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js) | Dynamic Turnstile origin allowance when active; `shouldEnforceCsp()` / `getCspHeaderName()` defaulting to `Content-Security-Policy-Report-Only`. |
| 12 | `M` | [`lib/site-url.js`](file:///f:/maharaj-ji-ram-jyoti/lib/site-url.js) | `resolveConfiguredSiteUrl()` adding safe Vercel Production fallback (`VERCEL_PROJECT_PRODUCTION_URL`). |
| 13 | `M` | [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) | `isEmailAuthEnabled()`, `emailRedirectTo` on signup, unified redirect resolver, optional `captchaToken` support. |
| 14 | `M` | [`lib/supabase-health.js`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js) | Phase 17A.18 strict schema verification across dual-mode Cloud Jaap tables and RPCs. |
| 15 | `M` | [`next.config.ts`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts) | Conditional `shouldEnforceCsp()` header switching (`Content-Security-Policy-Report-Only` default). |
| 16 | `??` | [`supabase/migrations/20261222181500_optimize_rls_initplan.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261222181500_optimize_rls_initplan.sql) | Unique prefix `20261222181500`; optimizes all `15` RLS policies (already applied live on Mumbai as version `20261223173753`; `0` conflicting migrations). |
| 17 | `M` | [`tests/supabase-health.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/supabase-health.test.mjs) | Health check schema/RPC test suite. |
| 18 | `??` | [`tests/security-boundaries.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/security-boundaries.test.mjs) | Public/authenticated RPC, SQL injection/role & RLS initplan contract tests. |
| 19 | `??` | [`tests/phase-17a-29-remediation.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/phase-17a-29-remediation.test.mjs) | Cloud Jaap batches, transfers, redirects, Turnstile, CSP & deletion disclosure tests. |
| 20 | `??` | [`tests/phase-17a-31b-auth-hygiene.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/phase-17a-31b-auth-hygiene.test.mjs) | `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, Google OAuth/Guest independence & `.gitignore` tests. |

**Commit 1 Verification:**
- Zero secrets or `.env.local` files; zero accidental generated `.next`/build artifacts.
- Migration directory verified (`12` unique files `0001`..`20261222181500`, zero duplicates or conflicts).
- All `20` test files under `tests/` (`114/114` passing tests) accounted for; Email auth flag defaults to `false`; Google OAuth + Guest Jaap + Guest-to-Google transfer preserved intact.

---

## 2. Exact Commit 2 File List (`20` Files — Setup Guide & Phase 17A Reports)

| # | Git Status | File Path | Verification Summary |
|---:|:---:|---|---|
| 1 | `M` | [`docs/SUPABASE_SETUP.md`](file:///f:/maharaj-ji-ram-jyoti/docs/SUPABASE_SETUP.md) | Adds Section 11 exact `12`-row migration history mapping + `supabase db push` guard + Turnstile/CSP notes. |
| 2 | `??` | [`docs/PHASE_17A_17_MUMBAI_CLOUD_READINESS_AUDIT_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_17_MUMBAI_CLOUD_READINESS_AUDIT_REPORT.md) | Read-only Mumbai readiness audit (`PASS`/`FAIL`/`BLOCKED` distinguished). |
| 3 | `??` | [`docs/PHASE_17A_18_FINAL_LAUNCH_PREPARATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_18_FINAL_LAUNCH_PREPARATION_REPORT.md) | Launch preparation & health hardening report (zero false Prod claims). |
| 4 | `??` | [`docs/PHASE_17A_19_BACKUP_AND_MIGRATION_EXECUTION_READINESS_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_19_BACKUP_AND_MIGRATION_EXECUTION_READINESS_REPORT.md) | Masked placeholders only (`DB_DIRECT_URL`, `MRJ_BACKUP_PASSPHRASE`); zero real secrets. |
| 5 | `??` | [`docs/PHASE_17A_20_STEP_1_PRE_BACKUP_INSPECTION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_20_STEP_1_PRE_BACKUP_INSPECTION_REPORT.md) | Pre-backup read-only inspection (`PASS`/`BLOCKED` separated). |
| 6 | `??` | [`docs/PHASE_17A_20_STEP_2_ENCRYPTED_BACKUP_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_20_STEP_2_ENCRYPTED_BACKUP_REPORT.md) | Zero secrets printed (`RE_` false positive verified). |
| 7 | `??` | [`docs/PHASE_17A_20_STEP_2A_CONNECTION_PREFLIGHT_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_20_STEP_2A_CONNECTION_PREFLIGHT_REPORT.md) | Masked placeholders only. |
| 8 | `??` | [`docs/PHASE_17A_20_STEP_2B_SESSION_POOLER_SETUP_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_20_STEP_2B_SESSION_POOLER_SETUP_REPORT.md) | Masked Pooler URI guidance only (`[YOUR-DATABASE-PASSWORD]`). |
| 9 | `??` | [`docs/PHASE_17A_21_READ_ONLY_MIGRATION_PREFLIGHT_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_21_READ_ONLY_MIGRATION_PREFLIGHT_REPORT.md) | Read-only preflight before Mumbai migrations. |
| 10 | `??` | [`docs/PHASE_17A_23B_LOCAL_SECURITY_REMEDIATION_PLAN.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_23B_LOCAL_SECURITY_REMEDIATION_PLAN.md) | Local security review & test hardening plan. |
| 11 | `??` | [`docs/PHASE_17A_24_LOCAL_RLS_OPTIMIZATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_24_LOCAL_RLS_OPTIMIZATION_REPORT.md) | Local RLS initplan migration authoring report. |
| 12 | `??` | [`docs/PHASE_17A_25_LOCAL_DOCKER_RLS_VALIDATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_25_LOCAL_DOCKER_RLS_VALIDATION_REPORT.md) | Local Docker `127.0.0.1:54322` validation (`PASS` scoped strictly to local container). |
| 13 | `??` | [`docs/PHASE_17A_26_MUMBAI_READ_ONLY_RLS_PREFLIGHT_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_26_MUMBAI_READ_ONLY_RLS_PREFLIGHT_REPORT.md) | Read-only Mumbai preflight before applying RLS optimization. |
| 14 | `??` | [`docs/PHASE_17A_28_FULL_WEBSITE_COMPLETION_AUDIT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_28_FULL_WEBSITE_COMPLETION_AUDIT.md) | Full audit showing `30.3%` live Production readiness and Production drift. |
| 15 | `??` | [`docs/PHASE_17A_29_LOCAL_REMEDIATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_29_LOCAL_REMEDIATION_REPORT.md) | Local remediation report distinguishing blocked live features from local code fixes. |
| 16 | `??` | [`docs/PHASE_17A_30_RELEASE_CANDIDATE_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_30_RELEASE_CANDIDATE_REPORT.md) | Release candidate manifest (`50.0%` Release & Cloud QA readiness). |
| 17 | `??` | [`docs/PHASE_17A_30_1_AUTH_DECISION_AND_RELEASE_PLAN.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_30_1_AUTH_DECISION_AND_RELEASE_PLAN.md) | Hybrid Option B recommendation & Stages A–F release plan. |
| 18 | `??` | [`docs/PHASE_17A_31A_READ_ONLY_FINAL_GIT_AUDIT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_31A_READ_ONLY_FINAL_GIT_AUDIT.md) | Stage A read-only Git & secret audit. |
| 19 | `??` | [`docs/PHASE_17A_31B_LOCAL_REMEDIATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_31B_LOCAL_REMEDIATION_REPORT.md) | Phase 17A.31B remediation & `114/114` validation results. |
| 20 | `??` | [`docs/PHASE_17A_31C_FINAL_COMMIT_MANIFEST_REVIEW.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_31C_FINAL_COMMIT_MANIFEST_REVIEW.md) | This final pre-Stage B manifest review. |

**Commit 2 Verification:**
- Zero duplicate reports; all `51` docs under `docs/` inspected and non-conflicting (numbered sub-phases `17A.22`, `17A.23`, `17A.27` had no standalone `.md` files created in prior phases).
- Zero misleading Production-ready claims: every Phase 17A report explicitly separates local/Docker validation from Mumbai/Vercel Production readiness.

---

## 3. Excluded Files & Reasons

| Path / Pattern | Exclusion Mechanism | Reason for Exclusion |
|---|---|---|
| `.env.local` | `.gitignore` (`!! .env.local`) | Holds active local `NEXT_PUBLIC_*` & `VERCEL_OIDC_TOKEN`; never commit. |
| `.vercel/` | `.gitignore` (`!! .vercel/`) | Local Vercel CLI link state. |
| `.next/`, `node_modules/`, `coverage/`, `*.tsbuildinfo`, `supabase/.temp/` | `.gitignore` | Generated build, dependency, and toolchain directories. |
| `*.mrjbkup`, `*.mrjbkup.sha256`, `*.dump`, `*.age`, `scratch/` | `.gitignore` (added in Phase 17A.31B) | Defensive block preventing accidental backup/dump/scratch commits (`scratch/` verified empty). |
| `C:\Users\Dhairya\mrj-backups\*` | Stored outside repository | Encrypted Production database backups kept strictly off-repo. |

---

## 4. Git Status & Diff Summary

- **Branch / HEAD:** `supabase-mumbai-integration` -> `921571fa420180162d7b5baabd4b8b0b19e4a954`
- **Staged Index (`git diff --cached --name-only`):** **`NONE`**
- **Modified Tracked Files (`17`):** `+618 / -119` lines across `15` source/config files (`.env.example`, `.gitignore`, `app/*`, `components/*`, `lib/*`, `next.config.ts`), `1` test (`tests/supabase-health.test.mjs`), and `1` doc (`docs/SUPABASE_SETUP.md`).
- **Untracked Files (`23` total including this manifest):** `1` migration (`20261222181500_optimize_rls_initplan.sql`), `3` test suites (`security-boundaries`, `phase-17a-29-remediation`, `phase-17a-31b-auth-hygiene`), and `19` Phase 17A `.md` reports (`PHASE_17A_17`..`PHASE_17A_31C`).

---

## 5. Secret Scan Result (Zero Values Disclosed)

Scanned all **`39` working-tree files** (`git diff --name-only` + `git ls-files --others --exclude-standard` prior to authoring this file):
- **Real Secrets / Credentials Found:** **`0`**
- **Flagged Hits (All Verified Benign):**
  - `tests/security-boundaries.test.mjs:213` -> synthetic dummy JWT prefix testing `toSafeUserError()` redaction.
  - `docs/PHASE_17A_19`, `20_STEP_2A`, `20_STEP_2B`, `31A` & `.env.example` -> masked password placeholders or empty `=` template keys.
  - `docs/PHASE_17A_25` -> local ephemeral Docker loopback URI (`127.0.0.1:54322`).
  - `docs/PHASE_17A_20_STEP_2`, `25` -> English substring false positives (`P_RE_BACKUP`, `BEFO_RE_=3925`).

---

## 6. Issues / Operational Notes (Non-Blocking for Stage B)

1. **CRLF/LF Working-Tree Notices (Harmless):** Windows `core.autocrlf` prints `LF will be replaced by CRLF` warnings on staged LF files; does not affect runtime or tests.
2. **Migration Timestamp Mapping Guard (Non-Blocking):** Remote Mumbai `schema_migrations` recorded `20261223173753` (`optimize_rls_initplan`), `20261222175219` (`dual_mode_cloud_jaap`), and `20261222141740` (`consolidate_guest_import_rpc`) for the SQL inside local files `20261222181500`, `20261219180000`, and `20261218201500`. Documented clearly in `docs/SUPABASE_SETUP.md`; do not run `supabase db push` without timestamp reconciliation.
3. **Commit `main` Protection Reminder:** Both commits target **`supabase-mumbai-integration` ONLY**. Do not merge into `main` until Stages C–E finish.

---

## 7. Exact Commands Proposed for Future Stage B Execution (Do NOT Execute Until Approved)

```powershell
# 1. Stage Commit 1 explicitly (NO git add -A)
git add -- .env.example .gitignore app/globals.css app/layout.tsx app/robots.ts app/sitemap.ts components/account-control.tsx components/phase-five-tools.tsx components/ram-jyoti-app.tsx lib/auth-recovery.js lib/csp.js lib/site-url.js lib/supabase-browser.ts lib/supabase-health.js next.config.ts supabase/migrations/20261222181500_optimize_rls_initplan.sql tests/supabase-health.test.mjs tests/security-boundaries.test.mjs tests/phase-17a-29-remediation.test.mjs tests/phase-17a-31b-auth-hygiene.test.mjs
git diff --cached --stat
git commit -m "feat(release): harden cloud Jaap, email auth flag, Turnstile, CSP, SEO, and RLS"

# 2. Stage Commit 2 explicitly
git add -- docs/SUPABASE_SETUP.md docs/PHASE_17A_17_MUMBAI_CLOUD_READINESS_AUDIT_REPORT.md docs/PHASE_17A_18_FINAL_LAUNCH_PREPARATION_REPORT.md docs/PHASE_17A_19_BACKUP_AND_MIGRATION_EXECUTION_READINESS_REPORT.md docs/PHASE_17A_20_STEP_1_PRE_BACKUP_INSPECTION_REPORT.md docs/PHASE_17A_20_STEP_2_ENCRYPTED_BACKUP_REPORT.md docs/PHASE_17A_20_STEP_2A_CONNECTION_PREFLIGHT_REPORT.md docs/PHASE_17A_20_STEP_2B_SESSION_POOLER_SETUP_REPORT.md docs/PHASE_17A_21_READ_ONLY_MIGRATION_PREFLIGHT_REPORT.md docs/PHASE_17A_23B_LOCAL_SECURITY_REMEDIATION_PLAN.md docs/PHASE_17A_24_LOCAL_RLS_OPTIMIZATION_REPORT.md docs/PHASE_17A_25_LOCAL_DOCKER_RLS_VALIDATION_REPORT.md docs/PHASE_17A_26_MUMBAI_READ_ONLY_RLS_PREFLIGHT_REPORT.md docs/PHASE_17A_28_FULL_WEBSITE_COMPLETION_AUDIT.md docs/PHASE_17A_29_LOCAL_REMEDIATION_REPORT.md docs/PHASE_17A_30_RELEASE_CANDIDATE_REPORT.md docs/PHASE_17A_30_1_AUTH_DECISION_AND_RELEASE_PLAN.md docs/PHASE_17A_31A_READ_ONLY_FINAL_GIT_AUDIT.md docs/PHASE_17A_31B_LOCAL_REMEDIATION_REPORT.md docs/PHASE_17A_31C_FINAL_COMMIT_MANIFEST_REVIEW.md
git diff --cached --stat
git commit -m "docs(audit): record Phase 17A release readiness, migration mapping, and audit trail"

# 3. Verify clean working tree & push candidate branch ONLY (NEVER main)
git status --short
git log -n 3 --oneline
git push origin supabase-mumbai-integration
```

---

## 8. Final Stage B Sign-Off Status

**Verdict: `GO`** for executing the Stage B two-commit plan and pushing `supabase-mumbai-integration` upon your explicit written authorization.

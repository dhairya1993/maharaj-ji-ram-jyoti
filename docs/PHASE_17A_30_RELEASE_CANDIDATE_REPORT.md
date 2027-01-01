# Phase 17A.30 — Release Candidate Preparation & Cloud QA Readiness Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Release Candidate Branch:** `supabase-mumbai-integration` (tracks `origin/supabase-mumbai-integration`)  
**Current Branch HEAD:** `921571fa420180162d7b5baabd4b8b0b19e4a954` (`feat(cloud): add dual-mode cloud Jaap storage, auth UX polish, and SEO canonicalization`)  
**Production Branch (`origin/main`):** `729f094` (`Initial commit`)  
**Supabase Target:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`, Mumbai)  
**Production URL:** `https://maharaj-ji-ram-jyoti.vercel.app`  
**Audit Date:** 2026-12-24  
**Execution Mode:** Strictly read-only inspection except authoring this manifest report. Zero commits, pushes, merges, deployments, SQL mutations, Auth changes, or Vercel changes were executed. All uncommitted files were preserved.

---

## 1. Release Candidate Manifest & File Inventory

### 1.1 Git Candidate Delta Summary
- **Committed Delta (`origin/main..HEAD`):** `148` files changed (`+22,239` insertions, `-2` deletions across `5` commits ahead of `729f094`: `2eedcf2`, `3418112`, `db55445`, `688ba92`, `921571f`).
- **Uncommitted Working Tree Delta (`git status --short`):** `16` modified tracked files (`527` insertions, `63` deletions) + `17` untracked files = `33` working-tree entries.
- **Temporary / Secret File Check:** `scratch/` is empty; `.env.local` remains untracked and ignored by `.gitignore`; `.env.example` holds placeholders/public canonical URL only; zero credentials or tokens were exposed.

### 1.2 Complete Categorization of Working-Tree Candidate Changes (`33` Uncommitted Items + Branch Release Scope)

| Category | Exact Files | Purpose in Release Candidate |
| :--- | :--- | :--- |
| **Required Release Source Files (Modified Uncommitted)** | [app/globals.css](file:///f:/maharaj-ji-ram-jyoti/app/globals.css), [app/layout.tsx](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx), [app/robots.ts](file:///f:/maharaj-ji-ram-jyoti/app/robots.ts), [app/sitemap.ts](file:///f:/maharaj-ji-ram-jyoti/app/sitemap.ts), [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [components/phase-five-tools.tsx](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx), [components/ram-jyoti-app.tsx](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [lib/auth-recovery.js](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js), [lib/csp.js](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js), [lib/site-url.js](file:///f:/maharaj-ji-ram-jyoti/lib/site-url.js), [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), [lib/supabase-health.js](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js), [next.config.ts](file:///f:/maharaj-ji-ram-jyoti/next.config.ts), [.env.example](file:///f:/maharaj-ji-ram-jyoti/.env.example) | Core Cloud Jaap stability, Auth `emailRedirectTo`, env-gated Turnstile CAPTCHA, deletion disclosure, CSP + Turnstile allowances, `VERCEL_PROJECT_PRODUCTION_URL` SEO fallback, strict Phase 17A.16 `/api/health` schema validation. |
| **Required Migration File (Untracked, Already Applied on Mumbai)** | [supabase/migrations/20261222181500_optimize_rls_initplan.sql](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261222181500_optimize_rls_initplan.sql) | RLS `(select auth.uid())` / `(select auth.jwt())` optimization (`auth_rls_initplan` = 0). Already active on Mumbai as version `20261223173753`. |
| **Test-Only Files (Modified / Untracked)** | [tests/supabase-health.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/supabase-health.test.mjs), [tests/security-boundaries.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/security-boundaries.test.mjs), [tests/phase-17a-29-remediation.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/phase-17a-29-remediation.test.mjs) | Automated contract, RLS/security boundary, `/api/health`, SEO/CSP, Turnstile, and Cloud Jaap verification tests (`110` tests total across `tests/*.test.mjs`). |
| **Documentation-Only Files (Modified / Untracked)** | [docs/SUPABASE_SETUP.md](file:///f:/maharaj-ji-ram-jyoti/docs/SUPABASE_SETUP.md) + `docs/PHASE_17A_17`..`PHASE_17A_29` (`14` reports) + `docs/PHASE_17A_30_RELEASE_CANDIDATE_REPORT.md` | Audit trail, migration history mapping (`12` entries), backup procedures, and operational release guides. Optional to retain in Git or exclude from release squash commits. |
| **Already Committed Candidate Scope (`origin/main..HEAD`, `148` files)** | `app/*`, `components/*`, `lib/*`, `public/*` (Manifest, SW `shell-v5`, verified images), `scripts/backup-archive.mjs`, `supabase/migrations/0001..20261219180000`, `tests/*` | Complete Next.js 16.5.1 devotional web app, dual-mode Cloud Jaap, PKCE auth, Password Recovery, Encrypted `MRJBKUP1` Backup, Sankalp, Moderated Ram Wall, Admin Panel, Bhakti Library/Journal/Mantra Audio. |
| **Temporary / Generated / Ignored Artifacts** | `.next/` (local Next.js build output), `node_modules/`, `.env.local` (ignored, holds `5` env vars), `scratch/` (empty) | Excluded from Git via `.gitignore`; never committed or deployed manually via Git. |

---

## 2. Local Release Validation & Runtime Behavior Checks

### 2.1 Validation Suite (`node --test`, TypeScript, ESLint, Next.js Build)

| Command | Result | Exact Observed Metrics |
| :--- | :--- | :--- |
| `npm test` (`node --test tests/*.test.mjs`) | **PASS** | **`110/110`** passed, `0` failed, `0` cancelled, `0` skipped (~3.04s). |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0` errors. |
| `npm run lint` (`eslint .`) | **PASS** | `0` errors, **`7`** pre-existing `react-hooks/set-state-in-effect` warnings (`0` warnings in Phase 17A.29 modified files). |
| `npm run build` (`next build` Next.js `16.5.1`) | **PASS** | Compiled cleanly; routes generated: `/` (Static), `/_not-found` (Static), `/api/health` (Dynamic), `/offline` (Static), `/robots.txt` (Static), `/sitemap.xml` (Static). |

### 2.2 Explicit Functional & Build Output Checks

| Check Area | Verified Output / Behavior | Status |
| :--- | :--- | :--- |
| **Sitemap URL Generation** | Built `.next/server/app/sitemap.xml.body` emits valid `<urlset>` with `<loc>https://maharaj-ji-ram-jyoti.vercel.app</loc>`. Helper check confirms `resolveConfiguredSiteUrl` returns `null` (empty sitemap) when `VERCEL_ENV === 'preview'` and falls back to `https://${VERCEL_PROJECT_PRODUCTION_URL}` only on Production. | **PASS** (Local Build) |
| **Robots.txt Declaration** | Built `.next/server/app/robots.txt.body` emits `Allow: /`, `Disallow: /api/`, `Disallow: /offline`, and `Sitemap: https://maharaj-ji-ram-jyoti.vercel.app/sitemap.xml`. Helper confirms Preview emits `Disallow: /` with no sitemap. | **PASS** (Local Build) |
| **CSP Report-Only Behavior** | `getCspHeaderName(undefined)` returns `'Content-Security-Policy-Report-Only'`. `buildReportOnlyCsp('https://tbxnnhmkwtohcxlwhzza.supabase.co', 'false', '')` omits `challenges.cloudflare.com`, keeps `frame-src 'none'`, scopes `connect-src` strictly to `'self' https://tbxnnhmkwtohcxlwhzza.supabase.co`, and excludes `'unsafe-eval'` and `*`. | **PASS** |
| **Turnstile Disabled-Mode Behavior** | `getTurnstileSiteKey('') === null` and `isTurnstileEnabled('') === false`. `AccountControl` injects no external script and renders no `.auth-captcha` DOM when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is unset. | **PASS** |
| **Auth Redirect Behavior** | `resolveAuthRedirectUrl({ origin: 'https://maharaj-ji-ram-jyoti.vercel.app', pathname: '/' })` resolves to `'https://maharaj-ji-ram-jyoti.vercel.app/'` and rejects malformed/credentialed/non-HTTP URLs; `signUpWithEmail`, `requestPasswordReset`, and `beginGoogleSignIn` share it consistently. | **PASS** |
| **Cloud Jaap Fallback Behavior** | `resolvePublicSupabaseConfig({ url: '', anonKey: '', softLaunch: 'false' })` -> `{ configured: false, softLaunch: false }` and `fetchPublicGlobalJaapTotals` returns `{ configured: false, totals: null, message: 'not_configured' }` without crashing; `RamJyotiApp` catches disabled anonymous auth in `anonBootstrapDisabledRef` and falls back to `localStorage`. | **PASS** |

---

## 3. Authentication Infrastructure Decision Report (`₹0` Evaluation)

Live Mumbai `/auth/v1/settings` observed today: `external.email: true`, `disable_signup: false`, **`mailer_autoconfirm: false`**, **`external.anonymous_users: false`**, **`external.google: false`**, `phone: false`. Supabase built-in SMTP refuses email delivery to public non-team recipients (`email_address_not_authorized`).

| Criterion | **Option A: Guest-Only Temporary Public Launch** (`localStorage` + Global read-only view) | **Option B: Google OAuth** (`external.google = true`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`) | **Option C: Email/Password + Custom SMTP** (Brevo / Resend + Custom Domain) | **Option D: Anonymous Auth + Cloudflare Turnstile** (`external.anonymous_users = true`) |
| :--- | :--- | :--- | :--- | :--- |
| **Financial Cost** | **₹0/mo** | **₹0/mo** (Google Cloud OAuth consent screen + Supabase OAuth provider are free; `maharaj-ji-ram-jyoti.vercel.app` supported) | **Domain ~₹500–₹1,000/yr** + **₹0/mo** (Brevo/Resend free tier); **impossible at ₹0** on `*.vercel.app` because custom DNS DKIM/SPF is required | **₹0/mo** (Supabase Free Anonymous Auth + Cloudflare Turnstile Free tier) |
| **User Experience** | Instant 1-tap chanting with zero signup friction; **no cross-device cloud sync**, no Cloud Sankalp or Cloud Ram Naam Wall submissions. | Seamless 1-click Google login, real verified emails, cross-device Cloud Jaap, Sankalp, Ram Wall & Admin moderation; non-Google email users cannot register via password unless combined with C. | Familiar Email + Password signup, login, confirmation email, and Forgot Password reset flows + full cloud features. | Instant guest cloud sync across browser refreshes + clean upgrade path via `transfer_guest_jaap_to_account` conflict modal when paired with Option B or C; still browser-session scoped (data lost if storage cleared before linking). |
| **Security** | Minimal attack surface (zero public auth/email abuse risk; `get_global_jaap_totals` & `get_approved_ram_wall` remain read-only aggregate/moderated). | High security: Google verifies identity/email, eliminates password-reuse/HIBP risk on Free Plan, requires no custom SMTP secrets. | Good security once paired with SPF/DKIM/DMARC + Turnstile CAPTCHA + `mailer_autoconfirm = false`; Free Plan lacks HIBP leaked password check (`ACCEPTED RISK`). | **Unsafe without Turnstile:** bot scripts can flood `auth.users` & `jaap_stats` via anonymous signups; safe only after Turnstile site+secret keys are active. |
| **Setup Requirements** | Set `NEXT_PUBLIC_SITE_URL` + deploy RC (with `external.anonymous_users = false`, app stays cleanly in `localStorage` guest mode). | Create Google Cloud OAuth 2.0 Web Client (`Authorized redirect URI`: `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`); enable Google in Supabase; set `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true` in Vercel. | Purchase custom domain, verify domain SPF/DKIM in Cloudflare/DNS & Brevo/Resend, configure Custom SMTP host/port/user/key in Supabase Dashboard + Site/Redirect URLs. | Provision Cloudflare Turnstile Free site/secret keys, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in Vercel, enable Turnstile in Supabase Attack Protection, then toggle `external.anonymous_users = true`. |
| **Limitations** | Does not fulfill registered Cloud Jaap, Sankalp, or Wall requirements for public users; best only as a fallback/readiness mode. | Users without or unwilling to use a Google account cannot create password-only accounts; email login form remains blocked publicly unless C is added. | **Cannot work on pure ₹0 without custom domain purchase.** Daily/monthly free tier send caps apply (e.g., ~300/day Brevo / ~3,000/mo Resend). | Supabase Free Plan caps total `auth.users` / MAUs and database storage; periodic cleanup of abandoned anonymous rows may be needed over time. |
| **Exact Dashboard Config Required** | No Supabase Auth changes needed (keep `external.google=false`, `external.anonymous_users=false`, `mailer_autoconfirm=false`). | Supabase **Auth → Providers → Google**: Enable + Client ID/Secret; **Auth → URL Configuration**: Site URL & Redirect URLs (`https://<domain>/**`); Vercel: `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`. | Supabase **Project Settings → Auth → SMTP Settings**: Custom SMTP credentials + sender address on verified domain; **URL Configuration**: Site URL & Redirect URLs. | Cloudflare Dashboard: Create Turnstile widget (allow Vercel/domain hostnames); Supabase **Auth → Bot and Abuse Protection**: Turnstile secret; **Auth → Providers**: Enable Anonymous Sign-ins. |

> **Policy Confirmation:** Email confirmation remains **enabled** (`mailer_autoconfirm = false`), no option was selected automatically, and public email delivery is accurately reported as **blocked** until custom SMTP is independently configured and verified.

---

## 4. Cloud Staging Readiness & Vercel Environment Audit

### 4.1 Production vs Preview Comparison (Observed Today)

| Dimension | Vercel **Production** (`5rxw4ph38`) | Vercel **Preview** (`1ya5f6zbd`) | Local Working Tree (`supabase-mumbai-integration`) |
| :--- | :--- | :--- | :--- |
| **Age & Commit Source** | 12 days old (Dec 13, 2026) — alias `maharaj-ji-ram-jyoti-git-main` (`729f094`) | 4 days old (Dec 20, 2026) — alias `git-supabase-6eb79a` | Latest local RC (`921571f` + Phase 17A.18–17A.29 improvements) |
| **HTTP Accessibility** | Public (`https://maharaj-ji-ram-jyoti.vercel.app`) | **Protected:** `HTTP 200 Title="Login – Vercel"` (Vercel Authentication blocks automated & public QA) | Localhost (`npm test`, `next build` pass) |
| **Vercel Env Vars Set (`19` total)** | **18 vars:** `POSTGRES_*` (8), `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **1 var only:** `NEXT_PUBLIC_SOFT_LAUNCH` (`Config`, Preview) | `.env.local` has `5` vars (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `VERCEL_OIDC_TOKEN`) |
| **Missing / Blocker Gaps** | Missing `NEXT_PUBLIC_SITE_URL`, stale `729f094` build (no CSP, empty `/sitemap.xml`, no recovery UX, no dual-mode Cloud Jaap) | Locked behind Vercel Login + pinned to Soft Launch + lacks `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`/`ANON_KEY` | Ready to deploy once committed & staging env configured |

### 4.2 Safe Preview QA Strategy & Exact Vercel Approval Checklist

To run Cloud QA safely in **Preview** without exposing Production secrets (`POSTGRES_*`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`) or polluting Production user data:
1. **Isolate Supabase Data (Recommended):** Create a disposable **Preview/Staging Supabase project** (free slot if available, or paused/resumed QA project) with migrations applied, OR if Mumbai is shared temporarily during controlled QA, use strictly disposable test accounts authorized in Phase 17A.31 that are deleted cleanly after verification — **never** expose `SUPABASE_SERVICE_ROLE_KEY` to Preview client or Git, and **never** use owner account `ee39763e-a89c-42ed-b323-0a65b9a7ad96`.
2. **Preserve Protection Safely During QA:** Either test Preview via Vercel **Protection Bypass for Automation** (`VERCEL_AUTOMATION_BYPASS_SECRET` header) or authenticated Vercel team session rather than exposing unauthenticated staging publicly, OR temporarily disable Vercel Preview Protection only after Preview has `noindex` (`isPreviewDeployment()`) confirmed and Turnstile/test-isolation active.

**Explicit Approval Checklist for Vercel Changes (None Applied Yet):**
- [ ] Approve adding Preview env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public client keys only; keep `SERVICE_ROLE`/`POSTGRES_*` unset in Preview unless needed server-side).
- [ ] Approve changing Preview `NEXT_PUBLIC_SOFT_LAUNCH` from `true` to `false` (for Cloud Staging QA only; Production unaffected).
- [ ] Approve QA access method for Preview Deployment Protection (team login or Vercel Protection Bypass secret for browser QA).
- [ ] Approve adding `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` (or approved custom domain) to **Production** at release time.
- [ ] Approve adding `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_ENFORCE_CSP=false` per chosen Auth option.

---

## 5. Supabase Readiness Audit (`tbxnnhmkwtohcxlwhzza`, Read-Only)

1. **Applied Migrations Count (`12` confirmed via `list_migrations`):**
   - `20261212144942` (`0001_jaap_foundation`) -> `0001_jaap_foundation.sql`
   - `20261212145015` (`0002_global_community_and_guest_import`) -> `0002_global_community_and_guest_import.sql`
   - `20261212145037` (`0003_authenticated_jaap_controls`) -> `0003_authenticated_jaap_controls.sql`
   - `20261212145059` (`0004_sankalp_wall_privacy`) -> `0004_sankalp_wall_privacy.sql`
   - `20261212145113` (`0005_offline_queue_admin_security`) -> `0005_offline_queue_admin_security.sql`
   - `20261212175306` (`0006_harden_rpc_execute_privileges`) -> `0006_harden_rpc_execute_privileges.sql`
   - `20261212175329` (`0007_revoke_anon_pending_wall_rpc`) -> `0007_revoke_anon_pending_wall_rpc.sql`
   - `20261214181054` (`fix_guest_import_jsonb_key_count`) -> `20261214181054_fix_guest_import_jsonb_key_count.sql`
   - `20261214183456` (`0009_fix_guest_import_date_regex`) -> `0009_fix_guest_import_date_regex.sql`
   - `20261222141740` (`consolidate_guest_import_rpc`) -> `20261218201500_consolidate_guest_import_rpc.sql`
   - `20261222175219` (`dual_mode_cloud_jaap`) -> `20261219180000_dual_mode_cloud_jaap.sql`
   - `20261223173753` (`optimize_rls_initplan`) -> `supabase/migrations/20261222181500_optimize_rls_initplan.sql` (**SQL verified applied live under MCP timestamp `20261223173753`; do NOT run `supabase db push` without timestamp metadata reconciliation**).
2. **RLS Enabled (`10/10` public tables verified via `pg_class`):** `daily_jaap_stats`, `guest_jaap_imports`, `jaap_events`, `jaap_stats`, `jaap_sync_batches`, `mala_completions`, `profiles`, `ram_wall_submissions`, `sankalp_plans`, `sankalp_progress` — all `relrowsecurity = true`.
3. **Advisors (`get_advisors` security & performance):**
   - **Performance Advisor:** **`0`** `auth_rls_initplan` findings! Only 2 low-level `INFO` notices (`unindexed_foreign_keys` on legacy `sankalp_progress`, `unused_index` on `jaap_sync_batches_user_processed_idx` pending traffic).
   - **Security Advisor:** `0` new regressions. Only expected `0028` (`2` intentional public read RPCs: `get_global_jaap_totals`, `get_approved_ram_wall`), `0029` (`14` authenticated SECURITY DEFINER RPCs), and `auth_leaked_password_protection` (Supabase Free Plan limitation).
4. **RPC Availability (`15` SECURITY DEFINER functions confirmed in `pg_proc`):** `delete_my_personal_seva_data`, `end_my_sankalp`, `get_approved_ram_wall`, `get_global_jaap_totals`, `get_my_ram_wall_submissions`, `get_pending_ram_wall_entries`, `handle_new_ram_jyoti_user`, `import_guest_jaap_snapshot`, `moderate_ram_wall_entry`, `record_jaap_batch`, `record_one_jaap`, `reset_current_mala`, `start_my_sankalp`, `submit_ram_wall_entry`, `transfer_guest_jaap_to_account`.

---

## 6. Backup & Recovery Limitations (From [BACKUP_AND_RECOVERY.md](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md))

- Mumbai runs on **Supabase Free (`tier_free`)**: **zero** automated daily backups and **no** Point-in-Time Recovery (PITR).
- `pg_dump --schema=public` is **not** a complete Supabase backup: all user tables reference `auth.users(id)` via foreign keys, and trigger `on_auth_user_created_ram_jyoti` lives on `auth.users` outside `public`. Restoring `public` data into an empty database fails unless matching `auth.users` rows exist.
- Logical external backups use **`MRJBKUP1` (AES-256-GCM + HKDF + HMAC-SHA256 + SHA-256 checksum)** before schema changes, stored outside Git without co-located passphrases.

---

## 7. Required Environment Variable NAMES (No Values)

- **Required for Cloud Build & Runtime:**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (and/or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
  - `NEXT_PUBLIC_SITE_URL` (`https://maharaj-ji-ram-jyoti.vercel.app` or verified custom domain)
- **Feature / Security Flags:**
  - `NEXT_PUBLIC_SOFT_LAUNCH` (`false` for full cloud; `true` for DB-isolated soft launch)
  - `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` (`true` only if Option B chosen & configured)
  - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (optional, recommended before enabling public signup or anonymous auth)
  - `NEXT_PUBLIC_ENFORCE_CSP` (`false` until staging Report-Only verifies zero violations)
- **Server / Ops Only (NEVER expose in client/`NEXT_PUBLIC_`):**
  - `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `POSTGRES_*` (present only in Vercel Production), `DB_DIRECT_URL` + `MRJ_BACKUP_PASSPHRASE` (ephemeral local backup CLI only).

---

## 8. Exact GitHub & Vercel Release Steps (Awaiting Approval)

1. **Git Commit on `supabase-mumbai-integration` (Requires Approval):**
   - Stage application, test, config, and migration files cleanly (`git add` — excluding `.env.local` and any temp files), commit in logical groups (app/SEO/Auth/Jaap RC + migration `20261222181500` + audit/phase docs), and `git push origin supabase-mumbai-integration`.
2. **Vercel Preview Cloud Staging Setup (Requires Approval):**
   - Set Preview env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SOFT_LAUNCH=false`, optional OAuth/Turnstile vars) and approve Preview QA access method (team session or bypass secret).
   - Deploy Preview from `supabase-mumbai-integration` and run **Phase 17A.31 Cloud Preview QA**.
3. **Auth Infrastructure Configuration (Requires User Decision + Dashboard Approval):**
   - Apply chosen Option (B, C, and/or D with Turnstile) in Supabase Dashboard + Cloudflare Turnstile.
4. **Production Release (`main`, Separate Final Approval After Phase 17A.31):**
   - Take a fresh pre-release encrypted Mumbai backup (`MRJBKUP1`).
   - Add `NEXT_PUBLIC_SITE_URL` (+ chosen OAuth/Turnstile vars) in Vercel Production.
   - Fast-forward/merge `supabase-mumbai-integration` -> `main`, push to GitHub, verify Vercel Production deployment, test live `/api/health`, `/robots.txt`, `/sitemap.xml`, Auth, and CSP Report-Only zero violations, then optionally promote `NEXT_PUBLIC_ENFORCE_CSP=true`.

---

## 9. Readiness Metrics, Status Matrix & Blockers

### 9.1 Readiness Gate Matrix (`28` Active Gates + `2` Accepted Risks)

- **PASS (`14`):**
  1. Release candidate Git hygiene & zero secret leakage
  2. `npm test` (`110/110` pass)
  3. `npm run typecheck` (`0` errors)
  4. `npm run lint` (`0` errors, `7` pre-existing warnings, `0` new warnings)
  5. `npm run build` (Next.js `16.5.1` clean across all 6 routes)
  6. Local build `/sitemap.xml` URL generation + Preview exclusion
  7. Local build `/robots.txt` directives + `Sitemap:` line + Preview exclusion
  8. CSP `Content-Security-Policy-Report-Only` default & Turnstile gating
  9. Turnstile disabled-mode UI/client isolation
  10. Same-origin PKCE Auth redirect construction (`emailRedirectTo`, `redirectTo`)
  11. Missing-env / disabled-anon Cloud Jaap fallback
  12. Mumbai `12` migrations verified (`20261222181500` active as `20261223173753`)
  13. RLS enabled across all `10/10` public tables (`0` `auth_rls_initplan` & `0` new security regressions)
  14. All `15` SECURITY DEFINER RPCs verified present in Mumbai `pg_proc`
- **FAIL (`3`):**
  1. Production `main` (`5rxw4ph38`) runs Dec 13 `729f094`, missing all Phase 12–17A.29 fixes
  2. Vercel Preview (`1ya5f6zbd`) is locked behind Vercel Login + pinned to Soft Launch + lacks Supabase env vars
  3. Vercel Production lacks `NEXT_PUBLIC_SITE_URL` env configuration
- **BLOCKED (`6`):**
  1. Committing & pushing `supabase-mumbai-integration` (awaiting user approval)
  2. Controlled Preview deployment for Cloud QA (awaiting Vercel env/protection approval)
  3. Public Auth infrastructure decision (awaiting choice among Options A / B / C / D)
  4. Remote Anonymous Guest Cloud (`external.anonymous_users = false`, blocked on Turnstile + approval)
  5. Public email signup/password-reset delivery (`mailer_autoconfirm = false` with built-in SMTP requires custom domain `~₹500–₹1,000/yr` + Brevo/Resend)
  6. Enforced `Content-Security-Policy` (`NEXT_PUBLIC_ENFORCE_CSP=true`, blocked pending staging console check)
- **NOT TESTED (`5`):**
  1. Live Preview Cloud QA: Guest Jaap (local & anon cloud if enabled)
  2. Live Preview Cloud QA: Registered Jaap, `108` Mala/Diya, Offline Queue & Sync
  3. Live Preview Cloud QA: Account Transfer (`merge` / `keep_account` / `later`) & Cross-Device Restore
  4. Live Preview Cloud QA: Mobile + Desktop responsive layout, Error Boundaries & Recovery flow
  5. Remote non-production staging backup/restore verification drill
- **ACCEPTED RISK *(separated)* (`2`):**
  1. Supabase Free Plan excludes automated backups/PITR and HIBP leaked-password protection (mitigated by manual `MRJBKUP1` dumps & 8-char password policy)
  2. Local-only Bhakti Library/Journal `localStorage` storage and MCP-applied migration timestamp differences (`20261222141740`/`20261222175219`/`20261223173753` documented in `docs/SUPABASE_SETUP.md`)

**Overall Release & Cloud QA Readiness Score:** `14 PASS / (14 + 3 + 6 + 5 = 28 Active Gates) =` **`50.0%`** *(Local build/code gates alone = `14/14`)*

---

## 10. Next Recommended Phase Prompt — `Phase 17A.31`

```text
# PHASE 17A.31 — AUTHORIZED PREVIEW DEPLOYMENT & CLOUD QA VERIFICATION
## Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)

Continue from `docs/PHASE_17A_30_RELEASE_CANDIDATE_REPORT.md` on branch `supabase-mumbai-integration`.

### REQUIRED USER AUTHORIZATIONS BEFORE EXECUTION
1. Approved Git commit & push of reviewed changes to `supabase-mumbai-integration` (NOT `main`).
2. Approved Auth infrastructure choice (Option A / B / C / D from Section 3 of `docs/PHASE_17A_30_RELEASE_CANDIDATE_REPORT.md`) and any required Supabase Auth Dashboard / Cloudflare Turnstile updates.
3. Approved Vercel Preview configuration (`NEXT_PUBLIC_SOFT_LAUNCH=false`, Supabase public env vars, and temporary Preview QA bypass/access method without modifying Production `main`).
4. Explicit authorization for disposable synthetic QA test accounts (and post-QA cleanup approval before deleting them; never touch owner UUID `ee39763e-a89c-42ed-b323-0a65b9a7ad96`).

### EXECUTION TASKS
1. Commit reviewed release-candidate files cleanly on `supabase-mumbai-integration` and push to `origin/supabase-mumbai-integration`.
2. Configure Preview environment variables cleanly and deploy an updated Vercel Preview build (`maharaj-ji-ram-jyoti`, Preview target ONLY).
3. Run live browser E2E Cloud QA against the deployed Preview URL (using authorized synthetic accounts only):
   - Guest Jaap (108 Mala = 1 Digital Diya, local/cloud persistence, no duplicate auth spam).
   - Registered Jaap (login, batch sync, cross-device reload, reset_current_mala, offline queue + reconnect sync).
   - Account transfer conflict modal (`Combine both`, `Keep account`, `Decide later`) with zero data loss.
   - Cloud 40-day Sankalp, Ram Naam Wall privacy, Admin moderation, and `MRJBKUP1` encrypted backup/restore.
   - Mobile (~320px/375px) + Desktop layout, `/offline` & error recovery UI, `/robots.txt` (`Disallow: /` on Preview), and browser console check for zero Content-Security-Policy-Report-Only violations.
4. Record exact disposable QA account UUIDs for clean cascade deletion, verify owner baseline remains intact, and generate `docs/PHASE_17A_31_CLOUD_PREVIEW_QA_REPORT.md`.
5. STOP before merging into `main` or deploying to Production.
```

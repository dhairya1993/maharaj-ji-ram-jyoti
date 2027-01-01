# Phase 17A.17 — Mumbai Supabase Cloud Readiness & Migration Parity Audit Report

- **Project:** Maharaj Ji Ram Jyoti
- **Repository:** `F:\maharaj-ji-ram-jyoti`
- **Git Branch:** `supabase-mumbai-integration`
- **Observed HEAD:** `921571fa420180162d7b5baabd4b8b0b19e4a954`
- **Target Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`)
- **Organization:** `Neem_Karoli_Baba` (`hrfdeevkmndzlmdwkhte`, plan `free` / `tier_free`)
- **Region & Engine:** `ap-south-1` (Mumbai) | PostgreSQL `17.12.0.002` (`17.12` on `aarch64-unknown-linux-gnu`) | Status `ACTIVE_HEALTHY`
- **Legacy Project Left Untouched:** `yqxvprfutxmzjmixlqpm` (`ap-northeast-2`, `ACTIVE_HEALTHY`)
- **Mode:** Strictly Read-Only Audit (no SQL mutations, no migrations applied, no Auth/Vercel/Git modifications, no owner data rows read, zero secrets exposed)
- **Status Classifications Used:** `PASS`, `FAIL`, `BLOCKED`, `NOT VERIFIED`, `ACCEPTED RISK`

---

## Executive Summary

| Audit Domain | Verdict | Summary |
| :--- | :--- | :--- |
| **1. Migration Parity (Mumbai vs Local)** | **FAIL** | Remote has `9` applied migrations (`0001`–`0007`, `20261214181054`, `0009`). **Two local migrations are pending** (`20261218201500` and `20261219180000`), leaving dual-mode Cloud Jaap RPCs/tables absent on Mumbai. |
| **2. Database Security & Advisors** | **PASS (Existing) / BLOCKED (Pending)** | All `9` existing `public` tables enforce RLS; all `13` existing RPCs use `SECURITY DEFINER` with `search_path=public, pg_temp` and `postgres` ownership. HIBP Leaked Password Protection is unavailable on Free tier (`ACCEPTED RISK`). Dual-mode `is_anonymous` guards are **BLOCKED** until `20261219180000` is applied. |
| **3. Authentication Readiness** | **FAIL / NOT VERIFIED** | `/auth/v1/settings` confirms `external.email: true`, `disable_signup: false`, `mailer_autoconfirm: false`, `external.google: false`, and **`external.anonymous_users: false`** (Guest Cloud Jaap blocked remotely). Built-in SMTP cannot deliver to public recipients. Site URL, Redirect URLs, CAPTCHA, and server password policy remain `NOT VERIFIED` (Dashboard-only). |
| **4. Vercel Configuration & Deployment** | **FAIL** | Production currently points to Mumbai (`tbxnnhmkwtohcxlwhzza`), has no exposed client secrets in `.next/static`, and `PROD_CSP` header is empty on `/`. However, **`NEXT_PUBLIC_SITE_URL` is missing** in Vercel `Production` (and `Preview`), Production runs stale `8d`-old code (`5rxw4ph38`), and Preview has `NEXT_PUBLIC_SOFT_LAUNCH` + Vercel Deployment Protection. |
| **5. Free-Tier Operational Readiness** | **ACCEPTED RISK / BLOCKED** | Free plan (`tier_free`) has no automated backups or PITR, occupies both active Free project slots (`2/2`), lacks HIBP checks, and restricts built-in SMTP to org team members. |
| **Final Rollout Gate** | **NO-GO (Immediate) / CONDITIONAL GO** | **NO-GO** today for full-cloud production rollout. **CONDITIONAL GO** strictly after executing all Prerequisites in Section 7. |

---

## 1. Migration Parity Audit

### 1.1 Remote vs. Local Migration Inventory

Remote inspection via `supabase_mcp` (`list_migrations` + read-only `supabase_migrations.schema_migrations` count) verified **`9` applied migrations** on `tbxnnhmkwtohcxlwhzza`, whereas `supabase/migrations/` locally contains **`11` SQL files** (`Get-FileHash -Algorithm SHA256` verified):

| # | Local Migration Filename | Local SHA-256 | Remote Version | Remote Status | Parity Verdict |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `0001_jaap_foundation.sql` | `4F785CF8DC6EB08B6E45F2892695759F38BF0AAD1A05F191DD95A1C94B3A8185` | `20261212144942` | Applied | **PASS** |
| 2 | `0002_global_community_and_guest_import.sql` | `42CFBF9DC7A59DDBB105C2B8DEC8BC44DA796A4AF42430B890340D8E48000805` | `20261212145015` | Applied | **PASS** |
| 3 | `0003_authenticated_jaap_controls.sql` | `61E81253CCD74ED45BF30E0B8D97581067344172298AC219C17AA2D0448B1952` | `20261212145037` | Applied | **PASS** |
| 4 | `0004_sankalp_wall_privacy.sql` | `E3CF0B4991E554D85ED6B895BB63BD5A78071609BC842C56EF0682F1E1B7CDF5` | `20261212145059` | Applied | **PASS** |
| 5 | `0005_offline_queue_admin_security.sql` | `1587F02281F44FE789431610E89AA5F71E54668BDDF8AEAD68D88E73E88E2904` | `20261212145113` | Applied | **PASS** |
| 6 | `0006_harden_rpc_execute_privileges.sql` | `CECADDA81CE0F235BAC5149F1C373896F27F9E11BAE1F1AE5ED2C417A0555466` | `20261212175306` | Applied | **PASS** |
| 7 | `0007_revoke_anon_pending_wall_rpc.sql` | `8A5D7519CC05EEC4038AE66C9C1E652CA3E64F8B1C70EDA9E2FDC501D5A510E3` | `20261212175329` | Applied | **PASS** |
| 8 | `20261214181054_fix_guest_import_jsonb_key_count.sql` | `11723EDAF3C89117AA8FE20FB70E9B6050F743D9CE4C688E16ECB434D30AD2DD` | `20261214181054` | Applied | **PASS** |
| 9 | `0009_fix_guest_import_date_regex.sql` | `6AE812E3855E0ED01C9140D5256569B10104E19C871174FB75CC32D825F2EBCC` | `20261214183456` | Applied | **PASS** |
| 10 | `20261218201500_consolidate_guest_import_rpc.sql` | `E9088B84A4E213E2446710355BB11E911E60E0FAA756F7F2849823B63999D18A` | *Not Applied* | **PENDING** | **FAIL** |
| 11 | `20261219180000_dual_mode_cloud_jaap.sql` | `B0A0119921A711FBE0FA77DC59590871CF8D206277ED48E3C2635D78EBD7DF2C` | *Not Applied* | **PENDING** | **FAIL** |

> [!NOTE]
> Local `0001`–`0007` and `0009` use 4-digit prefixes while `supabase_migrations.schema_migrations` stores remote timestamp versions (`20261212...`, `20261214...`), matching the mapping established during earlier Mumbai migration runs and Phase 17A.13. Meanwhile, `20261218201500` and `20261219180000` already use 14-digit timestamp prefixes.

### 1.2 Live Remote Schema State vs. Dual-Mode Cloud Jaap Requirements

Catalog inspection of Mumbai (`tbxnnhmkwtohcxlwhzza`) confirms:
- **Database footprint:** `12 MB`, `auth_user_count = 1` (untouched owner baseline).
- **Existing `9` public tables (with live row counts only):**
  - `profiles` (`1`), `jaap_stats` (`1`), `jaap_events` (`324`), `daily_jaap_stats` (`2`), `mala_completions` (`3`), `guest_jaap_imports` (`1`), `sankalp_progress` (`0`), `sankalp_plans` (`0`), `ram_wall_submissions` (`0`).
- **Missing schema objects on Mumbai (awaiting `20261218201500` & `20261219180000`):**
  - **Table:** `public.jaap_sync_batches` is **absent** (durable batch idempotency cannot work until `20261219180000` runs).
  - **Columns on `jaap_stats`:** `last_synced_at`, `sync_version`, `recent_sync_ids`, `is_anonymous_owner` are **absent**.
  - **Columns on `guest_jaap_imports`:** `source_guest_user_id`, `resolution_strategy` are **absent**.
  - **RPCs:** `record_jaap_batch` and `transfer_guest_jaap_to_account` are **absent** (only the `13` pre-17A.16 functions exist remotely).
  - **Indexes:** Only `16` indexes currently exist in `public`; `guest_imports_source_guest_unique` and `jaap_sync_batches_user_processed_idx` are **absent**.
  - **Health Check Blind Spot (`lib/supabase-health.js`):** `/api/health` currently checks `jaap_stats`, `sankalp_plans`, `get_global_jaap_totals`, `get_approved_ram_wall`, and `get_pending_ram_wall_entries`, so it reports `schemaReady: true` on Mumbai even though `20261218201500` and `20261219180000` are unapplied (`PASS` for legacy app, false positive if misinterpreted for Phase 17A.16C/E).

---

## 2. Database Security Audit

### 2.1 Row-Level Security (RLS) & Policies

| Check | Observed Remote State | Verdict |
| :--- | :--- | :--- |
| RLS enabled on all existing public tables | All `9` tables in `public` have `rls_enabled = true`. | **PASS** |
| Existing `pg_policies` count & scope | `11` `PERMISSIVE` policies on `{authenticated}` restricting reads (`SELECT`) to `auth.uid() = user_id` on 8 tables plus `SELECT`/`INSERT`/`UPDATE` on `profiles` (`is_admin` untouched). | **PASS** |
| Anonymous-user restrictive RLS (`is_anonymous`) | Zero `RESTRICTIVE` `is_anonymous` policies exist remotely yet; awaiting migration `20261219180000` (`sankalp_plans`, `sankalp_progress`, `ram_wall_submissions`, `guest_jaap_imports`). | **BLOCKED** (by pending migration) |
| `jaap_sync_batches` RLS & policies | Table does not exist remotely yet; awaiting migration `20261219180000`. | **BLOCKED** (by pending migration) |

### 2.2 Functions, Privileges & Triggers

| Check | Observed Remote State | Verdict |
| :--- | :--- | :--- |
| Existing RPCs (`13` functions in `public`) | All `13` functions (`approve_ram_wall_entry`, `end_my_sankalp`, `get_approved_ram_wall`, `get_global_jaap_totals`, `get_pending_ram_wall_entries`, `handle_new_ram_jyoti_user`, `import_guest_jaap_snapshot`, `is_current_user_admin`, `record_one_jaap`, `reject_ram_wall_entry`, `reset_current_mala`, `start_my_sankalp`, `submit_ram_wall_entry`) are owned by `postgres`, marked `SECURITY DEFINER`, with `proconfig = ["search_path=public, pg_temp"]`. | **PASS** |
| Function `EXECUTE` ACL hygiene | `handle_new_ram_jyoti_user`: `postgres, service_role` only. `get_approved_ram_wall` & `get_global_jaap_totals`: `postgres, anon, authenticated, service_role`. Remaining `10` RPCs: `postgres, authenticated, service_role` (no `PUBLIC` or `anon` grant). | **PASS** |
| Auth user trigger | `on_auth_user_created_ram_jyoti` active on `auth.users` invoking `handle_new_ram_jyoti_user()` (`SECURITY DEFINER`). | **PASS** |
| New dual-mode RPCs & `is_anonymous` SQL guards | `record_jaap_batch`, `transfer_guest_jaap_to_account`, and `42501` anonymous-rejection guards on Sankalp/Wall/GuestImport RPCs are not yet applied remotely (`20261219180000`). | **BLOCKED** (by pending migration) |

### 2.3 Live Supabase Security & Performance Advisors (`get_advisors`)

- **`0028_anon_security_definer_function_executable` (2 findings):** `get_approved_ram_wall`, `get_global_jaap_totals`. **ACCEPTED RISK** — intentional public read-only aggregates/approved wall feeds with internal filtering (`status = 'approved'`).
- **`0029_authenticated_security_definer_function_executable` (12 findings):** Authenticated RPCs callable intentionally in place of direct table writes; all pinned to `search_path=public, pg_temp` and gated by `auth.uid()`. **ACCEPTED RISK** (note: `20261219180000` must also be verified after apply to ensure `is_anonymous` rejection holds on registered-only RPCs).
- **`auth_leaked_password_protection` (Disabled):** Supabase HaveIBeenPwned integration requires **Pro plan or above**. **ACCEPTED RISK** (Free-tier constraint).
- **Performance Advisors (`0001_unindexed_foreign_keys` on `public.sankalp_progress`; `0003_auth_rls_initplan` on `11` policies):** Non-blocking low-traffic informational warnings under current 1-user baseline. **ACCEPTED RISK** (monitor as user concurrency scales).

---

## 3. Authentication Readiness Audit

Live unauthenticated inspection of `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/settings` (`Cache-Control: no-store`) plus cross-verification against Phase 17A.14/17A.15 findings:

| Auth Configuration Item | Observed / Known Value | Source | Verdict |
| :--- | :--- | :--- | :--- |
| Email provider (`external.email`) | `true` | `/auth/v1/settings` | **PASS** |
| Signups enabled (`disable_signup`) | `false` | `/auth/v1/settings` | **PASS** |
| Email confirmation required (`mailer_autoconfirm`) | `false` | `/auth/v1/settings` | **PASS** |
| Google OAuth disabled (`external.google`) | `false` (matches UI hiding Google button) | `/auth/v1/settings` | **PASS** |
| Phone / SAML / Passkeys / other OAuth | All `false` | `/auth/v1/settings` | **PASS** |
| **Anonymous Sign-Ins (`external.anonymous_users`)** | **`false`** (disabled on Mumbai) | `/auth/v1/settings` | **FAIL** (blocks Guest Cloud Jaap mode) |
| **Public Email Delivery (SMTP / Auth Hook)** | Built-in Supabase SMTP only; restricted to org team members & low rate limits | Phase 17A.14 & 17A.15 | **FAIL / BLOCKED** (public signup confirmation & password reset emails fail to reach external devotees) |
| **Site URL** | Not returned by `/auth/v1/settings` or `supabase_mcp`; no `SUPABASE_ACCESS_TOKEN` locally | Auth public endpoint limitation | **NOT VERIFIED** (must confirm `https://maharaj-ji-ram-jyoti.vercel.app` in Dashboard) |
| **Redirect URLs (`uri_allow_list`)** | Not returned by `/auth/v1/settings` or `supabase_mcp` | Auth public endpoint limitation | **NOT VERIFIED** (must include `https://maharaj-ji-ram-jyoti.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`) |
| **CAPTCHA / Bot Protection (Turnstile)** | Not exposed by `/auth/v1/settings` | Auth public endpoint limitation | **NOT VERIFIED** (recommended before enabling public Anonymous Sign-Ins to prevent bot spam) |
| **Server Password Minimum Length** | Not returned by `/auth/v1/settings` (8 chars set in Dashboard during Phase 12.1; unchanged?) | Phase 12.1 report / Dashboard-only | **NOT VERIFIED** (re-confirm `>= 8` in Dashboard prior to launch) |

---

## 4. Vercel Configuration & Deployment Audit

Inspected read-only via `vercel env ls`, `vercel ls`, live `GET` probes against Production & Preview, and static scan of local `.next/static`:

### 4.1 Environment Variables (`vercel env ls` on `dhairyaparekhofficial/maharaj-ji-ram-jyoti`)

| Scope | Observed Environment Variables (Values Hidden) | Age | Audit Assessment |
| :--- | :--- | :--- | :--- |
| **Production** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `POSTGRES_*` (`URL`, `PRISMA_URL`, `URL_NON_POOLING`, `USER`, `HOST`, `PASSWORD`, `DATABASE`, `POOLER_HOST`) | `8d ago` (`2026-12-12`) | **FAIL (Incomplete):** `NEXT_PUBLIC_SITE_URL` is **absent** in Production; `NEXT_PUBLIC_SOFT_LAUNCH` is absent (defaults off). |
| **Preview** | `NEXT_PUBLIC_SOFT_LAUNCH` only | `2d ago` | **BLOCKED (for Full-Cloud Staging QA):** Missing `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL`, and pinned to Soft Launch mode. |
| **Local `.env.local`** | `NEXT_PUBLIC_SUPABASE_URL=https://tbxnnhmkwtohcxlwhzza.supabase.co`, `NEXT_PUBLIC_ANON`/`PUBLISHABLE` present, `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app`, `NEXT_PUBLIC_SOFT_LAUNCH` empty | Current | **PASS** (matches intended Production config, never committed). |

### 4.2 Live Deployment & Security Checks

| Check | Observed Evidence | Verdict |
| :--- | :--- | :--- |
| Production target & `/api/health` | `https://maharaj-ji-ram-jyoti.vercel.app/` returns HTTP `200`; bundle references `https://tbxnnhmkwtohcxlwhzza.supabase.co`; `/api/health` returns `{"status":"ok","service":"maharaj-ji-ram-jyoti","application":"healthy","supabase":{"configured":true,"reachable":true,"authAvailable":true,"schemaReady":true,"schemaStatus":"ready"}}`. | **PASS** (connectivity to Mumbai) |
| Production code currency | Active Production alias points to deployment `5rxw4ph38` (`8d ago`, pre-Phase 12/17 code without `NEXT_PUBLIC_SITE_URL` or Phase 17A.16 dual-mode Cloud Jaap). | **FAIL** (stale deployment) |
| Production CSP header | HTTP response header `PROD_CSP` on `GET /` returned empty. | **FAIL / WARNING** (verify `next.config.*` security headers in current local branch before rollout) |
| Preview SEO exclusion | Latest Preview (`1ya5f6zbd`, `2m` at audit time) returns Vercel Protected Deployment wall; `app/robots.ts` & `lib/seo.js` return `disallow: '/'` and empty sitemap when `VERCEL_ENV === 'preview'`. | **PASS** |
| Client bundle secret scan (`.next/static`) | Single match (`BUNDLE_SECRET_MATCHES=1` in `0w4dw1mame_sn.js`) verified as benign `@supabase/supabase-js` SDK check (`startsWith("sb_publishable_")||a.startsWith("sb_secret_")`). Zero exposed keys or `service_role` tokens. | **PASS** |

---

## 5. Free-Tier Limitations & Risk Register

| Constraint | Current Limit / Behavior (`tier_free`) | Impact on Maharaj Ji Ram Jyoti | Classification |
| :--- | :--- | :--- | :--- |
| **Automated Backups & PITR** | Unavailable on Supabase Free plan (`docs/BACKUP_AND_RECOVERY.md`). | Any accidental destructive change or corruption cannot be restored by Supabase PITR; requires pre-migration external `pg_dump` (`MRJBKUP1` or `age` AEAD) + Git migrations. | **ACCEPTED RISK** (mitigated by mandatory encrypted pre-migration dump) |
| **Active Free Project Slots** | `2 / 2` active Free projects used (`tbxnnhmkwtohcxlwhzza` Mumbai + `yqxvprfutxmzjmixlqpm` Seoul). | Cannot spin up a new remote Supabase cloud staging project on Free plan without pausing unused `yqxvprfutxmzjmixlqpm` (left untouched here) or using Docker local Supabase. | **BLOCKED** (for remote cloud staging without pausing legacy Seoul) |
| **Built-in Auth Email (SMTP)** | Strictly restricted to Supabase org team members; low hourly cap. | External public users **cannot** receive signup confirmation or password reset emails under `mailer_autoconfirm: false`. Per Phase 17A.15, true public email delivery at near-zero cost requires a verified custom domain (`~₹500–₹1,000/yr`) + Resend/Brevo/SMTP2GO/etc. | **BLOCKED** (for ₹0 public email signup/reset) |
| **HIBP Leaked Password Check** | Supabase Auth HIBP toggle gated to Pro plan (`$25/mo`). | Compromised passwords are not rejected server-side; mitigated partially by `>= 8` char minimum and user-controlled passphrases. | **ACCEPTED RISK** |
| **Anonymous User Table Growth** | Anonymous sign-ins create rows in `auth.users` and `jaap_stats` that persist unless cleaned up or rate-limited. | Bot traffic could inflate `auth.users` / `jaap_stats` and global totals without Turnstile CAPTCHA enabled in Supabase Auth. | **BLOCKED** (until CAPTCHA + rate limits are verified before turning on `anonymous_users`) |

---

## 6. Outstanding Blockers Before Full-Cloud Production Rollout

| ID | Severity | Status | Blocker & Observed Evidence |
| :--- | :--- | :--- | :--- |
| **BLK-01** | **CRITICAL** | **FAIL** | **Two unapplied SQL migrations on Mumbai:** `20261218201500_consolidate_guest_import_rpc.sql` and `20261219180000_dual_mode_cloud_jaap.sql` are absent on `tbxnnhmkwtohcxlwhzza`. Deploying Phase 17A.16C/E client code before applying them will fail `record_jaap_batch`, `transfer_guest_jaap_to_account`, and `jaap_sync_batches` writes. |
| **BLK-02** | **CRITICAL** | **FAIL** | **Public Auth Email Delivery Unavailable:** `mailer_autoconfirm = false` on Mumbai while built-in SMTP only sends to org members. Public user signup confirmation and password recovery emails cannot work until Custom SMTP or a Send Email Auth Hook + verified domain is configured. |
| **BLK-03** | **HIGH** | **FAIL** | **Supabase Anonymous Sign-Ins Disabled (`external.anonymous_users: false`):** Guest Cloud Jaap mode cannot create cloud anonymous sessions against Mumbai until enabled in Dashboard (paired with Turnstile CAPTCHA). |
| **BLK-04** | **HIGH** | **NOT VERIFIED** | **Auth Dashboard Security & URLs Unverified:** Site URL (`https://maharaj-ji-ram-jyoti.vercel.app`), Redirect URLs (`/auth/callback`), CAPTCHA protection, and server password minimum length (`>= 8`) cannot be read via `/auth/v1/settings` and require direct Dashboard verification. |
| **BLK-05** | **MEDIUM** | **FAIL** | **Missing `NEXT_PUBLIC_SITE_URL` in Vercel Production & Stale Deployment:** Vercel `Production` env lacks `NEXT_PUBLIC_SITE_URL` (needed for canonical metadata/sitemap/JSON-LD/auth redirects) and runs `8d`-old build `5rxw4ph38`. |
| **BLK-06** | **MEDIUM** | **BLOCKED** | **No Live Remote Full-Cloud Staging Verification Yet:** All Phase 17A.16D/E two-tab E2E tests ran against local Docker Supabase; Preview on Vercel is currently pinned to `NEXT_PUBLIC_SOFT_LAUNCH` without Supabase env vars. |

---

## 7. Exact Rollout & Rollback Prerequisites

### 7.1 Pre-Rollout Mandatory Sequence (Do Not Reorder)

1. **Take Verified Encrypted Pre-Migration Backup of Mumbai (`tbxnnhmkwtohcxlwhzza`):**
   - Because `tier_free` lacks PITR/daily backups (`docs/BACKUP_AND_RECOVERY.md`), run `pg_dump` (`--schema=public --format=custom --no-owner --no-acl`) using an ephemeral direct connection URI, encrypt via `lib/backup-crypto.js` (`MRJBKUP1` AES-256-GCM + HMAC-SHA256) or `age -p`, generate a detached `.sha256` manifest, verify integrity + decryption locally, and store the passphrase separately from the dump file.
   - Also export the current Auth Dashboard configuration screenshot/JSON and note the untouched owner baseline (`auth_user_count = 1`, `jaap_events = 324`, etc.).
2. **Apply Pending Migrations Sequentially on Mumbai (Explicit Owner Approval Required):**
   - Apply `20261218201500_consolidate_guest_import_rpc.sql`, then `20261219180000_dual_mode_cloud_jaap.sql`.
   - Immediately verify via read-only catalog checks: `schema_migrations` count = `11`, `public.jaap_sync_batches` exists with `rls_enabled = true`, new `RESTRICTIVE` `is_anonymous` policies exist, `record_jaap_batch` & `transfer_guest_jaap_to_account` have `SECURITY DEFINER`, `search_path=public, pg_temp`, and `authenticated`-only `EXECUTE` grants.
3. **Configure & Verify Supabase Auth Dashboard (`tbxnnhmkwtohcxlwhzza`):**
   - Verify **Site URL** = `https://maharaj-ji-ram-jyoti.vercel.app`.
   - Verify **Redirect URLs** include `https://maharaj-ji-ram-jyoti.vercel.app/auth/callback` (and staging/Preview callback URLs if testing there).
   - Confirm **Password minimum length** `>= 8` and **Google OAuth** remains `disabled`.
   - Configure **CAPTCHA** (Cloudflare Turnstile free tier recommended) *before* enabling **Allow anonymous sign-ins** (`external.anonymous_users = true`).
   - Configure **Custom SMTP / Send Email Auth Hook** with a verified sender domain so `mailer_autoconfirm = false` emails reach public devotees reliably.
4. **Update Vercel Environment Variables & Commit/Push Approved Code:**
   - Set `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` in Vercel `Production` (ensure `NEXT_PUBLIC_SOFT_LAUNCH` remains unset/`false` in `Production`).
   - Commit and push the verified local `supabase-mumbai-integration` branch changes only when approved by the owner.
5. **Pre-Promotion Staging / Preview Smoke Test (Discretionary or Non-Soft-Launch Preview):**
   - Verify full-cloud Guest Jaap, batch sync (`jaap_sync_batches`), Guest-to-Registered transfer, signup confirmation email delivery, password reset callback, and CSP/security headers (`next.config.*`) before switching Production traffic.

### 7.2 Rollback Prerequisites & Procedure

- **Application / Frontend Rollback (Vercel Instant Rollback):**
  - If a newly deployed Production build fails post-release, immediately promote the previous stable Production deployment (`5rxw4ph38` or prior verified deployment) in Vercel Dashboard (`vercel rollback` / Instant Rollback). Notice `20261218201500` and `20261219180000` are **additive** to existing columns/tables (`jaap_stats`, `guest_jaap_imports`, `jaap_sync_batches`), so pre-17A.16 legacy RPCs (`record_one_jaap`, `reset_current_mala`, `get_global_jaap_totals`) remain compatible with the schema if `record_one_jaap` is kept intact — **except** any anonymous user created after enabling `anonymous_users` should have `anonymous_users` toggled back `OFF` if rolling back Guest Cloud.
- **Auth Configuration Rollback:**
  - Toggle **Allow anonymous sign-ins** back to `false` in Supabase Dashboard if bot abuse or guest-session defects occur; existing registered email/password users remain unaffected.
- **Database Rollback (Forward-Only Preferred; Backup Restore for Emergencies):**
  - **Never** run ad-hoc `DROP TABLE` / `DROP COLUMN` against live Mumbai data (`jaap_sync_batches`, `jaap_stats.sync_version`). Fix forward with a corrective migration if an RPC/policy bug appears.
  - For catastrophic database failure, follow `docs/BACKUP_AND_RECOVERY.md` Section 4: provision a clean target/branch DB, replay versioned migrations sequentially, and restore `public` data only after verifying the SHA-256 checksum + AEAD tag on the pre-migration encrypted dump and matching `auth.users` IDs.

---

## 8. Final Decision

### **NO-GO** for immediate Production rollout today (`CONDITIONAL GO` once prerequisites are met)

- **Why NO-GO today:** Deploying the current local full-cloud application to Production right now would break guest/batch Jaap writes (missing `20261218201500` & `20261219180000` on Mumbai), fail Guest Cloud session creation (`external.anonymous_users = false`), fail public user signup confirmation and password recovery email delivery (built-in SMTP team-only restriction), and omit `NEXT_PUBLIC_SITE_URL` from Vercel Production.
- **Path to CONDITIONAL GO:** Once the pre-migration encrypted `pg_dump` backup is captured, migrations `20261218201500` and `20261219180000` are applied and verified on `tbxnnhmkwtohcxlwhzza`, Supabase Auth Dashboard (URLs, min password `>= 8`, CAPTCHA + Anonymous Sign-Ins, and verified public SMTP/Auth Hook) is confirmed, `NEXT_PUBLIC_SITE_URL` is configured on Vercel Production, and a post-migration cloud smoke check passes with disposable test accounts, the platform meets release readiness for full-cloud launch.

# Phase 17A.13 — Supabase Cloud Production Readiness Audit

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch / HEAD:** `supabase-mumbai-integration` (`688ba929c7461926d6e2bc64f67ab88911f7d53e`)  
**Target Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`, PostgreSQL `17.12.0.002`, status `ACTIVE_HEALTHY`)  
**Organization:** `Neem_Karoli_Baba` (`hrfdeevkmndzlmdwkhte`, plan `free` / `tier_free`)  
**Audit Mode:** Strictly read-only (`0` migrations applied, `0` DB/Auth/Vercel/Git mutations, `0` owner personal rows accessed)

---

## Executive Decision: **NO-GO** (Pending Blockers Resolution)

Database schema security, RLS isolation, and `SECURITY DEFINER` RPC hardening on Mumbai `tbxnnhmkwtohcxlwhzza` **PASS** inspection. However, Full Cloud Production enablement is **NO-GO** today due to one **critical operational blocker** (Supabase's built-in SMTP service only delivers emails to organization team members and cannot deliver signup confirmations or password resets to public users), unverified Dashboard-only Auth URL/CAPTCHA/SMTP settings, `1` pending parity migration (`20261218201500`), `2/2` Free project slot saturation blocking cloud staging, and untested live inbox Auth / HTTPS PWA flows on the current `688ba92` codebase.

---

## 1. Migration Review & Parity (`0001` – `20261218201500`)

| Check Item | Status | Observed Evidence |
| :--- | :--- | :--- |
| **Remote vs. Local Migration Parity** | **BLOCKED** | Local `supabase/migrations/` contains **`10`** files (`0001`–`0007`, `0009`, `20261214181054`, `20261218201500`). Remote `supabase_migrations.schema_migrations` on `tbxnnhmkwtohcxlwhzza` has **`9`** applied rows (`20261212144942` through `20261214183456`). **`20261218201500_consolidate_guest_import_rpc.sql` is pending.** |
| **Pending Migration Dependencies** | **PASS** | `20261218201500` depends only on `public.jaap_stats`, `public.guest_jaap_imports`, `public.daily_jaap_stats`, `public.mala_completions`, and role `authenticated` — all verified present in Mumbai. |
| **Function Definition Parity** | **PASS** | Live `pg_get_functiondef` of `public.import_guest_jaap_snapshot(p_migration_id uuid, p_snapshot jsonb)` in `tbxnnhmkwtohcxlwhzza` already matches `20261218201500` (because `0009` ran after `20261214181054` remotely under timestamp `20261214183456`), making `20261218201500` a safe, forward-only CLI ordering consolidation. |
| **JSONB Key Limit** | **PASS** | Enforces `(select count(*) from jsonb_object_keys(v_daily)) > 4000` (PostgreSQL 17-compatible). |
| **Strict ISO Date Validation** | **PASS** | Rejects keys not matching `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, non-numeric or negative values, and impossible calendar dates via `v_day.key::date` cast (rolls back atomically). |
| **Duplicate Import Prevention** | **PASS** | Uses `unique(user_id, migration_id)` on `public.guest_jaap_imports` (`on conflict (user_id, migration_id) do nothing returning id into v_imported_id`); retries return `duplicate: true` without incrementing totals. |
| **Function Privileges & `search_path`** | **PASS** | Sets `SECURITY DEFINER`, `set search_path = public, pg_temp`, `revoke all ... from public, anon`, and `grant execute ... to authenticated`. |
| **Existing Production Data Compatibility** | **PASS** | Idempotent `CREATE OR REPLACE FUNCTION` + privilege statements only; alters zero tables, constraints, triggers, or existing rows. |

---

## 2. Database Security Audit (`pg_class`, `pg_policies`, `pg_proc`, `pg_trigger`, Advisors)

| Security Control | Status | Verified Details |
| :--- | :--- | :--- |
| **Row Level Security (`9/9` tables)** | **PASS** | `profiles`, `jaap_stats`, `jaap_events`, `daily_jaap_stats`, `mala_completions`, `guest_jaap_imports`, `sankalp_plans`, `sankalp_progress`, `ram_wall_submissions` all have `relrowsecurity = true`. |
| **Table Grants vs. Policies** | **PASS** | Although Supabase schema defaults grant table ACLs (`arwdDxtm`) to `anon`/`authenticated`, **RLS default-deny blocks all unpermitted access**. `pg_policies` contains **`11` policies**, all restricted to `{authenticated}` with `auth.uid() = user_id`: `SELECT`-only on `8` tables, and `SELECT`/`INSERT`/`UPDATE` on `profiles`. Zero `anon` policies and zero direct `INSERT`/`UPDATE`/`DELETE` policies exist on Jaap, Sankalp, or Ram Wall tables. |
| **`SECURITY DEFINER` Functions (`13/13`)** | **PASS** | All `13` functions in `public` are owned by `postgres`, marked `SECURITY DEFINER`, pinned with `search_path=public, pg_temp`, and have `PUBLIC` revoked. |
| **Anonymous Access Surface** | **PASS** | Only `get_global_jaap_totals()` and `get_approved_ram_wall()` grant `EXECUTE` to `anon` (read-only aggregates and approved text entries; zero PII or user IDs). All `10` mutation/private RPCs revoke `anon`. |
| **Authenticated & Admin Role Checks** | **PASS** | Every user RPC verifies `auth.uid() is not null`. Admin RPCs (`get_pending_ram_wall_entries`, `moderate_ram_wall_entry`) enforce `coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin'` (SQLSTATE `42501`); `app_metadata` is server/service-role managed and not user-editable. |
| **Auth Signup Trigger Ownership** | **PASS** | Trigger `on_auth_user_created_ram_jyoti` on `auth.users` invokes `public.handle_new_ram_jyoti_user()` (`owner = postgres`, `SECURITY DEFINER`, `search_path=public, pg_temp`), whose `EXECUTE` ACL is restricted to `postgres` and `service_role` (`anon` and `authenticated` revoked). |
| **Security Advisors (`get_advisors` / `get_issues`)** | **ACCEPTED RISK** | `0028_anon_security_definer_function_executable` (`2` intentional public read RPCs) — **ACCEPTED RISK**. `0029_authenticated_security_definer_function_executable` (`12` intentional auth-gated RPCs) — **ACCEPTED RISK**. `auth_leaked_password_protection` (Disabled — HIBP requires Supabase Pro) — **ACCEPTED RISK** at `₹0` Free tier. |
| **Performance Advisors & Legacy Schema Note** | **ACCEPTED RISK** | `11` policies flag `0003_auth_rls_initplan` (`auth.uid()` vs `(select auth.uid())`), and unused legacy `0001` table `sankalp_progress` (`0` rows) flags `0001_unindexed_foreign_keys` and is outside `delete_my_personal_seva_data()` (which also retains `profiles` + `auth.users`). Neither weakens isolation. |

---

## 3. Authentication Readiness (`tbxnnhmkwtohcxlwhzza`)

Verified against live `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/settings`, local `.env.local` presence (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`), and official Supabase documentation:

| Auth Dimension | Status | Evidence & Readiness Gap |
| :--- | :--- | :--- |
| **Email Signup Enabled** | **PASS** | Live `/auth/v1/settings`: `external.email = true`, `disable_signup = false`. |
| **Email Confirmation Required** | **PASS** | Live `/auth/v1/settings`: `mailer_autoconfirm = false` (users must verify email before signing in). |
| **Google OAuth Disabled** | **PASS** | Live `/auth/v1/settings`: `external.google = false`, aligned with `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=false`. |
| **Built-in SMTP for Public Users** | **FAIL / BLOCKER** | Official Supabase Auth docs ([Testing Auth Flows](https://supabase.com/docs/guides/auth/testing-auth-flows), [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)): without Custom SMTP, Supabase's built-in email service **only delivers to organization team members** (`email_address_not_authorized` for external signups), has no delivery SLA, and enforces a strict project-wide hourly cap. Public signup confirmation and password recovery **cannot function** for devotees until Custom SMTP (or Send Email Auth Hook) is configured. |
| **Site URL & Redirect URLs** | **BLOCKED** | Not exposed by `/auth/v1/settings` or `supabase_mcp`. Must be inspected and set in Supabase Dashboard (**Authentication → URL Configuration**) to `https://maharaj-ji-ram-jyoti.vercel.app` and allowlisted `https://maharaj-ji-ram-jyoti.vercel.app/**`. |
| **Password Policy & Leaked Password Protection** | **ACCEPTED RISK / BLOCKED** | `auth_leaked_password_protection` is disabled (Pro plan required). Current remote minimum password length (documented as `8` in Phase 12.1) is not directly readable via `/auth/v1/settings`; re-confirm `>= 8` in Dashboard (**Authentication → Providers → Email**). |
| **CAPTCHA Protection** | **BLOCKED / NOT TESTED** | CAPTCHA enabled/disabled state is not exposed via `/auth/v1/settings` or `supabase_mcp`. Must be verified in Dashboard; if Turnstile/hCaptcha is enabled remotely, frontend widgets would also be required. |
| **Live Email Flows (Signup, Recovery, Invalid/Expired Links)** | **NOT TESTED** | Requires **disposable non-owner test accounts + real external email inboxes** once Custom SMTP and Redirect URLs are configured on Staging/Preview. |

---

## 4. Backup & Disaster Recovery Readiness

Inspected [docs/BACKUP_AND_RECOVERY.md](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md) and [docs/PHASE_17B_LOCAL_RECOVERY_REPORT.md](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17B_LOCAL_RECOVERY_REPORT.md):

| Recovery Dimension | Status | Assessment |
| :--- | :--- | :--- |
| **Public Schema & Data Backup (`MRJBKUP1`)** | **PASS (Local) / NOT TESTED (Remote Staging)** | Authenticated encryption (`lib/backup-crypto.js`: `scrypt` + `HKDF-SHA256` -> independent `AES-256-GCM` + `HMAC-SHA256` + detached SHA-256) and `pg_dump --schema=public` restore drill **PASSED** locally in Phase 17B/17A.5. Remote staging restore remains **NOT TESTED**. |
| **Managed Daily Backups & PITR** | **ACCEPTED RISK (Unavailable on Free)** | Official Supabase Backups docs confirm automated daily backups and Point-in-Time Recovery (PITR) are **not available on the Free Plan** (require Pro Plan `$25/mo`; PITR add-on also requires Small compute + `$100–$400/mo` depending on retention). |
| **Auth Users & Identities Recovery** | **ACCEPTED RISK** | `pg_dump --schema=public` excludes `auth.users`; all `9` public tables carry FK references to `auth.users(id)`. Cold restore into a fresh Free project requires Auth Admin provisioning + user password resets (password hashes are not exportable on Free tier). |
| **Migrations & Trigger Portability** | **BLOCKED (1 Pending)** | Clean `0001`–`20261218201500` rebuild passed locally (`Phase 17B`). Applying `20261218201500` to Mumbai brings remote DB into full portability parity. |

---

## 5. Free-Tier Cost, Quotas & Operational Risks (`tier_free`)

Verified against `get_organization` (`tier_free`), `list_projects`, live `pg_database_size` (`12 MB`, `0` buckets), and official Supabase documentation:

| Limit / Behavior | Free Plan Allowance | Current Usage / Operational Risk for Public Devotional Launch |
| :--- | :--- | :--- |
| **Database Size** | **500 MB** data (`1 GB` disk) | Currently **`12 MB`** (`PASS`). Exceeding `500 MB` triggers automatic **read-only mode** (`cannot execute INSERT in a read-only transaction`), blocking Jaap/Sankalp/Wall writes until vacuumed/trimmed or upgraded to Pro. |
| **Monthly Active Users (MAU)** | **50,000 MAU / billing cycle** | Sufficient for initial community launch; exceeding quota triggers Fair Use notifications / grace period / potential `402` service restriction if sustained. |
| **Egress** | **5 GB uncached + 5 GB cached / month** | Currently low (images served via Vercel `public/images/`, not Supabase Storage). Heavy uncached REST/Auth polling at scale must remain under `5 GB`. |
| **File Storage** | **1 GB (`744 GB-Hrs`), `0` buckets used** | **`PASS`** (`0` buckets used; devotional artwork lives in Git). |
| **Active Project Slot Limit** | **2 active Free projects / org** | **BLOCKED (`2/2` used):** `tbxnnhmkwtohcxlwhzza` (Mumbai) + `yqxvprfutxmzjmixlqpm` (Seoul) are both `ACTIVE_HEALTHY`, blocking creation of a dedicated Free cloud staging project in `Neem_Karoli_Baba`. |
| **Inactivity Auto-Pause** | **May pause after 7 days of low activity** | **ACCEPTED RISK:** Supabase pauses Free projects exhibiting low activity over 7 days until manually restored in Dashboard (Vercel Soft Launch or zero-DB traffic periods risk pausing Mumbai if unmonitored). |
| **Auth Email / Custom SMTP** | **Built-in SMTP = team members only + low hourly cap** | **CRITICAL RISK / BLOCKER:** Public signups fail without Custom SMTP (`30/hr` default cap once Custom SMTP is configured, adjustable). Custom SMTP providers (Resend/Brevo/SES) also typically require a verified sending domain DNS (`SPF`/`DKIM`/`DMARC`), which `.vercel.app` alone does not provide. |
| **Backups, HIBP & Support SLA** | **No automated backups, no PITR, no HIBP, no support SLA** | **ACCEPTED RISK** unless upgraded to Pro (`$25/mo`), mitigated by scheduled external encrypted `pg_dump` + manual export. |

---

## 6. Exact Blockers & Required Approval Sequence

### Exact Blockers Before Production Cloud Enablement

1. **[CRITICAL] Configure Custom SMTP (or Send Email Auth Hook):** Built-in SMTP blocks non-team user emails (`email_address_not_authorized`). Requires choosing an SMTP provider (plus sender domain or verified sender identity) to stay functional under `mailer_autoconfirm = false`.
2. **[HIGH] Verify & Set Dashboard Auth Configuration:** Inspect and update `tbxnnhmkwtohcxlwhzza` **Authentication → URL Configuration** (`Site URL = https://maharaj-ji-ram-jyoti.vercel.app`, `Redirect URLs` including `https://maharaj-ji-ram-jyoti.vercel.app/**`), verify password minimum length (`>= 8`), and confirm CAPTCHA setting.
3. **[HIGH] Apply Pending Migration `20261218201500`:** Take an encrypted pre-migration `pg_dump` snapshot, then apply `supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql` onto Mumbai `tbxnnhmkwtohcxlwhzza` for clean CLI parity.
4. **[HIGH] Unblock Cloud Staging & Execute Live E2E Auth/PWA QA:** Pause/retire legacy Seoul `yqxvprfutxmzjmixlqpm` (or use a separate org) to free a slot, verify full-cloud Preview/Staging flows with **disposable non-owner test accounts + real email inboxes** (signup confirmation, password reset, expired recovery links, guest import Cancel/Confirm, Sankalp, Wall moderation, HTTPS offline sync), and clean up disposable QA users afterward.
5. **[HIGH] Align Vercel Production Env & Git `main`:** Confirm Vercel `Production` env vars target Mumbai `tbxnnhmkwtohcxlwhzza` (not Seoul), set `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app`, set `NEXT_PUBLIC_SOFT_LAUNCH=false`, commit/push `supabase-mumbai-integration`, and merge to `main`.

### Required Owner Approval Sequence

1. **Approval 1 — Auth & SMTP Strategy:** Decide Custom SMTP provider / sending domain approach (or explicitly review `₹0` email options), and authorize verifying/updating Dashboard **URL Configuration**, password policy, and CAPTCHA settings on `tbxnnhmkwtohcxlwhzza`.
2. **Approval 2 — Retire/Pause Legacy Seoul `yqxvprfutxmzjmixlqpm`:** Free 1 of 2 Free-plan slots for isolated Mumbai staging (`ap-south-1`).
3. **Approval 3 — Apply Pending Migration `20261218201500`:** Capture pre-migration encrypted dump, then execute `20261218201500_consolidate_guest_import_rpc.sql` on Mumbai `tbxnnhmkwtohcxlwhzza`.
4. **Approval 4 — Live Full-Cloud Preview / Staging QA:** Authorize disposable test accounts + real inbox tests (never owner UUID `ee39763e-a89c-42ed-b323-0a65b9a7ad96`), followed by authorized QA cleanup.
5. **Approval 5 — Git Promotion & Production Deployment:** Commit & push verified changes, merge to `main`, update Vercel Production env vars (`NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_SITE_URL`, verified Mumbai credentials), deploy, and run read-only smoke verification (`/api/health`, `/robots.txt`, `/sitemap.xml`).

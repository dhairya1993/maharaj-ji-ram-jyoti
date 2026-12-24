# Phase 17A.18 — Maharaj Ji Ram Jyoti Final Launch Preparation Report

- **Project:** Maharaj Ji Ram Jyoti
- **Repository:** `F:\maharaj-ji-ram-jyoti`
- **Branch / Base HEAD:** `supabase-mumbai-integration` (`921571fa420180162d7b5baabd4b8b0b19e4a954`)
- **Target Database:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`, PostgreSQL `17.12.0.002`, Supabase `tier_free`)
- **Canonical Production URL:** `https://maharaj-ji-ram-jyoti.vercel.app`
- **Safety Scope:** Local preparation & health-probe hardening only (`0` remote migrations executed, `0` Auth/SMTP/Vercel/Domain mutations, `0` Git commits/pushes/deployments, `0` owner data reads/exports).

---

## 1. Launch Blockers Summary (From Phases 17A.13–17A.17)

| ID | Blocker | Severity | Current Status |
| :--- | :--- | :--- | :--- |
| **BLK-01** | Pending SQL migrations `20261218201500` and `20261219180000` not applied on Mumbai (`tbxnnhmkwtohcxlwhzza`) | **CRITICAL** | Unapplied; verified live via upgraded `checkSupabaseHealth()` (`schemaReady: false, schemaStatus: "migration_pending"`) |
| **BLK-02** | Public email delivery unavailable on built-in Supabase SMTP under `mailer_autoconfirm = false` | **CRITICAL** | Built-in SMTP only sends to org team members (`email_address_not_authorized` for public devotees) |
| **BLK-03** | Anonymous Sign-Ins disabled on Mumbai (`external.anonymous_users: false`) | **HIGH** | Blocks Guest Cloud Jaap mode remotely until enabled (should be paired with CAPTCHA before public open) |
| **BLK-04** | Turnstile CAPTCHA / Dashboard Site URL / Redirect URLs / server `password_min_length >= 8` unverified remotely | **HIGH** | Dashboard-only (`NOT VERIFIED` via `/auth/v1/settings`); enabling Auth CAPTCHA also requires adding `captchaToken` wiring in [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) |
| **BLK-05** | Missing `NEXT_PUBLIC_SITE_URL` in Vercel `Production` & stale Production deployment (`5rxw4ph38`, `8d` old, no `CSP` header) | **MEDIUM** | Local [`next.config.ts`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts) & [`app/layout.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx) ready, awaiting Vercel env var update + approved deploy |
| **BLK-06** | Pre-migration encrypted Mumbai backup & post-migration live cloud E2E verification pending | **MEDIUM** | Required on Free plan before executing remote DDL |

---

## 2. Migration & Backup Sequence (Preparation Only — Do Not Execute Yet)

### 2.1 Dependency Analysis & Execution Order

Apply the two pending migrations in strict chronological timestamp order **only after** capturing and verifying an encrypted pre-migration backup:

1. **Step A — `supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql` (First)**
   - **Dependencies:** Requires `0001`–`0009` (already applied on Mumbai).
   - **Purpose:** Forward-only idempotent consolidation of `public.import_guest_jaap_snapshot(uuid, jsonb)` preserving PG17 `jsonb_object_keys()` limit (`<= 4000`) and strict POSIX date regex `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, scoped to `authenticated` (`SECURITY DEFINER`, `search_path = public, pg_temp`).
2. **Step B — `supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql` (Second)**
   - **Dependencies:** Requires `20261218201500` and `auth.users.is_anonymous` (standard in Supabase PostgreSQL `17.12`).
   - **Additive Schema & Security Changes:**
     - Extends `public.jaap_stats` (`last_synced_at`, `sync_version`, `recent_sync_ids`, `is_anonymous_owner`).
     - Creates `public.jaap_sync_batches` with `PRIMARY KEY (user_id, batch_id)`, `delta CHECK (between 1 and 10000)`, `jaap_sync_batches_user_processed_idx`, and `jaap_sync_batches_select_own` RLS policy.
     - Extends `public.guest_jaap_imports` (`source_guest_user_id`, `resolution_strategy CHECK ('merge', 'keep_account')`) + partial unique index `guest_imports_source_guest_unique`.
     - Updates `handle_new_ram_jyoti_user()`, `get_global_jaap_totals()` (excludes `is_anonymous_owner = true`), `record_one_jaap(uuid)`, `reset_current_mala()`, `import_guest_jaap_snapshot(uuid, jsonb)`.
     - Creates `record_jaap_batch(uuid, integer, date)`, `transfer_guest_jaap_to_account(uuid, uuid, jsonb, text, jsonb)`, `get_my_ram_wall_submissions()`, `moderate_ram_wall_entry(uuid, text)` (`SECURITY DEFINER`, `search_path = public, pg_temp`, `authenticated`-only grants, `42501` anonymous guards on registered-only flows).
     - Adds `RESTRICTIVE` `is_anonymous` RLS policies on `sankalp_plans`, `ram_wall_submissions`, and `guest_jaap_imports`.

### 2.2 Pre-Migration Backup, Encryption & Integrity Verification Procedure

Because Supabase `tier_free` lacks automated daily backups and PITR ([`docs/BACKUP_AND_RECOVERY.md`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md)), complete the following before touching Mumbai DDL (supplying `DB_DIRECT_URL` and `MRJ_BACKUP_PASSPHRASE` (`>= 24` chars) in ephemeral shell memory only; never log, echo, commit, or store passphrases beside backups):

```bash
# 1. Logical custom-format dump of public schema (non-destructive read)
DUMP_TS=$(date -u +%Y%m%dT%H%M%SZ)
pg_dump "$DB_DIRECT_URL" \
  --schema=public \
  --format=custom \
  --no-owner \
  --no-acl \
  --file="ram_jyoti_mumbai_pre17a16_${DUMP_TS}.dump"

# 2. Authenticate + encrypt with MRJBKUP1 (AES-256-GCM + independent HMAC-SHA256) and sidecar .sha256
node scripts/backup-archive.mjs encrypt \
  "ram_jyoti_mumbai_pre17a16_${DUMP_TS}.dump" \
  "ram_jyoti_mumbai_pre17a16_${DUMP_TS}.dump.mrjbkup"

# 3. Verify SHA-256 + HMAC/GCM tag integrity by test-decrypting into a scratch verify file, then shred unencrypted artifacts
node scripts/backup-archive.mjs decrypt \
  "ram_jyoti_mumbai_pre17a16_${DUMP_TS}.dump.mrjbkup" \
  "verify_restore_${DUMP_TS}.dump"

cmp -s "ram_jyoti_mumbai_pre17a16_${DUMP_TS}.dump" "verify_restore_${DUMP_TS}.dump"
rm -f "ram_jyoti_mumbai_pre17a16_${DUMP_TS}.dump" "verify_restore_${DUMP_TS}.dump"
```

*(Note: Alternatively encrypt with `age -p` + `sha256sum`, store encrypted archive + `.sha256` offline separately from the passphrase, and record the untouched owner baseline counts plus an Auth Dashboard config export.)*

### 2.3 Post-Migration Read-Only SQL Verification Queries

Execute read-only catalog checks against Mumbai immediately after applying `20261218201500` and `20261219180000`:

```sql
-- 1. Confirm 11 migrations total and presence of the two new timestamps
select version from supabase_migrations.schema_migrations order by version;

-- 2. Confirm new tables, columns, primary keys, partial unique index, and CHECK constraints
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'jaap_sync_batches')
    or (table_name = 'jaap_stats' and column_name in ('last_synced_at', 'sync_version', 'recent_sync_ids', 'is_anonymous_owner'))
    or (table_name = 'guest_jaap_imports' and column_name in ('source_guest_user_id', 'resolution_strategy'))
  )
order by table_name, column_name;

select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid in ('public.jaap_sync_batches'::regclass, 'public.guest_jaap_imports'::regclass);

select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and indexname in ('jaap_sync_batches_user_processed_idx', 'guest_imports_source_guest_unique');

-- 3. Confirm RLS enabled and RESTRICTIVE is_anonymous policies
select relname, relrowsecurity
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by relname;

select tablename, policyname, permissive, cmd, qual
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 4. Confirm SECURITY DEFINER, search_path, and non-anon grants on sensitive RPCs
select p.proname, p.prosecdef, p.proconfig,
       array_agg(g.grantee || ':' || g.privilege_type order by g.grantee, g.privilege_type) as grants
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
left join information_schema.routine_privileges g
  on g.routine_schema = n.nspname and g.routine_name = p.proname
where n.nspname = 'public'
group by p.proname, p.prosecdef, p.proconfig
order by p.proname;
```

Also verify the live `/api/health` endpoint switches cleanly from `schemaStatus: "migration_pending"` to `schemaStatus: "ready"` (`schemaReady: true`).

### 2.4 Rollback & Recovery Procedure

1. **Frontend / App Rollback (Instant):** Use Vercel Instant Rollback (`vercel rollback` / promoting previous deployment `5rxw4ph38` or prior verified release) if client UI issues appear after deploy. Both `20261218201500` and `20261219180000` are **additive**, preserving legacy `record_one_jaap(uuid)` and `reset_current_mala()`.
2. **Auth Toggle Rollback:** Toggle **Allow anonymous sign-ins** back to `false` in Supabase Dashboard if anonymous abuse or session defects arise; existing registered email/password accounts continue functioning normally.
3. **Database Rollback (Forward-Only Fixes Preferred):** **Do not** run ad-hoc `DROP TABLE` / `DROP COLUMN` statements against live Mumbai tables once live users exist; ship a corrective forward migration instead. For catastrophic recovery, follow [`docs/BACKUP_AND_RECOVERY.md`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md) Section 4 (provision a clean DB target, apply versioned migrations `0001`–`20261219180000`, verify `.sha256` + decrypt the pre-migration `.mrjbkup` dump, and restore `public` data only with matching `auth.users` IDs).

---

## 3. Authentication Launch Plan & Strict `₹0` Limitations

> [!IMPORTANT]
> **Security Non-Negotiable:** Never enable `mailer_autoconfirm = true` (skipping email confirmation allows account-squatting and spam) and never disable password verification or RLS isolation to make unconfigured email appear functional.

### 3.1 Strict `₹0` vs. Low-Cost Production Comparison

| Feature / Flow | Pure `₹0` (`*.vercel.app` only, no custom domain) | `₹0/mo` Mailer + Custom Domain (`~₹500–₹1,000/yr`) | Launch Verdict & Notes |
| :--- | :--- | :--- | :--- |
| **Email Signup Confirmation (`mailer_autoconfirm = false`)** | **CANNOT BE OFFERED TO PUBLIC USERS.** Built-in Supabase SMTP rejects non-team recipients (`email_address_not_authorized`). Brevo/Resend/Mailjet/Mailtrap/SMTP2GO all require domain DNS (`SPF`/`DKIM`/`DMARC`). | **SUPPORTED (`CONDITIONAL GO`).** Brevo Free (`300/day`, `~9k/mo`) or Resend Free (`100/day`, `3k/mo`) via Custom SMTP or Free-plan Send Email Auth Hook. | Do **not** open public self-signup until a verified sender domain + SMTP/Auth Hook is active (unless strictly restricted to org team members during closed beta). |
| **Forgot Password / Recovery** | **CANNOT BE OFFERED TO PUBLIC USERS** without public SMTP delivery. | **SUPPORTED (`CONDITIONAL GO`).** `requestPasswordReset()` passes `redirectTo: ${origin}${pathname}` and works with verified Custom SMTP or Auth Hook. | Blocked for public users under strict `₹0`; personal Gmail SMTP (`smtp.gmail.com`) is **`ACCEPTED RISK / NOT RECOMMENDED`** due to Google account suspension (`535`) on bursts and exposed personal address. |
| **Registered Email + Password Login (Pre-created / Confirmed Users)** | **WORKS at `₹0`** via `signInWithPassword` (no outbound email required at login time). | **WORKS.** | Functional today if accounts already exist/confirmed, though new public registrations still require Custom SMTP. |
| **Anonymous Guest Cloud Sign-In (`signInAnonymously`)** | **POSSIBLE at `₹0`**, subject to enabling `external.anonymous_users = true` + Cloudflare Turnstile Free tier (`0/mo`) to prevent bot `auth.users` flooding (`500 MB` DB cap). | **SUPPORTED.** | **Important Code Prerequisite:** [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L229-L315) currently does **not** pass `options.captchaToken` to `signInAnonymously`, `signInWithPassword`, `signUp`, or `resetPasswordForEmail`. Enabling CAPTCHA in Supabase Dashboard **blocks all 4 auth calls** until a Turnstile widget + `captchaToken` param are wired in! |
| **Leaked Password Protection (HIBP)** | **UNAVAILABLE** (Supabase Pro `$25/mo+`). | **UNAVAILABLE** on Free plan. | **ACCEPTED RISK** — retain Dashboard minimum password length `>= 8`. |

### 3.2 Recommended Practical Configuration Plan

1. **Before Public Registered Signup Opens:** Register one non-commercial project domain (`~₹500–₹1,000/yr`) with Cloudflare DNS + Brevo (`300/day`) or Resend (`100/day`) configured via Custom SMTP or Supabase Send Email Auth Hook, keeping `mailer_autoconfirm = false` and Google OAuth `false`.
2. **CAPTCHA & Anonymous Guest Rollout Order:**
   - Do **not** toggle Supabase Dashboard CAPTCHA `ON` until Turnstile widget integration (`captchaToken`) is implemented in [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) and [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) (noting that auto-bootstrapping `signInAnonymously()` silently on page load requires an invisible/non-interactive Turnstile token or explicit Guest activation).
   - If launching without Turnstile first for a trusted/controlled rollout, keep monitoring `auth.users` growth closely, OR implement Turnstile `captchaToken` before toggling `external.anonymous_users = true` publicly.
3. **Closed Beta / Soft-Transitional Option (If Strict `₹0` Must Go Live First):** Keep `disable_signup` / public signup guidance gated or team-tested only while Guest Local Mode (`localStorage`) handles public visitors safely without hitting built-in SMTP, until the custom domain is connected.

---

## 4. Required Supabase Dashboard Actions (Do Not Execute Unapproved)

1. **Authentication → URL Configuration:**
   - Set **Site URL** to `https://maharaj-ji-ram-jyoti.vercel.app`.
   - Set **Redirect URLs** to include `https://maharaj-ji-ram-jyoti.vercel.app/auth/callback` (and `http://localhost:3000/auth/callback` for local QA; note [`requestPasswordReset`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L262-L264) currently redirects to `${origin}${pathname}` and [`signUpWithEmail`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L241) relies on Site URL, so also ensure `https://maharaj-ji-ram-jyoti.vercel.app/**` or exact `/` + `/auth/callback` allow-list coverage matches).
2. **Authentication → Providers / Sign In:**
   - Keep **Email** enabled with **Confirm email = ON** (`mailer_autoconfirm = false`).
   - Keep **Google OAuth = OFF** (`external.google = false`).
   - Toggle **Allow anonymous sign-ins = ON** only in coordination with migration `20261219180000` and abuse safeguards.
3. **Authentication → Security & Rate Limits:**
   - Confirm **Minimum password length >= 8**.
   - Configure **CAPTCHA** (Cloudflare Turnstile) *together with* adding `captchaToken` client support in code.
4. **Authentication → SMTP / Hooks:**
   - Configure verified **Custom SMTP** or **Send Email Auth Hook** before opening public signup/reset.

---

## 5. Vercel Production Preparation (Exact Required Changes — Not Executed)

1. **Environment Variables (`dhairyaparekhofficial/maharaj-ji-ram-jyoti`):**
   - **Production:** Keep `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` targeting Mumbai (`tbxnnhmkwtohcxlwhzza`), keep `NEXT_PUBLIC_SOFT_LAUNCH` unset or `false`, and **ADD:**
     - `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app`
     *(Unlocks `metadataBase`, `<link rel="canonical">`, `openGraph.url` & images, JSON-LD `url`, non-empty [`/sitemap.xml`](file:///f:/maharaj-ji-ram-jyoti/app/sitemap.ts), and `Sitemap:` directive in [`/robots.txt`](file:///f:/maharaj-ji-ram-jyoti/app/robots.ts).)*
   - **Preview:** Keep Preview isolated with Vercel Deployment Protection, `isPreviewDeployment()` (`VERCEL_ENV === 'preview'` returning `Disallow: /` and empty sitemap), and `NEXT_PUBLIC_SOFT_LAUNCH=true` unless intentionally spinning up an approved non-soft-launch staging Preview backed by a **non-production** Supabase database.
2. **Production CSP Header Finding & Resolution Plan:**
   - Live Production deployment `5rxw4ph38` (`8d` old) currently emits no `Content-Security-Policy` or `Content-Security-Policy-Report-Only` header because those headers were added locally afterward in [`next.config.ts`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts#L4-L24) and [`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js).
   - Deploying the updated branch automatically activates HSTS (`max-age=31536000; includeSubDomains`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and `Content-Security-Policy-Report-Only` (binding `connect-src 'self' https://tbxnnhmkwtohcxlwhzza.supabase.co`).
   - Do **not** switch `Content-Security-Policy-Report-Only` to enforcing `Content-Security-Policy` without first verifying report telemetry across Next.js 16 inline RSC hydration scripts (`self.__next_f`).
3. **Production Deployment Currency:** After DB migrations, Auth configuration, Vercel `NEXT_PUBLIC_SITE_URL` addition, and Git commit/push approval, trigger a fresh Production deployment to replace stale `5rxw4ph38`.

---

## 6. Local Changes Implemented & Test Results

### 6.1 Production Health Check Upgrade ([`lib/supabase-health.js`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js))

- Upgraded `checkSupabaseHealth()` so `/api/health` detects all Phase 17A.16 dual-mode schema objects without leaking schema structure, keys, or user data in the JSON response:
  - **`jaap_stats` columns:** `total_jaap,last_synced_at,sync_version,recent_sync_ids,is_anonymous_owner`
  - **`jaap_sync_batches` table & columns:** `user_id,batch_id,delta,jaap_date,processed_at`
  - **`guest_jaap_imports` columns:** `user_id,migration_id,imported_total_jaap,source_guest_user_id,resolution_strategy`
  - **`sankalp_plans`:** `user_id`
  - **RPC probes (with exact PostgREST named-argument payloads so required-param RPCs do not falsely 404 when present):**
    - `get_global_jaap_totals`
    - `get_approved_ram_wall`
    - `get_pending_ram_wall_entries`
    - `get_my_ram_wall_submissions`
    - `moderate_ram_wall_entry` (`p_entry_id`, `p_decision`)
    - `record_jaap_batch` (`p_batch_id`, `p_delta`, `p_jaap_date`)
    - `transfer_guest_jaap_to_account` (`p_migration_id`, `p_source_user_id`, `p_snapshot`, `p_strategy`, `p_offline_batches`)
  - **Missing-column detection:** Treats both HTTP `404` (`PGRST205`/`PGRST202`) and HTTP `400` (`42703`/`PGRST204` missing column) as `schemaStatus: 'migration_pending'` (`schemaReady: false`).
  - **Honest scope note:** PostgREST `anon` probes verify tables, columns, and RPC parameter signatures; SQL `CHECK` constraints (`resolution_strategy`, `delta`) and partial unique index `guest_imports_source_guest_unique` are not exposed over anonymous REST and are verified by the post-migration SQL catalog query in Section 2.3.
- Updated unit tests in [`tests/supabase-health.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/supabase-health.test.mjs) covering every missing Phase 17A.16 table (`404`), missing column (`400`), missing RPC (`404`), and exact RPC body signatures.

### 6.2 Observed Verification Results

- **Live read-only Mumbai health probe (after edit):**
  `LIVE_MUMBAI_HEALTH={"configured":true,"reachable":true,"authAvailable":true,"schemaReady":false,"schemaStatus":"migration_pending"}` — confirms `/api/health` no longer gives a false-positive `ready` signal while `20261218201500` & `20261219180000` remain unapplied.
- **`npm test`:** **`98/98` passed** (`0` failed, `0` skipped, `0` cancelled).
- **`npm run typecheck` (`tsc --noEmit`):** **Passed** (`0` errors).
- **`npm run lint` (`eslint .`):** **Passed** (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings).
- **`npm run build` (`next build`):** **Passed** (`/` ○, `/_not-found` ○, `/api/health` ƒ, `/offline` ○, `/robots.txt` ○, `/sitemap.xml` ○).

---

## 7. Final Launch Verification Test Plan Checklist

Run post-migration and post-deployment using **disposable non-owner test accounts** in an isolated browser profile:

1. **Health Endpoint (`/api/health`):** Verify HTTP `200`, `Cache-Control: no-store`, `configured: true`, `reachable: true`, `authAvailable: true`, `schemaReady: true`, `schemaStatus: "ready"`, and zero secrets in body.
2. **Guest Mode (`is_anonymous = true`):** Fresh incognito profile auto-initializes one anonymous cloud identity (`auth.users.is_anonymous = true`), no duplicate anonymous sessions on reload or second tab, guest disclosure notice visible.
3. **Jaap Batch Sync & 108 Mala / Digital Jyoti:** Tap Jaap counter -> batch flushes to `record_jaap_batch` + `jaap_sync_batches` (zero rows added to `jaap_events` per tap); reach `108` -> `total_mala = 1`, `total_jyoti = 1`, `current_mala_count = 0`; Digital Jyoti illuminates and persists across reload; `reset_current_mala()` preserves lifetime totals.
4. **Offline Recovery:** Toggle DevTools Offline, perform taps across batched intervals, reload offline (`/` or `/offline` served via PWA shell), restore Online -> pending batches sync once with exact totals and `pending = 0`.
5. **Cross-Tab Sync:** With two tabs open on the same session, tap in Tab A -> Tab B reflects updated totals without regressive `sync_version` overwrites.
6. **Registered Signup & Confirmation:** Sign up with a real disposable email -> confirmation email arrives via verified Custom SMTP / Auth Hook; unconfirmed login is blocked until link is clicked; confirmation lands cleanly and creates `profiles` + `jaap_stats` (`is_anonymous_owner = false`).
7. **Guest-to-Registered Transfer:** Starting as Guest (`N` Jaaps), sign up or sign in to a registered account -> test `Merge / Combine both`, `Keep account`, and `Decide later`, plus `transfer_guest_jaap_to_account` idempotency and preservation of queued offline batches.
8. **Forgot Password & Recovery:** Trigger `resetPasswordForEmail` -> email arrives, recovery link enters password update mode cleanly, valid password updates session; expired/invalid recovery links display recovery-expired UI without crash.
9. **RLS & User Isolation:** Verify anonymous JWT receives `42501` rejection on `sankalp_plans`, `ram_wall_submissions`, `guest_jaap_imports`, `transfer_guest_jaap_to_account`, and admin RPCs; verify Registered User A cannot read/modify Registered User B rows.
10. **Sign-Out & Account Switching:** Sign out from User A, sign in as User B -> user-scoped snapshot tracker isolates caches cleanly so User A counts never leak into User B UI or cloud totals.
11. **Global Totals Privacy:** Verify `get_global_jaap_totals()` excludes anonymous `is_anonymous_owner = true` rows and updates cleanly for registered users without leaking PII.
12. **SEO, PWA & Mobile Responsiveness:** Verify `https://maharaj-ji-ram-jyoti.vercel.app/robots.txt`, `/sitemap.xml`, `<link rel="canonical">`, `Content-Security-Policy-Report-Only` header, service worker registration, Lighthouse accessibility (`100`), and zero horizontal overflow at `320px` / `375px` width.

---

## 8. Remaining Owner Approvals & Realistic Launch Sequence

### Explicit Approvals Required Before Execution
1. **Domain & Email Provider Decision:** Approval to register/configure a verified sender domain (`~₹500–₹1,000/yr`) + Brevo/Resend SMTP or Auth Hook (or explicit approval of an alternate closed-beta gate if maintaining strict `₹0` spend first).
2. **CAPTCHA Timing Decision:** Approval to wire Turnstile `captchaToken` in frontend auth if enabling Supabase Dashboard CAPTCHA alongside public Anonymous Sign-Ins.
3. **Backup & Remote SQL Migration Approval:** Approval to capture the encrypted Mumbai `pg_dump` and apply `20261218201500` + `20261219180000` sequentially on `tbxnnhmkwtohcxlwhzza`.
4. **Auth Dashboard Changes Approval:** Approval to update URLs, Turnstile/Anonymous toggle, and SMTP on Mumbai.
5. **Vercel & Git Release Approval:** Approval to set `NEXT_PUBLIC_SITE_URL`, commit/push `supabase-mumbai-integration`, merge/promote as intended, and deploy Production.

### Realistic Step-by-Step Launch Sequence

| Phase | Action | Prerequisite / Gate |
| :-: | :--- | :--- |
| **1** | Complete Cloudflare Turnstile + `captchaToken` client wiring *(if enabling CAPTCHA)* & verify tests locally | Local code + `npm test` / `typecheck` / `lint` / `build` pass |
| **2** | Provision custom sender domain + configure Brevo/Resend Custom SMTP (or Auth Hook) & test email delivery | Domain DNS (`SPF`/`DKIM`/`DMARC`) verified |
| **3** | Run encrypted pre-migration `pg_dump` of Mumbai (`MRJBKUP1` / `age`) and verify local test decryption | Owner approval + ephemeral `DB_DIRECT_URL` |
| **4** | Apply `20261218201500` then `20261219180000` on `tbxnnhmkwtohcxlwhzza` and run Section 2.3 SQL verification | Step 3 verified backup completed |
| **5** | Configure Supabase Auth Dashboard (Site URL, Redirect URLs, `min length >= 8`, CAPTCHA + Anonymous Sign-Ins, SMTP) | Step 2 & Step 4 verified |
| **6** | Add `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` to Vercel `Production`; commit/push & deploy | Owner release approval |
| **7** | Verify `/api/health` (`schemaReady: true`, `schemaStatus: "ready"`) & execute Section 7 Launch Test Plan with disposable QA accounts, then clean up disposable QA accounts while keeping owner baseline intact | Fresh Production deployment live |

# Phase 17A.19 — Final Backup & Migration Execution Readiness Report

- **Project:** Maharaj Ji Ram Jyoti
- **Repository:** `F:\maharaj-ji-ram-jyoti`
- **Branch / HEAD:** `supabase-mumbai-integration` (`921571fa420180162d7b5baabd4b8b0b19e4a954`)
- **Target Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`, PostgreSQL `17.12`, plan `free` / `tier_free`)
- **Local Toolchain Verified:** `pg_dump 17.12`, `pg_restore 17.12`, `psql 17.12`, `supabase` CLI `3.7.0`, Node test runner (`node --test`)
- **Safety Boundary:** Zero remote SQL execution, zero production data export, zero Auth/Vercel/domain edits, zero Git mutations.
- **Classifications Used:** `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`

---

## Executive Readiness Summary

| Area | Classification | Findings |
| :--- | :--- | :--- |
| **1. Pending Migrations Static & Dependency Readiness** | **PASS** | `20261218201500` and `20261219180000` are strictly ordered, additive/idempotent, enforce `SECURITY DEFINER` + `search_path = public, pg_temp`, isolate anonymous JWTs (`is_anonymous = true` / SQLSTATE `42501`), and provide durable PK-backed batch idempotency (`jaap_sync_batches`). |
| **2. Remote Mumbai Migration Parity** | **FAIL** | Only migrations `0001`–`0007`, `20261214181054`, and `0009` are currently applied on `tbxnnhmkwtohcxlwhzza`. `20261218201500` and `20261219180000` remain **pending**. |
| **3. Backup Archive Crypto & Verification (`scripts/backup-archive.mjs` + `lib/backup-crypto.js`)** | **PASS (for `public` dump payload)** | Uses `scrypt (N=32768, r=8, p=1)` + `HKDF-SHA256` independent subkeys, `AES-256-GCM` (AAD-bound header/salt/IV), Encrypt-then-MAC `HMAC-SHA256`, timing-safe SHA-256 sidecar verification, `64 MiB` max payload guard, and buffer zeroization. |
| **4. Complete Disaster Recovery Scope (`tier_free`)** | **BLOCKED (Supabase Free Tier Limitation)** | A `--schema=public` `pg_dump` **is NOT a complete Supabase backup**. `auth.users`, `auth.identities`, password hashes, Auth config, and `supabase_migrations` live outside `public`; Free plan lacks automated backups and PITR. |
| **5. Actual Mumbai Backup Export & Restore on Remote Target** | **NOT TESTED** | Deliberately not executed (`0` production exports or remote writes performed without owner execution/approval). |
| **6. Phase 17A.18 Health Endpoint & Local Quality Gates** | **PASS** | Live probe returns `schemaReady: false, schemaStatus: "migration_pending"` on un-migrated Mumbai; `npm test` (`98/98`), `typecheck`, `lint`, and `build` all pass. |
| **7. Production Launch Gate (Post-Migration Auth/Vercel Prerequisites)** | **BLOCKED** | Blocked by unapplied migrations (`BLK-01`), public SMTP/domain prerequisite under `mailer_autoconfirm = false` (`BLK-02`), disabled `anonymous_users` + Turnstile CAPTCHA decision (`BLK-03/04`), and missing `NEXT_PUBLIC_SITE_URL` in Vercel `Production` (`BLK-05`). |

---

## 1. Pending Migrations Technical Verification

### 1.1 Execution Order & Dependencies

| Order | File | SHA-256 | Prerequisite | Verification |
| :-: | :--- | :--- | :--- | :--- |
| **1** | `supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql` | `E9088B84A4E213E2446710355BB11E911E60E0FAA756F7F2849823B63999D18A` | `0001`–`0009` applied remotely (`9` rows in `schema_migrations`) | **PASS** — Consolidates `import_guest_jaap_snapshot(uuid, jsonb)` so PG17 `jsonb_object_keys()` cap (`<= 4000`) and strict POSIX date regex `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` are always final under timestamp sorting. |
| **2** | `supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql` | `B0A0119921A711FBE0FA77DC59590871CF8D206277ED48E3C2635D78EBD7DF2C` | `20261218201500` + Supabase `auth.users.is_anonymous` column | **PASS** — Additive DDL + RPC upgrades + durable `jaap_sync_batches` ledger + restrictive RLS. |

### 1.2 Detailed Security, Schema, Constraint & Idempotency Inspection

1. **Additive Table/Column Changes & Constraints (`20261219180000`):**
   - `public.jaap_stats`: adds `last_synced_at timestamptz`, `sync_version bigint not null default 0`, `recent_sync_ids uuid[] not null default '{}'`, `is_anonymous_owner boolean not null default false` (`ADD COLUMN IF NOT EXISTS`). Existing owner row data (`total_jaap`, `total_mala`, `total_jyoti`, `current_mala_count`) is untouched.
   - `public.jaap_sync_batches`: `user_id uuid not null references auth.users(id) on delete cascade`, `batch_id uuid not null`, `delta integer not null check (delta between 1 and 10000)`, `jaap_date date not null`, `processed_at timestamptz not null default now()`, **`PRIMARY KEY (user_id, batch_id)`**, index `jaap_sync_batches_user_processed_idx (user_id, processed_at desc)`.
   - `public.guest_jaap_imports`: adds `source_guest_user_id uuid`, `resolution_strategy text not null default 'merge' check (resolution_strategy in ('merge', 'keep_account'))`, and partial unique index `guest_imports_source_guest_unique on public.guest_jaap_imports(source_guest_user_id) where source_guest_user_id is not null`.
2. **Row-Level Security & Policies:**
   - `jaap_sync_batches`: `ENABLE ROW LEVEL SECURITY`; `PERMISSIVE` `SELECT` policy `"jaap_sync_batches_select_own"` for `authenticated` (`auth.uid() = user_id`), zero direct client `INSERT`/`UPDATE`/`DELETE` policies.
   - Registered-only `AS RESTRICTIVE` `FOR ALL TO authenticated` policies added on `public.sankalp_plans` (`"sankalp_plans_registered_only"`), `public.ram_wall_submissions` (`"ram_wall_registered_only"`), and `public.guest_jaap_imports` (`"guest_imports_registered_only"`) blocking `(select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false`.
   - Note: `20261219180000` does not add a separate restrictive policy on `public.sankalp_progress` because `sankalp_plans` (required parent for `start_my_sankalp`) and registered-only RPC guards reject anonymous callers; if desired in a future patch, verify `sankalp_progress` remains unreachable by anonymous JWTs.
3. **Triggers & `SECURITY DEFINER` Functions:**
   - `handle_new_ram_jyoti_user()` (bound via existing `on_auth_user_created_ram_jyoti` trigger on `auth.users`): `SECURITY DEFINER`, `set search_path = public, pg_temp`, `REVOKE ALL ... FROM public, anon, authenticated` — populates `is_anonymous_owner` from `coalesce(new.is_anonymous, false)`.
   - Every RPC modified/created (`get_global_jaap_totals`, `record_jaap_batch`, `record_one_jaap`, `reset_current_mala`, `import_guest_jaap_snapshot`, `transfer_guest_jaap_to_account`, `delete_my_personal_seva_data`, `start_my_sankalp`, `end_my_sankalp`, `submit_ram_wall_entry`, `get_my_ram_wall_submissions`, `get_pending_ram_wall_entries`, `moderate_ram_wall_entry`) uses `SECURITY DEFINER` + `set search_path = public, pg_temp`.
   - Grants: `get_global_jaap_totals()` -> `anon, authenticated` (`revoke all from public`); all state-changing & private RPCs -> `revoke all ... from public, anon; grant execute ... to authenticated;`.
   - Anonymous JWT enforcement (`auth.jwt() ->> 'is_anonymous'`): `42501` raised for anonymous callers on `transfer_guest_jaap_to_account`, `start_my_sankalp`, `end_my_sankalp`, `submit_ram_wall_entry`, `get_my_ram_wall_submissions`, `get_pending_ram_wall_entries`, `moderate_ram_wall_entry`, and repeat-import calls to `import_guest_jaap_snapshot`. Admin RPCs additionally require `app_metadata ->> 'role' = 'admin'`.
4. **Idempotency & Concurrency:**
   - `record_jaap_batch`: acquires `FOR UPDATE` row lock on `jaap_stats`, inserts `(v_user, p_batch_id)` into `jaap_sync_batches` with `ON CONFLICT DO NOTHING RETURNING batch_id`; duplicates return current state cleanly without altering totals regardless of delay or batch count (`IDEMP-01`).
   - `transfer_guest_jaap_to_account`: validates `auth.users.is_anonymous = true` for `p_source_user_id`, locks both rows `FOR UPDATE`, folds unseen `p_offline_batches`, catches `unique_violation` cleanly (`'duplicate': true` for self, `42501` if another account already claimed that guest session), and records folded offline batch IDs into `jaap_sync_batches`.
   - Both migration files use `IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, `DROP POLICY IF EXISTS`, `ON CONFLICT DO NOTHING`, so SQL re-runs remain structurally idempotent (`PASS`).
5. **Rollback / Recovery Implications:**
   - `20261218201500` and `20261219180000` are forward-only additive upgrades that keep legacy `record_one_jaap(uuid)` and `reset_current_mala()` signatures working.
   - **Never** roll back live post-migration database changes with `DROP TABLE` / `DROP COLUMN`; fix forward via a new migration, or restore the encrypted pre-migration `public` dump into an isolated target per Section 4.

---

## 2. Review of `scripts/backup-archive.mjs` & `lib/backup-crypto.js`

| Control | Observed Implementation (`lib/backup-crypto.js` + `scripts/backup-archive.mjs`) | Verdict |
| :--- | :--- | :--- |
| **Cipher & Mode** | `AES-256-GCM` with `12`-byte random IV, `16`-byte GCM auth tag, and **AAD binding** over `MRJBKUP1 (8B) || salt (32B) || iv (12B)`. | **PASS** |
| **Encrypt-then-MAC** | Independent **HMAC-SHA256** (`32`-byte tag) over `aad || gcmTag || ciphertext`, checked via `crypto.timingSafeEqual` *before* GCM decryption. | **PASS** |
| **Key Derivation & Separation** | `scryptSync(passphrase, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 MiB })` -> two distinct `HKDF-SHA256` subkeys (`mrj-backup-aes-256-gcm-enc-v1` and `mrj-backup-hmac-sha256-auth-v1`); zeroizes `masterKey`, `encKey`, `hmacKey` in `finally`. | **PASS** |
| **Integrity Sidecar** | `encrypt` writes `<outputPath>.sha256`; `decrypt` validates `MRJ_BACKUP_SHA256` or `<inputPath>.sha256` with `timingSafeEqual` before key derivation. *(Edge note: if `.sha256` sidecar AND `MRJ_BACKUP_SHA256` are both omitted, `decrypt` relies on HMAC+GCM tags — always keep `.sha256` alongside backups.)* | **PASS** |
| **Key & Secret Hygiene** | Reads passphrase exclusively from `process.env.MRJ_BACKUP_PASSPHRASE` (never CLI args); enforces `12..1024` bytes length (`>= 24` chars recommended); never writes keys beside archives. | **PASS** |
| **Size / DoS Limits** | `MAX_BACKUP_BYTES = 64 MiB` (`+ 100` bytes envelope overhead). Sufficient for Mumbai (`12 MB` DB today). | **PASS** |

### Explicitly Documented Backup Coverage vs. Exclusions

> [!WARNING]
> **A `pg_dump --schema=public` archive encrypted with `scripts/backup-archive.mjs` is NOT a complete Supabase disaster-recovery backup.**

- **COVERED by `pg_dump --schema=public --format=custom --no-owner --no-acl`:**
  - All `public` tables and row data (`profiles`, `jaap_stats`, `jaap_events`, `daily_jaap_stats`, `mala_completions`, `guest_jaap_imports`, `sankalp_plans`, `sankalp_progress`, `ram_wall_submissions`, and post-migration `jaap_sync_batches`).
  - All `public` constraints, indexes, sequences, views, functions (`RPCs`), and `public` RLS policies.
- **EXPLICITLY EXCLUDED (NOT in `--schema=public` dump):**
  - Managed **`auth` schema** (`auth.users`, `auth.identities`, `auth.sessions`, encrypted password hashes, `is_anonymous`, `raw_user_meta_data`, `app_metadata` admin roles).
  - Trigger **`on_auth_user_created_ram_jyoti`** attached to `auth.users` (preserved in Git migrations `supabase/migrations/`, **not** in `--schema=public` dumps).
  - **`supabase_migrations.schema_migrations`** migration ledger (`supabase_migrations` schema).
  - **Supabase Auth Dashboard configuration** (Site URL, Redirect URLs, email templates, SMTP/Hook credentials, CAPTCHA secret, anonymous toggle, password length).
  - **Supabase Storage (`storage` schema/objects)** — currently `0` buckets in use.
  - **Vercel configuration & secrets** (`NEXT_PUBLIC_*`, `POSTGRES_*`, `SUPABASE_SERVICE_ROLE_KEY`).
- **Restore Dependency:** All `9` (post-migration `10`) `public` tables reference `auth.users(id)` via foreign keys; restoring `public` data into an empty project without matching `auth.users` UUIDs fails FK checks unless restored from Supabase Pro platform backups/PITR or controlled staging re-provisioning.

---

## 3. Pre-Migration Backup & Verification Commands (Do Not Execute Until Approved)

Supply `DB_DIRECT_URL` (Session Pooler or Direct Postgres connection string with SSL) and `MRJ_BACKUP_PASSPHRASE` (`>= 24` random chars) in **ephemeral shell variables only**; store the encrypted `.mrjbkup` + `.sha256` separately from the passphrase.

### Windows PowerShell (Using Verified `pg_dump 17.12`)

```powershell
# Run in an ephemeral PowerShell session after setting:
# $env:DB_DIRECT_URL = "postgresql://..."
# $env:MRJ_BACKUP_PASSPHRASE = "<24+ char random passphrase stored in vault only>"

$ts = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$dir = "$HOME\mrj-backups"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$rawDump = "$dir\ram_jyoti_mumbai_public_$ts.dump"
$encDump = "$rawDump.mrjbkup"
$verifyDump = "$dir\verify_decrypt_$ts.dump"

# 1. Non-destructive custom-format logical dump of public schema only
pg_dump "$env:DB_DIRECT_URL" --schema=public --format=custom --no-owner --no-acl --file="$rawDump"
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed" }

# 2. Encrypt + generate <file>.mrjbkup.sha256
node scripts/backup-archive.mjs encrypt "$rawDump" "$encDump"
if ($LASTEXITCODE -ne 0) { throw "Encryption failed" }

# 3. Verify SHA-256 sidecar, HMAC-SHA256, AES-256-GCM decryption, and pg_restore TOC readability
node scripts/backup-archive.mjs decrypt "$encDump" "$verifyDump"
if ($LASTEXITCODE -ne 0) { throw "Decrypt verification failed" }

$h1 = (Get-FileHash $rawDump -Algorithm SHA256).Hash
$h2 = (Get-FileHash $verifyDump -Algorithm SHA256).Hash
if ($h1 -ne $h2) { throw "Byte-for-byte plaintext mismatch!" }

pg_restore --list "$verifyDump" | Select-Object -First 30
if ($LASTEXITCODE -ne 0) { throw "pg_restore TOC check failed" }

# 4. Remove unencrypted dumps and clear sensitive shell env vars
Remove-Item -Force "$rawDump", "$verifyDump"
Remove-Item Env:\DB_DIRECT_URL, Env:\MRJ_BACKUP_PASSPHRASE
```

### Also Export Non-DB Configuration Snapshot Before Migration
1. Export or screenshot **Supabase Dashboard → Authentication** (URL Configuration, Providers, CAPTCHA, Rate Limits, SMTP).
2. Confirm untouched owner baseline (`auth_user_count = 1`) via read-only SQL before applying migrations.

---

## 4. Exact Migration Execution & Verification Instructions (User Action Later)

### 4.1 Preconditions
1. Encrypted pre-migration `.mrjbkup` + `.sha256` verified cleanly (Section 3 above).
2. Confirm current local Git HEAD matches the audited workspace (`supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql` and `20261219180000_dual_mode_cloud_jaap.sql` checksums match Section 1.1).
3. **Never** run migrations against legacy Seoul (`yqxvprfutxmzjmixlqpm`); target **only** Mumbai (`tbxnnhmkwtohcxlwhzza`).

### 4.2 Safe Application Order & Expected Outcomes

Execute sequentially via linked Supabase CLI (`supabase link --project-ref tbxnnhmkwtohcxlwhzza` + `supabase db push` *if local timestamps match*, or **safer given `0001`–`0009` 4-digit history**: apply `20261218201500` then `20261219180000` explicitly via Supabase Dashboard SQL Editor / Supabase MCP `apply_migration` one at a time, ensuring `supabase_migrations.schema_migrations` records both versions `20261218201500` and `20261219180000`):

- **Execution 1 (`20261218201500_consolidate_guest_import_rpc.sql`):**
  - *Expected outcome:* `CREATE OR REPLACE FUNCTION`, `REVOKE ALL`, `GRANT EXECUTE` succeed with zero table changes or locks.
- **Execution 2 (`20261219180000_dual_mode_cloud_jaap.sql`):**
  - *Expected outcome:* `jaap_stats` gains 4 columns, `jaap_sync_batches` created with PK + RLS, `guest_jaap_imports` gains 2 columns + partial unique index, 13 RPCs updated/created, 3 `RESTRICTIVE` `is_anonymous` RLS policies enabled, owner baseline row (`total_jaap = 216`, `total_mala = 2`, `total_jyoti = 2`, `current_mala_count = 0`, `auth.users = 1`) completely unchanged.

*(Note: Verify `supabase migration list` vs `apply_migration` carefully because remote `0001`–`0009` use `20261212...`/`20261214...` version timestamps while local filenames `0001`–`0007`/`0009` use 4-digit prefixes — using Supabase MCP `apply_migration` for `20261218201500` and `20261219180000` avoids any `0001`–`0009` prefix mismatch in `supabase db push`!)*

### 4.3 Post-Migration Verification Queries

Run read-only after Step 4.2:

```sql
-- 1. Confirm 11 total migrations including 20261218201500 & 20261219180000
select version from supabase_migrations.schema_migrations order by version;

-- 2. Confirm new table, columns, constraints, and indexes
select table_name, column_name, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and (
    table_name = 'jaap_sync_batches'
    or (table_name = 'jaap_stats' and column_name in ('last_synced_at','sync_version','recent_sync_ids','is_anonymous_owner'))
    or (table_name = 'guest_jaap_imports' and column_name in ('source_guest_user_id','resolution_strategy'))
  )
order by table_name, ordinal_position;

select conrelid::regclass as tbl, conname, pg_get_constraintdef(oid) as def
from pg_constraint
where conrelid in ('public.jaap_sync_batches'::regclass, 'public.guest_jaap_imports'::regclass)
order by tbl, conname;

select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and indexname in ('jaap_sync_batches_user_processed_idx', 'guest_imports_source_guest_unique');

-- 3. Confirm RLS enabled across all 10 tables & RESTRICTIVE is_anonymous policies
select relname, relrowsecurity
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by relname;

select tablename, policyname, permissive, roles, cmd, qual
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 4. Confirm SECURITY DEFINER, pinned search_path, and exact EXECUTE ACLs
select p.proname, p.prosecdef, p.proconfig,
       array_agg(distinct g.grantee) filter (where g.privilege_type = 'EXECUTE') as execute_grantees
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
left join information_schema.routine_privileges g
  on g.routine_schema = n.nspname and g.routine_name = p.proname
where n.nspname = 'public'
group by p.proname, p.prosecdef, p.proconfig
order by p.proname;

-- 5. Confirm trigger & aggregate owner baseline integrity (aggregate check without exposing PII)
select tgname, tgrelid::regclass from pg_trigger where tgname = 'on_auth_user_created_ram_jyoti';
select count(*) as auth_users_count from auth.users;
select count(*) as jaap_stats_rows, coalesce(sum(total_jaap), 0) as total_jaap_sum from public.jaap_stats;
```

### 4.4 Health API Verification & Recovery Options

- **Expected Health Transition (`/api/health`):**
  - *Before migrations:* `{"configured":true,"reachable":true,"authAvailable":true,"schemaReady":false,"schemaStatus":"migration_pending"}` (observed live right now).
  - *After migrations (with local or deployed Phase 17A.18 build):* `{"configured":true,"reachable":true,"authAvailable":true,"schemaReady":true,"schemaStatus":"ready"}`.
- **Recovery Options & Limitations:**
  - *App rollback:* Vercel Instant Rollback to previous deployment (`5rxw4ph38`).
  - *Guest Cloud disable:* Toggle **Allow anonymous sign-ins** `OFF` in Supabase Dashboard.
  - *Schema fix:* Apply corrective forward-only SQL migration; do **not** drop tables/columns on live data.
  - *Catastrophic restore limitation:* Restore encrypted `.mrjbkup` only into a clean DB target with matching `auth.users` IDs (`docs/BACKUP_AND_RECOVERY.md` Section 4).

---

## 5. Observed Verification Results (Current Workspace)

Executed after all Phase 17A.18 edits, with zero source changes in Phase 17A.19:

| Check | Outcome | Observed Evidence |
| :--- | :--- | :--- |
| **PostgreSQL & Supabase CLI Tools** | **PASS** | `pg_dump 17.12`, `pg_restore 17.12`, `psql 17.12`, `supabase 3.7.0` verified installed locally. |
| **Live Read-Only Health Check vs Mumbai** | **PASS** | `LIVE_MUMBAI_HEALTH={"configured":true,"reachable":true,"authAvailable":true,"schemaReady":false,"schemaStatus":"migration_pending"}` |
| **`npm test`** | **PASS** | `98/98` passed (`0` failed, `0` skipped, `0` cancelled). |
| **`npm run typecheck`** | **PASS** | `tsc --noEmit` passed (`0` errors). |
| **`npm run lint`** | **PASS** | `eslint .` passed (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings). |
| **`npm run build`** | **PASS** | Next.js `16.5.1` Turbopack build passed (`/` ○, `/_not-found` ○, `/api/health` ƒ, `/offline` ○, `/robots.txt` ○, `/sitemap.xml` ○). |
| **Actual Remote Backup Export / Remote Apply** | **NOT TESTED** | Strictly excluded by Phase 17A.19 safety rules pending explicit owner execution/approval. |

---

## 6. Remaining Approvals & Shortest Safe Path to Production Launch

### Remaining Owner Approvals Required
1. **Domain & Transactional Email Decision:** Register custom sender domain (`~₹500–₹1,000/yr`) + configure Brevo (`300/day`) or Resend (`100/day`) SMTP/Auth Hook before opening public signup/recovery (`mailer_autoconfirm = false` must stay ON).
2. **CAPTCHA Decision Before Anonymous Sign-Ins:** Decide whether to wire Turnstile `captchaToken` in `lib/supabase-browser.ts` + UI before enabling `external.anonymous_users = true` publicly.
3. **Backup + Migration Execution Approval:** Execute Section 3 encrypted `pg_dump` on Mumbai, then apply `20261218201500` & `20261219180000` (Section 4).
4. **Auth Dashboard + Vercel + Git Release Approval:** Update Auth URLs/SMTP/Anonymous setting, set `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` in Vercel `Production`, commit/push `supabase-mumbai-integration`, and deploy Production.

### Shortest Safe Path to Production Launch
1. Wire Turnstile `captchaToken` *(if enabling CAPTCHA)* -> verify `npm test` / `build`.
2. Verify custom domain DNS (`SPF`/`DKIM`/`DMARC`) + configure Brevo/Resend SMTP or Auth Hook in Mumbai Auth Dashboard.
3. Capture & verify encrypted pre-migration `.mrjbkup` dump of Mumbai (`Section 3`).
4. Apply `20261218201500` then `20261219180000` on `tbxnnhmkwtohcxlwhzza` -> verify Section 4.3 SQL checks + `/api/health` returning `schemaStatus: "ready"`.
5. Confirm Supabase Auth URLs (`https://maharaj-ji-ram-jyoti.vercel.app` + `/auth/callback`), min password `>= 8`, and `Allow anonymous sign-ins`.
6. Add `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` to Vercel `Production`, commit/push approved branch, deploy Production, and run the 12-item disposable-account smoke suite from [`PHASE_17A_18_FINAL_LAUNCH_PREPARATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_18_FINAL_LAUNCH_PREPARATION_REPORT.md#L224-L240).

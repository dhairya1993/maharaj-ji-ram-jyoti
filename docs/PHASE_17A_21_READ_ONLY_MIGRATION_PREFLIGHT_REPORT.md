# Phase 17A.21 — Read-Only Migration Preflight Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Branch:** `supabase-mumbai-integration`
- **Target Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`, PostgreSQL `17.12.0.002`, `ACTIVE_HEALTHY`)
- **Execution Mode:** Strictly Read-Only Preflight (`0` migrations executed, `0` mutating SQL queries, `0` Auth/Vercel/file modifications, `0` plaintext decryptions)
- **Status Classifications Used:** `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`

---

## Executive Preflight Verdict & Decision

- **Database Migration Execution Recommendation:** **`GO`** (awaiting explicit user authorization to execute `20261218201500` followed by `20261219180000` on `tbxnnhmkwtohcxlwhzza`).
- **Caveat on Full-Site Public Launch:** Database migration readiness is **`GO`**, while full production website launch remains **`BLOCKED`** afterward until Auth Dashboard configuration (`external.anonymous_users`, URLs, verified public SMTP/domain) and Vercel `NEXT_PUBLIC_SITE_URL` + deploy are completed.

| Preflight Check | Classification | Summary |
| :--- | :--- | :--- |
| **1. Encrypted Backup & SHA-256 Sidecar Verification** | **PASS** (Sidecar & Magic Header) / **NOT TESTED** (Passphrase Decrypt) | `ram_jyoti_mumbai_public_20261221T175827Z.dump.mrjbkup` (`60,121` bytes, `MRJBKUP1` header valid) matches `.sha256` sidecar byte-for-byte (`c3caa9f1d4d42ab75b3ccfa3eb336190f1fbfd66b987588c83ce167bf3263ba6`). Zero plaintext `.dump` files remain in `C:\Users\Dhairya\mrj-backups`. Decryption with passphrase was not executed here (passphrase stays outside Antigravity). |
| **2. Pending Migration Hashes & Static Audit** | **PASS** | Exact SHA-256 recorded for both pending files; strict dependency ordering (`20261218201500` -> `20261219180000`), additive DDL, `SECURITY DEFINER` + `search_path = public, pg_temp`, `authenticated`-only grants, and `is_anonymous` guards verified. |
| **3. Remote Project Identity Verification** | **PASS** | Exact project `tbxnnhmkwtohcxlwhzza` (`ap-south-1`, `ACTIVE_HEALTHY`, PG `17.12.0.002`). |
| **4. Remote Schema Parity vs. Pending Migrations** | **FAIL** (Expected: Pending Apply) | Remote has `9` applied migrations (`0001`–`0007`, `20261214181054`, `0009`). Neither `20261218201500` nor `20261219180000` nor their new tables/columns/RPCs/policies exist remotely yet. |
| **5. Signature, Dependency & Conflict Analysis** | **PASS (`0` Conflicts)** | `auth.users.is_anonymous` exists, `on_auth_user_created_ram_jyoti` exists, `mala_completions_user_id_completion_number_key` exists, and all `13` remote functions share exact parameter/return signatures (`CREATE OR REPLACE` safe). |
| **6. Backup Scope Limitations Review** | **PASS** (Documented) | Verified `--schema=public` archive excludes `auth.users`, `auth.identities`, trigger bindings on `auth.users`, and Auth Dashboard/SMTP settings. |
| **7. Migration Execution (`supabase` / `apply_migration`)** | **BLOCKED** | Blocked in Phase 17A.21 by read-only boundary; requires explicit separate execution authorization. |

---

## 1. Encrypted Backup & Sidecar Integrity Evidence

Inspected `C:\Users\Dhairya\mrj-backups` without creating or decrypting any plaintext files:

- **Directory Contents (`2` files, `0` plaintext dumps):**
  - `ram_jyoti_mumbai_public_20261221T175827Z.dump.mrjbkup` (`60,121` bytes, UTC mtime `2026-12-21 17:58:30`)
  - `ram_jyoti_mumbai_public_20261221T175827Z.dump.mrjbkup.sha256` (`120` bytes, UTC mtime `2026-12-21 17:58:30`)
- **Verification via [`lib/backup-crypto.js`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js) (`computeBackupSha256` + `BACKUP_ENVELOPE_MAGIC`):**
  - **`magicHeaderOk`:** `true` (`MRJBKUP1` envelope magic matches + size `60,121 > 100` minimum envelope bytes)
  - **`expectedSha256` (from `.sha256` sidecar):** `c3caa9f1d4d42ab75b3ccfa3eb336190f1fbfd66b987588c83ce167bf3263ba6`
  - **`actualSha256` (computed from `.mrjbkup`):** `c3caa9f1d4d42ab75b3ccfa3eb336190f1fbfd66b987588c83ce167bf3263ba6`
  - **`sidecarMatch`:** `true` (timing-safe comparison passed)
- **Passphrase Decrypt Check:** **`NOT TESTED`** here (no passphrase supplied and plaintext extraction is prohibited during read-only preflight; verified at backup creation time in user's PowerShell session).

---

## 2. Pending Migration Hashes & Technical Audit

### SHA-256 Checksums (Exact)

| Order | Migration File | Size (Bytes) | Exact SHA-256 |
| :-: | :--- | -: | :--- |
| **1** | [`supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql) | `4,522` | `E9088B84A4E213E2446710355BB11E911E60E0FAA756F7F2849823B63999D18A` |
| **2** | [`supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql) | `37,722` | `B0A0119921A711FBE0FA77DC59590871CF8D206277ED48E3C2635D78EBD7DF2C` |

### Static Audit Findings (`PASS`)
- **Ordering & Dependencies:** `20261218201500` MUST execute first, consolidating `public.import_guest_jaap_snapshot(uuid, jsonb)`. `20261219180000` depends on `20261218201500` and `auth.users.is_anonymous`.
- **Additive vs. Destructive SQL:** Zero `DROP TABLE`, zero `TRUNCATE`, zero `ALTER COLUMN TYPE`, zero data-deleting statements. Uses `ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, `DROP POLICY IF EXISTS` immediately followed by `CREATE POLICY`, and `CREATE OR REPLACE FUNCTION`.
- **Security (`SECURITY DEFINER`, `search_path`, ACLs, RLS):**
  - All `13` RPC/trigger functions in `20261219180000` + `import_guest_jaap_snapshot` in `20261218201500` pin `SET search_path = public, pg_temp` under `SECURITY DEFINER`.
  - Write/private RPCs explicitly `REVOKE ALL ... FROM public, anon` and `GRANT EXECUTE ... TO authenticated`; `handle_new_ram_jyoti_user()` is revoked from `public, anon, authenticated`; `get_global_jaap_totals()` stays granted to `anon, authenticated`.
  - Three `AS RESTRICTIVE` policies (`sankalp_plans_registered_only`, `ram_wall_registered_only`, `guest_imports_registered_only`) plus `jaap_sync_batches_select_own` (`SELECT` only for `authenticated`, `auth.uid() = user_id`) enforce strict anonymous-vs-registered isolation alongside SQLSTATE `42501` RPC guards.

---

## 3. Remote Project Identity & Schema Comparison (`tbxnnhmkwtohcxlwhzza`)

### Project Identity (`PASS`)
- `get_project(id: "tbxnnhmkwtohcxlwhzza")`: `name = "maharaj-ji-ram-jyoti-mumbai"`, `region = "ap-south-1"`, `status = "ACTIVE_HEALTHY"`, `database.host = "db.tbxnnhmkwtohcxlwhzza.supabase.co"`, `database.version = "17.12.0.002"`.

### Applied Remote Migrations (`9` Total — `list_migrations`)
1. `20261212144942` (`0001_jaap_foundation`)
2. `20261212145015` (`0002_global_community_and_guest_import`)
3. `20261212145037` (`0003_authenticated_jaap_controls`)
4. `20261212145059` (`0004_sankalp_wall_privacy`)
5. `20261212145113` (`0005_offline_queue_admin_security`)
6. `20261212175306` (`0006_harden_rpc_execute_privileges`)
7. `20261212175329` (`0007_revoke_anon_pending_wall_rpc`)
8. `20261214181054` (`fix_guest_import_jsonb_key_count`)
9. `20261214183456` (`0009_fix_guest_import_date_regex`)

### Remote Schema vs. Pending Migrations Diff

| Object / Prerequisite | Remote State Observed (`execute_sql`) | Migration Expectation | Status / Conflict |
| :--- | :--- | :--- | :--- |
| `auth.users.is_anonymous` | **Present** (`auth_is_anonymous_col = 1`) | Used by `handle_new_ram_jyoti_user` & `transfer_guest_jaap_to_account` | **PASS** (Dependency satisfied) |
| `on_auth_user_created_ram_jyoti` trigger | **Present** on `auth.users` | Bound to `handle_new_ram_jyoti_user()` | **PASS** (No conflict) |
| `public.jaap_stats` columns | `user_id, total_jaap, total_mala, current_mala_count, total_jyoti, updated_at` | Adds `last_synced_at`, `sync_version`, `recent_sync_ids`, `is_anonymous_owner` | **FAIL (Pending `20261219180000`)** / `0` conflicts |
| `public.jaap_sync_batches` + index + RLS | **Absent** | Created with `PK (user_id, batch_id)`, `jaap_sync_batches_user_processed_idx`, `jaap_sync_batches_select_own` | **FAIL (Pending `20261219180000`)** / `0` conflicts |
| `public.guest_jaap_imports` columns & index | `id, user_id, migration_id, imported_total_jaap, imported_at` | Adds `source_guest_user_id`, `resolution_strategy`, `guest_imports_source_guest_unique` | **FAIL (Pending `20261219180000`)** / `0` conflicts |
| `mala_completions_user_id_completion_number_key` | **Present** | Required by `ON CONFLICT (user_id, completion_number) DO NOTHING` | **PASS** (No conflict) |
| Existing `13` `public` functions | All `13` use `SECURITY DEFINER`, `search_path=public, pg_temp`, matching parameter & return signatures (`import_guest_jaap_snapshot` has PG17 keys + regex fix, lacks `is_anonymous_owner` yet) | `20261218201500` updates `import_guest_jaap_snapshot`; `20261219180000` updates `11` functions + preserves `get_approved_ram_wall()` | **PASS (`0` signature conflicts)** |
| New RPCs (`record_jaap_batch`, `transfer_guest_jaap_to_account`) | **Absent** | Created with `authenticated`-only `EXECUTE` grants | **FAIL (Pending `20261219180000`)** |
| Restrictive `is_anonymous` RLS policies | **Absent** (`11` existing `PERMISSIVE` policies only) | Adds `sankalp_plans_registered_only`, `ram_wall_registered_only`, `guest_imports_registered_only` | **FAIL (Pending `20261219180000`)** |

---

## 4. Backup Limitations Review (`PASS` — Documented)

- `C:\Users\Dhairya\mrj-backups\ram_jyoti_mumbai_public_20261221T175827Z.dump.mrjbkup` captures **`--schema=public` only**.
- It **excludes** managed Supabase Auth (`auth.users`, `auth.identities`, encrypted password hashes, `is_anonymous` flags, `app_metadata` roles), trigger `on_auth_user_created_ram_jyoti` attached to `auth.users`, `supabase_migrations.schema_migrations`, and Supabase Dashboard URLs/SMTP/CAPTCHA settings.
- All `public` user tables FK-reference `auth.users(id)`, so restoring the dump into an empty database requires matching `auth.users` IDs or Supabase Pro backups/PITR ([`docs/BACKUP_AND_RECOVERY.md`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md)).

---

## 5. Clear Execution Recommendation

### **RECOMMENDATION: `GO` to Apply Both Pending Migrations (Once Explicitly Authorized)**

1. Backup integrity sidecar (`.sha256`) and `MRJBKUP1` header are verified (`60,121` bytes, `0` plaintext dumps remaining).
2. Zero naming collisions, zero function signature conflicts, zero destructive DDL, and all remote prerequisites (`auth.users.is_anonymous`, `mala_completions` unique key, `on_auth_user_created_ram_jyoti` trigger) are present.
3. **Next Authorized Step (Strict Order):** Apply `20261218201500_consolidate_guest_import_rpc.sql` first, verify, then apply `20261219180000_dual_mode_cloud_jaap.sql` on `tbxnnhmkwtohcxlwhzza`, followed by post-migration catalog + `/api/health` (`schemaStatus: "ready"`) checks.

# Phase 17A.26 — Mumbai Production Read-Only RLS Migration Preflight Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Migration Under Review:** [`supabase/migrations/20261222181500_optimize_rls_initplan.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261222181500_optimize_rls_initplan.sql)
- **Validated SHA-256:** `BA4D6B928B4B6D932DF08239B7E65BA91AD81CB2B5EEBC894CC398BC4268DB72`
- **Target Production Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`, PostgreSQL `17.12.0.002`)
- **Mode:** Strictly Read-Only Preflight (`0` SQL writes/DDL, `0` migrations applied, `0` Auth/Vercel/Git/env edits, `0` synthetic test users)
- **Status Classifications Used:** `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`, `ACCEPTED RISK`

---

## Executive Preflight Decision

### **GO FOR SEPARATE APPROVAL**

All `15` live RLS policies on Mumbai (`tbxnnhmkwtohcxlwhzza`) match the Phase 17A.23B and Phase 17A.25 local BEFORE baseline with **zero drift**, all `10` tables maintain `rls_enabled = true` with covering PK/unique indexes, the migration SHA-256 matches verbatim (`BA4D6B928B4B6D932DF08239B7E65BA91AD81CB2B5EEBC894CC398BC4268DB72`), and the encrypted backup + `.sha256` sidecar verify cleanly. Applying `20261222181500` awaits separate explicit human approval.

| Check | Status | Summary |
| :--- | :--- | :--- |
| **1. Mumbai Project Identity & Health** | **PASS** | `tbxnnhmkwtohcxlwhzza` (`maharaj-ji-ram-jyoti-mumbai`), region `ap-south-1`, status `ACTIVE_HEALTHY`, PostgreSQL `17.12.0.002`. |
| **2. Remote Migration History** | **PASS** | `11` migrations currently applied (`0001`–`20261222175219`); `20261222181500` is **not** applied yet. |
| **3. Local Migration File SHA-256** | **PASS** | Exact match: `BA4D6B928B4B6D932DF08239B7E65BA91AD81CB2B5EEBC894CC398BC4268DB72`. |
| **4. Live Production Policy & RLS Drift Check** | **PASS (`0` Drift)** | `10/10` tables have `rls_enabled = true`; `15/15` live policies match Phase 17A.23B and Phase 17A.25 BEFORE snapshots character-for-character. |
| **5. Indexes & Query Plan Readiness** | **PASS** | PK/unique indexes exist on all affected tables (`jaap_stats_pkey`, `sankalp_plans_pkey`, etc.); local PG `17.12` `EXPLAIN` (`Phase 17A.25`) proved `InitPlan` `Index Only Scan`. |
| **6. Backup Integrity & Coverage Check** | **PASS (Integrity) / ACCEPTED RISK (Timestamp & Public-Only Scope)** | `ram_jyoti_mumbai_public_20261221T175827Z.dump.mrjbkup` (`60,121` bytes, `MRJBKUP1`) matches `.sha256` (`c3caa9f1...`). Archive is `public`-schema-only (excludes managed Auth users/identities/config) and predates `20261222141740`/`20261222175219` (no new data rows added since, `est_rows = 0` on `jaap_sync_batches`/`sankalp_plans`/`ram_wall_submissions`). |
| **7. Production Apply Execution** | **BLOCKED** | Intentionally blocked in Phase 17A.26 pending explicit human approval. |

---

## 1. Project Identity & Applied Migrations (`tbxnnhmkwtohcxlwhzza`)

- **Project (`get_project`):** `id = "tbxnnhmkwtohcxlwhzza"`, `name = "maharaj-ji-ram-jyoti-mumbai"`, `region = "ap-south-1"`, `status = "ACTIVE_HEALTHY"`, `database.version = "17.12.0.002"`, `postgres_engine = "17"`.
- **Applied Migrations (`11` total via `list_migrations`):**
  1. `20261212144942` (`0001_jaap_foundation`)
  2. `20261212145015` (`0002_global_community_and_guest_import`)
  3. `20261212145037` (`0003_authenticated_jaap_controls`)
  4. `20261212145059` (`0004_sankalp_wall_privacy`)
  5. `20261212145113` (`0005_offline_queue_admin_security`)
  6. `20261212175306` (`0006_harden_rpc_execute_privileges`)
  7. `20261212175329` (`0007_revoke_anon_pending_wall_rpc`)
  8. `20261214181054` (`fix_guest_import_jsonb_key_count`)
  9. `20261214183456` (`0009_fix_guest_import_date_regex`)
  10. `20261222141740` (`consolidate_guest_import_rpc`)
  11. `20261222175219` (`dual_mode_cloud_jaap`)
- **Pending Migration (`20261222181500_optimize_rls_initplan.sql`):** Absent from remote history (`EXPECTED_MATCH=True`, SHA-256 `BA4D6B928B4B6D932DF08239B7E65BA91AD81CB2B5EEBC894CC398BC4268DB72`).

---

## 2. Live Mumbai Tables, Indexes & `15`-Policy Drift Comparison

### 2.1 Tables, RLS Status & Estimated Tuple Counts (`pg_class` + `pg_stat_user_tables`)

| Table | `rls_enabled` | Estimated Live Rows (`n_live_tup`) | Covering PK / Lookup Indexes Present (`pg_indexes`) |
| :--- | :---: | -: | :--- |
| `public.daily_jaap_stats` | `true` | `2` | `daily_jaap_stats_pkey`, `daily_jaap_stats_date_idx` |
| `public.guest_jaap_imports` | `true` | `1` | `guest_jaap_imports_pkey`, `guest_jaap_imports_user_id_migration_id_key`, `guest_imports_source_guest_unique` |
| `public.jaap_events` | `true` | `324` | `jaap_events_pkey`, `jaap_events_user_created_idx`, `jaap_events_user_id_request_id_key` |
| `public.jaap_stats` | `true` | `1` | `jaap_stats_pkey` |
| `public.jaap_sync_batches` | `true` | `0` | `jaap_sync_batches_pkey`, `jaap_sync_batches_user_processed_idx` |
| `public.mala_completions` | `true` | `3` | `mala_completions_pkey`, `mala_completions_user_id_completion_number_key` |
| `public.profiles` | `true` | `1` | `profiles_pkey` |
| `public.ram_wall_submissions` | `true` | `0` | `ram_wall_submissions_pkey`, `ram_wall_user_created_idx`, `ram_wall_approved_created_idx` |
| `public.sankalp_plans` | `true` | `0` | `sankalp_plans_pkey` |
| `public.sankalp_progress` | `true` | `0` | `sankalp_progress_pkey` |

*(No production user rows were queried; only Postgres catalog/stat metadata was inspected.)*

### 2.2 Production Policy Comparison vs. Phase 17A.23B, 17A.24 & 17A.25 Local Validation

Every live Mumbai policy definition matches Phase 17A.23B and Phase 17A.25 BEFORE snapshots identically (`0` unexpected drift), and maps 1-to-1 to the Phase 17A.25 AFTER validated definitions:

| # | Table.Policy | Mode / Roles / Cmd | Live Mumbai & Phase 17A.23B/17A.25 BEFORE | Phase 17A.24 / 17A.25 Validated AFTER | Drift? |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 1 | `profiles.profiles_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 2 | `profiles.profiles_insert_own` | `PERMISSIVE` / `{authenticated}` / `INSERT` | `WITH CHECK (auth.uid() = user_id)` | `WITH CHECK (( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 3 | `profiles.profiles_update_own` | `PERMISSIVE` / `{authenticated}` / `UPDATE` | `USING & WITH CHECK (auth.uid() = user_id)` | `USING & WITH CHECK (( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 4 | `jaap_stats.jaap_stats_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 5 | `jaap_events.jaap_events_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 6 | `daily_jaap_stats.daily_stats_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 7 | `mala_completions.mala_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 8 | `jaap_sync_batches.jaap_sync_batches_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 9 | `sankalp_progress.sankalp_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 10 | `guest_jaap_imports.guest_imports_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 11 | `sankalp_plans.sankalp_plans_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 12 | `ram_wall_submissions.ram_wall_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` | `None` |
| 13 | `sankalp_plans.sankalp_plans_registered_only` | `RESTRICTIVE` / `{authenticated}` / `ALL` | `(( SELECT COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) AS "coalesce") IS FALSE)` | `(COALESCE(((( SELECT auth.jwt() AS jwt) ->> 'is_anonymous'::text))::boolean, false) IS FALSE)` | `None` |
| 14 | `ram_wall_submissions.ram_wall_registered_only` | `RESTRICTIVE` / `{authenticated}` / `ALL` | `(( SELECT COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) AS "coalesce") IS FALSE)` | `(COALESCE(((( SELECT auth.jwt() AS jwt) ->> 'is_anonymous'::text))::boolean, false) IS FALSE)` | `None` |
| 15 | `guest_jaap_imports.guest_imports_registered_only` | `RESTRICTIVE` / `{authenticated}` / `ALL` | `(( SELECT COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) AS "coalesce") IS FALSE)` | `(COALESCE(((( SELECT auth.jwt() AS jwt) ->> 'is_anonymous'::text))::boolean, false) IS FALSE)` | `None` |

---

## 3. Backup Readiness Check

- **Encrypted Archive:** `C:\Users\Dhairya\mrj-backups\ram_jyoti_mumbai_public_20261221T175827Z.dump.mrjbkup` (`60,121` bytes, `mtimeUtc: 2026-12-21T17:58:30.974Z`, `MRJBKUP1` header valid `magicOk = true`).
- **SHA-256 Sidecar:** `C:\Users\Dhairya\mrj-backups\ram_jyoti_mumbai_public_20261221T175827Z.dump.mrjbkup.sha256` (`shaOk = true`, `c3caa9f1d4d42ab75b3ccfa3eb336190f1fbfd66b987588c83ce167bf3263ba6`).
- **Strict Scope Limitation:** The archive is a **`--schema=public`-only logical export** and **excludes** managed Supabase Auth (`auth.users`, `auth.identities`, encrypted password hashes), trigger bindings on `auth.users`, `supabase_migrations.schema_migrations`, and Dashboard Auth/SMTP settings ([`docs/BACKUP_AND_RECOVERY.md`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md)).
- **Timing Note (`ACCEPTED RISK` for Policy-Only DDL):** The archive predates the two `2026-12-22` schema migrations (`20261222141740`, `20261222175219`); however, no new data rows exist in the added structures (`est_rows = 0` on `jaap_sync_batches`) and `20261222181500` alters RLS policies only with zero table/data mutation. *(Taking a fresh encrypted dump before apply is optional if an up-to-the-minute post-`175219` snapshot is desired.)*

---

## 4. Risk Assessment & Expected Advisor Impact

| Risk / Factor | Assessment | Mitigation / Notes |
| :--- | :--- | :--- |
| **Migration Lock & Execution Risk** | **LOW (`PASS`)** | `DROP POLICY` / `CREATE POLICY` takes a brief metadata `ACCESS EXCLUSIVE` lock per table (`milliseconds` at current `<= 324` row counts). Contains zero data rewrites or index builds. |
| **Policy Recreation Gap Risk** | **LOW (`PASS`)** | Executing via `apply_migration` wraps the file in a single transaction, so no concurrent query can observe a zero-policy window between `DROP POLICY` and `CREATE POLICY`. |
| **Recovery Strategy** | **PASS (Forward-Only)** | If any policy issue arises, deploy an immediate forward-only `CREATE POLICY` fix; do **not** disable RLS. Catastrophic DB recovery follows `docs/BACKUP_AND_RECOVERY.md` Section 4. |
| **Expected Advisor Changes** | **Performance: `15` -> `0` `auth_rls_initplan`** | Live Performance Advisor currently reports `15` `auth_rls_initplan` (`WARN`), `1` `unindexed_foreign_keys` (`INFO` on `sankalp_progress`), and `1` `unused_index` (`INFO` on `jaap_sync_batches_user_processed_idx`). Applying `20261222181500` clears all `15` `auth_rls_initplan` warnings. Live Security Advisor (`0028` x2, `0029` x14, `auth_leaked_password_protection` x1) remains unchanged (`ACCEPTED RISK`). |
| **Remaining Launch Blockers (Separate From DB Migration)** | **BLOCKED (Post-Migration Ops)** | Public email delivery (custom domain + SMTP/Auth Hook under `mailer_autoconfirm = false`), `external.anonymous_users = false` + Turnstile CAPTCHA alignment, and `NEXT_PUBLIC_SITE_URL` in Vercel `Production` remain separate operational prerequisites. |

---

## 5. Final Preflight Recommendation

**`GO FOR SEPARATE APPROVAL`** — Verified ready to apply [`supabase/migrations/20261222181500_optimize_rls_initplan.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261222181500_optimize_rls_initplan.sql) to Mumbai (`tbxnnhmkwtohcxlwhzza`) once explicit human approval is given, followed immediately by read-only `pg_policies` and `get_advisors` (`performance` & `security`) verification.

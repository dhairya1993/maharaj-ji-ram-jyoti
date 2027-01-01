# Phase 17B — Local Recovery Environment Setup & Validation Report

> **Safety Boundary:** Neither remote Supabase project (`tbxnnhmkwtohcxlwhzza` Mumbai production or `yqxvprfutxmzjmixlqpm` legacy Seoul) was connected to, migrated, linked, exported, or modified. Both remote projects, owner account data, Git history/remote, and Vercel deployments remain untouched.

---

## 1. Local Environment Prerequisite Verification

Verified Windows local toolchain before running isolated recovery checks:

| Component | Status | Observed Evidence |
| :--- | :--- | :--- |
| **WSL 2** | **PASS** | `wsl --status` → Default Distribution `docker-desktop`, Default Version `2`, `WSL version: 3.0.1.0`, `Kernel: 6.18.40.1-1`, Windows Build `10.0.19045.7943`. |
| **Docker Desktop & Engine** | **PASS** | Docker Desktop `4.103.0`, Docker Server `29.10.2`, `OSType=linux`, `Arch=x86_64`, `docker run hello-world` passed. |
| **Supabase CLI** | **PASS** | `supabase --version` → `3.7.0` (`%USERPROFILE%\scoop\shims\supabase.exe`); zero `supabase link` or remote auth executed. |
| **PostgreSQL 17 Client Tools** | **PASS** | `pg_dump (PostgreSQL) 17.12`, `psql (PostgreSQL) 17.12`, `pg_restore (PostgreSQL) 17.12` (`%USERPROFILE%\pg17-client\bin`, client-only binaries). |
| **Encryption Tools** | **PASS** | `gpg.exe` & `openssl.exe` available for AES-256 encrypted archives. |
| **Git & `.env.local` Integrity** | **PASS** | Branch `supabase-mumbai-integration`, HEAD `db554459cc2f0262904629c54840a7614e199bb7`, `.env.local` preserved. |

---

## 2. Phase F — Clean Local Migration Execution (`%TEMP%\mrj-local-recovery`)

Executed inside an isolated temporary workspace outside the Git repository (`%TEMP%\mrj-local-recovery`), connected strictly to loopback `127.0.0.1` (`API_URL=http://127.0.0.1:54321`, `DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres`), then stopped cleanly afterward (`supabase stop --no-backup`):

1. Copied all `10` migration files cleanly into `%TEMP%\mrj-local-recovery\supabase\migrations\`.
2. Applied all `10` migrations in exact CLI lexicographical order against fresh PostgreSQL `17.12.0.009`:
   - `0001_jaap_foundation.sql` (`0001`)
   - `0002_global_community_and_guest_import.sql` (`0002`)
   - `0003_authenticated_jaap_controls.sql` (`0003`)
   - `0004_sankalp_wall_privacy.sql` (`0004`)
   - `0005_offline_queue_admin_security.sql` (`0005`)
   - `0006_harden_rpc_execute_privileges.sql` (`0006`)
   - `0007_revoke_anon_pending_wall_rpc.sql` (`0007`)
   - `0009_fix_guest_import_date_regex.sql` (`0009`)
   - `20261214181054_fix_guest_import_jsonb_key_count.sql` (`20261214181054`)
   - `20261218201500_consolidate_guest_import_rpc.sql` (`20261218201500`)
3. **Database Catalog Verification (`psql`):**
   - `supabase_migrations.schema_migrations`: `10` applied rows (`0001` through `20261218201500`), zero version collisions.
   - Public tables: `9` of `9` (`daily_jaap_stats`, `guest_jaap_imports`, `jaap_events`, `jaap_stats`, `mala_completions`, `profiles`, `ram_wall_submissions`, `sankalp_plans`, `sankalp_progress`) have `rowsecurity = true`.
   - RLS policies: `11` policies verified across user-owned tables.
   - Auth user trigger: `on_auth_user_created_ram_jyoti` on `auth.users` → `handle_new_ram_jyoti_user`.
   - Functions & grants: `13` of `13` functions in `public` have `prosecdef = true`, `proconfig = {"search_path=public, pg_temp"}`, `public_exec = false`; `anon_exec = true` ONLY on read-only `get_global_jaap_totals` & `get_approved_ram_wall`; `handle_new_ram_jyoti_user` has `anon_exec = false, auth_exec = false`; all authenticated user/admin RPCs have `anon_exec = false, auth_exec = true`.
   - Final `public.import_guest_jaap_snapshot(uuid,jsonb)` inspection: `has_jsonb_object_keys = true` and `has_strict_date_regex = true` (`^[0-9]{4}-[0-9]{2}-[0-9]{2}$`).

---

## 3. Phase G — Local RPC Security & Regression Tests (`http://127.0.0.1:54321`)

Executed live against local GoTrue + PostgREST + PostgreSQL 17.12 using isolated synthetic accounts only (`User A`, `User B`):

| Security Test | Result | Observed Evidence |
| :--- | :--- | :--- |
| Anonymous access denied (`import_guest_jaap_snapshot`, `record_one_jaap`, `start_my_sankalp`, `submit_ram_wall_entry`, `get_pending_ram_wall_entries`, `moderate_ram_wall_entry`) | **PASS** | All returned HTTP `401` / `403`; public `get_global_jaap_totals` returned HTTP `200`. |
| Authenticated valid date guest import (`'2026-12-14'`, `30` Jaap) | **PASS** | Returned HTTP `200` (`duplicate: false`, `total_jaap: 30`). |
| Duplicate `migration_id` import prevented | **PASS** | Retrying same UUID returned HTTP `200` (`duplicate: true`, `total_jaap: 30`). |
| Invalid date rejection (`2026/12/14`, `14-12-2026`, `not-a-date`, `2026-02-30`) | **PASS** | All returned HTTP `400`. |
| JSONB key-count limit (`> 4000` keys) enforced | **PASS** | `4001`-key snapshot rejected with HTTP `400` (`Daily history is too large`). |
| Cross-user RLS isolation (`User B` querying `User A` rows) | **PASS** | `SELECT` across `jaap_stats`, `daily_jaap_stats`, `guest_jaap_imports`, `sankalp_plans`, `ram_wall_submissions`, `profiles` returned `[]`. |
| Non-admin moderation rejection (`User B`) | **PASS** | `get_pending_ram_wall_entries` returned `401` / `403`; `User B` import stayed isolated (`total_jaap: 5`, `User A` `31`). |

---

## 4. Phase H — Encrypted Local Backup & Isolated Restore Drill

- **Encrypted Backup Creation:** Exported synthetic `public` schema/data with `pg_dump --schema=public --format=custom --no-owner --no-acl`, encrypted with AES-256-CBC (`openssl enc -aes-256-cbc -pbkdf2`), removed plaintext dump -> `43,712` byte encrypted archive (`synth_public.dump.enc`), `pg_restore --list` verified `9` `TABLE DATA public` entries.
- **Isolated Second Database Restore (`ram_jyoti_restore_drill`):**
  1. Provisioned empty local database with `pgcrypto`, simulated `auth.users(id, email, raw_user_meta_data)` + `auth.uid()`/`auth.jwt()` stubs (**never** restoring managed `auth.*` tables via `pg_dump`).
  2. Applied all `10` migrations (`0001`–`20261218201500`).
  3. Simulated Auth Admin API UUID re-provisioning (`auth.users` rows for synthetic UUIDs, then cleared auto-created `profiles`/`jaap_stats` trigger defaults).
  4. Executed `pg_restore --schema=public --data-only --no-owner --no-acl --exit-on-error`.
- **Source vs. Restored Parity (`PARITY_MATCH=True`):**
  - `TABLES_WITH_RLS`: `9` vs `9`
  - `POLICIES`: `11` vs `11`
  - `FUNCTIONS_SECDEF`: `13` vs `13`
  - `IMPORT_FIXES` (`jsonb_object_keys` + `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`): `true, true` vs `true, true`
  - `SUM_JAAP_STATS`: `4` rows (`67` Jaap) vs `4` rows (`67` Jaap)
  - `COUNT_PROFILES`: `4` vs `4`
  - `COUNT_JAAP_EVENTS`: `2` vs `2`
  - `COUNT_DAILY_STATS`: `5` rows (`67` Jaap) vs `5` rows (`67` Jaap)
  - `COUNT_GUEST_IMPORTS`: `3` rows (`65` imported) vs `3` rows (`65` imported)
  - `COUNT_SANKALP`: `2` vs `2`
  - `COUNT_WALL`: `2` vs `2`
- **Operational Lesson Documented:** During the first restore attempt without `raw_user_meta_data` in the drill stub and matching `auth.users` UUIDs, `handle_new_ram_jyoti_user()` failed on `raw_user_meta_data` and `pg_restore` failed all `7` foreign-key constraints (`*_user_id_fkey`). This confirms `pg_dump --schema=public` alone cannot restore into an empty project unless matching `auth.users` identities are first recovered via Supabase Pro backups/PITR or controlled Auth Admin provisioning (never via direct SQL on managed `auth` tables).
- **Cleanup:** Deleted temporary `.dump.enc` / `.dec.dump` files, dropped `ram_jyoti_restore_drill`, stopped local containers (`supabase stop --no-backup`), and deleted `%TEMP%\mrj-local-recovery`.

---

## 5. Phase J — Final Application Verification

- `npm test`: **PASS** (`77` passed, `0` failed, `0` skipped)
- `npm run typecheck` (`tsc --noEmit`): **PASS** (`0` errors)
- `npm run lint` (`eslint .`): **PASS** (`0` errors, `13` pre-existing warnings)
- `npm run build` (`next build`): **PASS** (`/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml`)

---

## 6. Git Status & Remote Isolation Confirmation

- **Branch / HEAD:** `supabase-mumbai-integration` at `db554459cc2f0262904629c54840a7614e199bb7` (unchanged).
- **Working Tree:** `23` modified tracked files, `21` untracked files (`44` status lines; only [docs/PHASE_17B_LOCAL_RECOVERY_REPORT.md](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17B_LOCAL_RECOVERY_REPORT.md) was updated in this resume run).
- **Confirmation:** Zero remote Mumbai/Seoul Supabase calls, zero `supabase link`, zero Vercel changes, zero Git commits/pushes/merges/resets/cleans, zero owner data changes, and zero exposed secrets.

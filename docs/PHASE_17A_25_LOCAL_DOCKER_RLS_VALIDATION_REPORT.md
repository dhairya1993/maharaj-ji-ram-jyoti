# Phase 17A.25 — Local Docker RLS Migration Validation Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Migration Validated:** [`supabase/migrations/20261222181500_optimize_rls_initplan.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261222181500_optimize_rls_initplan.sql)
- **Migration SHA-256:** `BA4D6B928B4B6D932DF08239B7E65BA91AD81CB2B5EEBC894CC398BC4268DB72`
- **Local Docker Database Target:** `postgresql://postgres:postgres@127.0.0.1:54322/postgres` (PostgreSQL `17.12.0.009` inside isolated temporary workspace `%TEMP%\mrj-rls-val`; stopped with `--no-backup` and deleted after validation)
- **Remote Safety Boundary:** **Zero** SQL executed against Mumbai (`tbxnnhmkwtohcxlwhzza`), **zero** remote migrations, **zero** Auth/Vercel/Git operations.
- **Status Classifications Used:** `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`

---

## Executive Validation Summary

| Validation Area | Status | Observed Evidence |
| :--- | :--- | :--- |
| **1. Docker Engine & Local Supabase Stack** | **PASS** | `Docker Desktop` installed (`ServerVersion=29.10.2`, `OSType=linux`). Isolated `supabase start` applied all `11` baseline migrations (`0001`–`20261219180000`) cleanly (`SUPABASE_START_EXIT=0`). |
| **2. Migration Apply & Runtime Idempotency** | **PASS** | `psql -v ON_ERROR_STOP=1 -f supabase/migrations/20261222181500_optimize_rls_initplan.sql` executed `15x DROP POLICY` + `15x CREATE POLICY` with exit `0` on Run 1 **and** Run 2 (idempotency verified). |
| **3. Before vs. After Policy Comparison (All 8 Dimensions)** | **PASS** | `10/10` tables remain `rls_enabled = true`; `15/15` policies match in table name, `{authenticated}` role, command (`SELECT`/`INSERT`/`UPDATE`/`ALL`), `PERMISSIVE`/`RESTRICTIVE` mode, and `USING`/`WITH CHECK` semantics with zero bare `auth.uid()` or `auth.jwt()`. |
| **4. PostgreSQL `EXPLAIN` InitPlan & Live JWT RLS Enforcement** | **PASS** | `EXPLAIN (COSTS OFF)` confirms `InitPlan 1` / `InitPlan 2` caching on both `jaap_stats` (`auth.uid()`) and `sankalp_plans` (`auth.uid()` + `auth.jwt()`); transactional `ROLLBACK` JWT test confirms `reg1` sees `1` own row (`0` cross-user) and `is_anonymous=true` sees `1` own `jaap_stats` row and `0` `sankalp_plans` rows. |
| **5. Local Health Readiness Check** | **PASS** | `checkSupabaseHealth()` against `http://127.0.0.1:54321` returned `{"configured":true,"reachable":true,"authAvailable":true,"schemaReady":true,"schemaStatus":"ready"}`. |
| **6. Automated Tests, Typecheck, Lint & Build** | **PASS** | `8/8` targeted tests (`security-boundaries` + `migration-portability`), `104/104` `npm test`, `npm run typecheck`, `npm run lint` (`0` errors), and `npm run build` all pass. |
| **7. Hosted Supabase Splinter Advisor Re-Scan (`0003_auth_rls_initplan`)** | **NOT TESTED** | Hosted advisor service runs on remote Supabase platform only and cannot run on Mumbai until `20261222181500` is approved and applied remotely. (`InitPlan` verification via `EXPLAIN` proves optimizer behavior locally.) |

---

## 1. Exact Local Commands Executed

1. **Docker & Baseline Stack Initialization (`%TEMP%\mrj-rls-val`):**
   - Verified `docker info --format "ServerVersion={{.ServerVersion}} OSType={{.OSType}}"` -> `ServerVersion=29.10.2 OSType=linux`.
   - Initialized `%TEMP%\mrj-rls-val` via `supabase init`, copied the `11` baseline migrations (`0001`–`20261219180000`), and started local containers via `supabase start`.
2. **Before Snapshot Capture:**
   - Captured `pg_class.relrowsecurity` (`10` tables) and `pg_policies` (`15` policies) from `postgresql://postgres:postgres@127.0.0.1:54322/postgres` via `psql -v ON_ERROR_STOP=1` -> `BEFORE_BYTES=3925`.
3. **Migration Execution & Idempotency Test:**
   - Run 1: `psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f "F:\maharaj-ji-ram-jyoti\supabase\migrations\20261222181500_optimize_rls_initplan.sql"` (`15x DROP POLICY`, `15x CREATE POLICY`, exit `0`).
   - Run 2: Re-ran the identical `psql` command to prove idempotency (exit `0`).
4. **After Snapshot, `EXPLAIN` InitPlan & Transactional RLS Behavior Test:**
   - Captured `pg_class.relrowsecurity` and `pg_policies` -> `AFTER_BYTES=4119`.
   - Ran `BEGIN; ... SET LOCAL ROLE authenticated; ... EXPLAIN (COSTS OFF) ... ROLLBACK;` with synthetic local users (`reg1`, `reg2`, anonymous `user3`).
5. **Cleanup:**
   - Executed `supabase stop --no-backup` (`"Stopped supabase local development setup."`) and removed `%TEMP%\mrj-rls-val` (`TEMP_CLEANED=True`).

---

## 2. Before vs. After Policy Comparison (`15` Policies on `10` RLS-Enabled Tables)

- **RLS Tables:** `10` before (`ALL_ENABLED=true`) -> `10` after (`ALL_ENABLED=true`).
- **Policy Count:** `15` before -> `15` after.
- **Bare Calls Check:** `uidBare = false`, `wcUidBare = false`, `jwtBare = false`, `hasSelectWrap = true` across **all `15` policies**.

| Table | Policy | Mode / Roles / Cmd | Before Definition (`pg_policies`) | After Definition (`pg_policies` Stored Form) |
| :--- | :--- | :--- | :--- | :--- |
| `daily_jaap_stats` | `daily_stats_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `guest_jaap_imports` | `guest_imports_registered_only` | `RESTRICTIVE` / `{authenticated}` / `ALL` | `(( SELECT COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) AS "coalesce") IS FALSE)` | `(COALESCE(((( SELECT auth.jwt() AS jwt) ->> 'is_anonymous'::text))::boolean, false) IS FALSE)` |
| `guest_jaap_imports` | `guest_imports_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `jaap_events` | `jaap_events_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `jaap_stats` | `jaap_stats_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `jaap_sync_batches` | `jaap_sync_batches_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `mala_completions` | `mala_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `profiles` | `profiles_insert_own` | `PERMISSIVE` / `{authenticated}` / `INSERT` | `WITH CHECK: (auth.uid() = user_id)` | `WITH CHECK: (( SELECT auth.uid() AS uid) = user_id)` |
| `profiles` | `profiles_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `profiles` | `profiles_update_own` | `PERMISSIVE` / `{authenticated}` / `UPDATE` | `USING: (auth.uid() = user_id)` / `WITH CHECK: (auth.uid() = user_id)` | `USING: (( SELECT auth.uid() AS uid) = user_id)` / `WITH CHECK: (( SELECT auth.uid() AS uid) = user_id)` |
| `ram_wall_submissions` | `ram_wall_registered_only` | `RESTRICTIVE` / `{authenticated}` / `ALL` | `(( SELECT COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) AS "coalesce") IS FALSE)` | `(COALESCE(((( SELECT auth.jwt() AS jwt) ->> 'is_anonymous'::text))::boolean, false) IS FALSE)` |
| `ram_wall_submissions` | `ram_wall_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `sankalp_plans` | `sankalp_plans_registered_only` | `RESTRICTIVE` / `{authenticated}` / `ALL` | `(( SELECT COALESCE(((auth.jwt() ->> 'is_anonymous'::text))::boolean, false) AS "coalesce") IS FALSE)` | `(COALESCE(((( SELECT auth.jwt() AS jwt) ->> 'is_anonymous'::text))::boolean, false) IS FALSE)` |
| `sankalp_plans` | `sankalp_plans_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |
| `sankalp_progress` | `sankalp_select_own` | `PERMISSIVE` / `{authenticated}` / `SELECT` | `(auth.uid() = user_id)` | `(( SELECT auth.uid() AS uid) = user_id)` |

---

## 3. PostgreSQL Runtime RLS & `InitPlan` Proof

Executed inside a `ROLLBACK` transaction as `ROLE authenticated` against `127.0.0.1:54322` after applying `20261222181500`:

1. **Isolation Checks:**
   - Registered `reg1` (`is_anonymous: false`): `reg1_own_jaap_stats|1`, `reg1_own_sankalp_plans|1`, `reg1_cross_user_sankalp|0` (`reg2`'s row hidden).
   - Anonymous `user3` (`is_anonymous: true`): `anon_own_jaap_stats|1` (guest Jaap allowed), `anon_blocked_sankalp_plans|0` (`RESTRICTIVE` `sankalp_plans_registered_only` blocks anonymous access even to own `user_id`).
2. **`EXPLAIN (COSTS OFF)` Query Plans:**
   - `select user_id from public.jaap_stats`:
     ```text
     Index Only Scan using jaap_stats_pkey on jaap_stats
       Index Cond: (user_id = (InitPlan 1).col1)
       InitPlan 1
         ->  Result
     ```
   - `select user_id from public.sankalp_plans`:
     ```text
     Index Only Scan using sankalp_plans_pkey on sankalp_plans
       Index Cond: (user_id = (InitPlan 2).col1)
       Filter: (COALESCE((((InitPlan 1).col1 ->> 'is_anonymous'::text))::boolean, false) IS FALSE)
       InitPlan 1
         ->  Result
       InitPlan 2
         ->  Result
     ```
3. **Local Health API Check (`http://127.0.0.1:54321`):**
   - `{"configured":true,"reachable":true,"authAvailable":true,"schemaReady":true,"schemaStatus":"ready"}`.

---

## 4. Test Suite & Quality Gate Results

- **`node --test tests/security-boundaries.test.mjs tests/migration-portability.test.mjs`:** **`8/8` passed** (`0` failed).
- **`npm test`:** **`104/104` passed** (`0` failed, `0` skipped, `0` cancelled).
- **`npm run typecheck` (`tsc --noEmit`):** **Passed** (`0` errors).
- **`npm run lint` (`eslint .`):** **Passed** (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings).
- **`npm run build` (`next build`):** **Passed** (`/` ○, `/_not-found` ○, `/api/health` ƒ, `/offline` ○, `/robots.txt` ○, `/sitemap.xml` ○).

---

## 5. Limitations

- **Remote Supabase Splinter Linter (`NOT TESTED`):** Supabase's `0003_auth_rls_initplan` advisor (`get_advisors`) runs against the hosted Mumbai project (`tbxnnhmkwtohcxlwhzza`) and cannot be invoked until `20261222181500_optimize_rls_initplan.sql` is explicitly approved and applied remotely. However, PostgreSQL `EXPLAIN` output above confirms both `auth.uid()` and `auth.jwt()` compile into `InitPlan` scalar subqueries on PostgreSQL `17.12`.
- **Docker Container Cleanup:** The temporary `mrj-rls-val` Supabase stack and `%TEMP%\mrj-rls-val` directory were cleanly stopped and deleted; Mumbai Production (`tbxnnhmkwtohcxlwhzza`) remains completely untouched.

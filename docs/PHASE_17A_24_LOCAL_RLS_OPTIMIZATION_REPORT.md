# Phase 17A.24 — Forward-Only RLS Performance Optimization & Local Validation Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Migration Created:** [`supabase/migrations/20261222181500_optimize_rls_initplan.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261222181500_optimize_rls_initplan.sql)
- **Migration SHA-256:** `BA4D6B928B4B6D932DF08239B7E65BA91AD81CB2B5EEBC894CC398BC4268DB72`
- **Strict Scope:** Local migration authoring, portability/static tests, semantic policy comparison, and local Docker availability check (`0` Mumbai production SQL writes, `0` remote migrations, `0` Auth/Vercel/Git operations).
- **Status Classifications Used:** `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`

---

## Executive Summary

| Check | Classification | Summary |
| :--- | :--- | :--- |
| **1. Forward-Only Migration Creation (15 Policies)** | **PASS** | Wrapped all `12` direct `auth.uid()` policies and `3` `RESTRICTIVE` `auth.jwt()` policies with `(select auth.uid())` / `(select auth.jwt())` in `20261222181500_optimize_rls_initplan.sql`. |
| **2. Semantic Equivalence (Before vs. After)** | **PASS** | Verified all `15` policies preserve exact table, `PERMISSIVE`/`RESTRICTIVE` mode, `{authenticated}` role scope, `SELECT`/`INSERT`/`UPDATE`/`ALL` command, `USING`, and `WITH CHECK` security predicates. Zero policies dropped or weakened. |
| **3. `sankalp_progress_user_id_idx` Evaluation** | **PASS (Evidence-Based Omission)** | Repo-wide search shows `sankalp_progress` is referenced **only** in `0001_jaap_foundation.sql` (legacy unused table, `0` rows on Mumbai, active Sankalp uses `sankalp_plans`). Index intentionally omitted to avoid introducing an unnecessary `0005_unused_index` warning. |
| **4. Portability & Idempotency** | **PASS** | Unique 14-digit timestamp `20261222181500` sorts strictly after `20261219180000`; `DROP POLICY IF EXISTS` + `CREATE POLICY` guarantees safe repeatable execution without affecting `import_guest_jaap_snapshot` ordering. |
| **5. Local Supabase Docker Apply & Runtime Test** | **BLOCKED** | `docker info` failed (`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified` — Docker Desktop daemon not currently running). Did **not** substitute Mumbai production. |
| **6. Automated Tests, Typecheck, Lint & Build** | **PASS** | `npm test` (`104/104` passed), `npm run typecheck`, `npm run lint` (`0` errors, `7` pre-existing warnings), and `npm run build` all pass after final edits. |

---

## 1. Semantic Equivalence Comparison (`15` Policies: Before vs. After)

| # | Table | Policy Name | Mode / Role / Cmd | Before (`pg_policies` on Mumbai) | After (`20261222181500_optimize_rls_initplan.sql`) | Equivalent? |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `public.profiles` | `profiles_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 2 | `public.profiles` | `profiles_insert_own` | `PERMISSIVE` / `authenticated` / `INSERT` | `WITH CHECK (auth.uid() = user_id)` | `WITH CHECK ((select auth.uid()) = user_id)` | **PASS** |
| 3 | `public.profiles` | `profiles_update_own` | `PERMISSIVE` / `authenticated` / `UPDATE` | `USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)` | `USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id)` | **PASS** |
| 4 | `public.jaap_stats` | `jaap_stats_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 5 | `public.jaap_events` | `jaap_events_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 6 | `public.daily_jaap_stats` | `daily_stats_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 7 | `public.mala_completions` | `mala_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 8 | `public.jaap_sync_batches` | `jaap_sync_batches_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 9 | `public.sankalp_progress` | `sankalp_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 10 | `public.guest_jaap_imports` | `guest_imports_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 11 | `public.sankalp_plans` | `sankalp_plans_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 12 | `public.ram_wall_submissions` | `ram_wall_select_own` | `PERMISSIVE` / `authenticated` / `SELECT` | `(auth.uid() = user_id)` | `((select auth.uid()) = user_id)` | **PASS** |
| 13 | `public.sankalp_plans` | `sankalp_plans_registered_only` | `RESTRICTIVE` / `authenticated` / `ALL` | `(SELECT COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false)) IS FALSE` | `coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false` | **PASS** |
| 14 | `public.ram_wall_submissions` | `ram_wall_registered_only` | `RESTRICTIVE` / `authenticated` / `ALL` | `(SELECT COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false)) IS FALSE` | `coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false` | **PASS** |
| 15 | `public.guest_jaap_imports` | `guest_imports_registered_only` | `RESTRICTIVE` / `authenticated` / `ALL` | `(SELECT COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false)) IS FALSE` | `coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false` | **PASS** |

- **Why #13–#15 preserve exact semantics:** Both expressions evaluate to `true` when `is_anonymous` is missing/null/false (registered JWT) and `false` when `is_anonymous` is `true` (anonymous JWT), while moving `auth.jwt()` directly inside `(select auth.jwt())` satisfies Postgres InitPlan caching and resolves the `0003_auth_rls_initplan` detector.

---

## 2. `sankalp_progress_user_id_idx` Evidence-Based Evaluation (`PASS`)

- **Codebase search (`app/**/*`, `components/*`, `lib/*`, `supabase/migrations/*.sql`, `tests/*.mjs`):**
  - `sankalp_progress` appears **only** at DDL setup in [`0001_jaap_foundation.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0001_jaap_foundation.sql#L52-L77).
  - Active 40-day Cloud Sankalp RPCs (`start_my_sankalp`, `end_my_sankalp`) and UI queries ([`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L56)) target `public.sankalp_plans` exclusively; Mumbai `sankalp_progress` holds `0` rows.
- **Decision:** Omit `sankalp_progress_user_id_idx` from `20261222181500_optimize_rls_initplan.sql` because creating an unqueried index on an unused `0`-row table trades `0001_unindexed_foreign_keys` (INFO) for `0005_unused_index` (INFO) without improving runtime performance.

---

## 3. Local Docker Supabase Validation Status (`BLOCKED`)

- **Observed Check:** `docker info` & `docker ps -a` returned:
  `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine: open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.`
- **Outcome:** **`BLOCKED`** — Docker Desktop daemon is not currently running on this Windows host. Per strict safety instructions, no remote Mumbai database execution was substituted.
- **Live Linter & Execution Verification:** `NOT TESTED` until Docker Desktop is started and the clean local Supabase stack applies `0001`–`20261222181500`.

---

## 4. Verification Results (After Final Edits)

| Check | Result | Details |
| :--- | :--- | :--- |
| **`npm test`** | **PASS** | **`104/104` passed** (`0` failed, `0` skipped, `0` cancelled; includes `tests/migration-portability.test.mjs`, updated `tests/security-boundaries.test.mjs`, `tests/dual-mode-cloud-jaap.test.mjs`, `tests/supabase-health.test.mjs`) |
| **`npm run typecheck`** | **PASS** | `tsc --noEmit` exited `0` |
| **`npm run lint`** | **PASS** | `eslint .` exited `0` (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings) |
| **`npm run build`** | **PASS** | Next.js `16.5.1` Turbopack build passed (`/` ○, `/_not-found` ○, `/api/health` ƒ, `/offline` ○, `/robots.txt` ○, `/sitemap.xml` ○) |

---

## 5. Changed Files & Next Step

### Changed / Created Files (Local Only)
1. [`supabase/migrations/20261222181500_optimize_rls_initplan.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261222181500_optimize_rls_initplan.sql) *(created)* — Forward-only `(select auth.uid())` / `(select auth.jwt())` optimization for all `15` RLS policies.
2. [`tests/security-boundaries.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/security-boundaries.test.mjs) *(updated)* — Added static/semantic test ensuring all `15` policies use idempotent `DROP POLICY IF EXISTS` + `CREATE POLICY`, zero bare `auth.uid()`/`auth.jwt()` calls, and intact `3` `RESTRICTIVE` guards.
3. [`docs/PHASE_17A_24_LOCAL_RLS_OPTIMIZATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_24_LOCAL_RLS_OPTIMIZATION_REPORT.md) *(created)* — This report.

### Next Step
Start **Docker Desktop** on Windows and run the isolated temporary-workspace `supabase start` + `supabase db reset` + `supabase inspect db lint` (or `pg_policies` / `EXPLAIN` InitPlan check) against `0001`–`20261222181500` locally before seeking explicit approval to apply `20261222181500` to Mumbai (`tbxnnhmkwtohcxlwhzza`).

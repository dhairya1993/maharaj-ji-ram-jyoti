# Phase 17A.23B — Local Security Remediation Planning & Test Hardening Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Target Production Database (Read-Only Inspected):** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`)
- **Observed Remote Migration State (`list_migrations`):** `11` migrations applied (`0001`–`0007`, `20261214181054`, `0009`, `20261222141740 consolidate_guest_import_rpc`, `20261222175219 dual_mode_cloud_jaap`)
- **Scope:** Strictly local analysis, negative security test hardening, and RLS remediation SQL planning (`0` remote SQL writes, `0` Auth/Vercel changes, `0` Git commits/pushes, `0` synthetic requests against production).
- **Classifications Used:** `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`, `ACCEPTED RISK`

---

## Executive Security Summary

| Security / Performance Area | Classification | Findings |
| :--- | :--- | :--- |
| **1. Public `SECURITY DEFINER` RPCs (`get_global_jaap_totals`, `get_approved_ram_wall`)** | **PASS / ACCEPTED RISK (`0028`)** | Both public RPCs intentionally serve public read-only aggregates/approved wall feeds, contain zero `user_id`/`email`/`display_name`/pending data, exclude anonymous guest counts, and pin `search_path = public, pg_temp`. Covered by new automated data-minimization tests. |
| **2. All `14` Callable `SECURITY DEFINER` RPCs (+ Trigger `handle_new_ram_jyoti_user`)** | **PASS / ACCEPTED RISK (`0029`)** | All `15` `SECURITY DEFINER` functions enforce `search_path = public, pg_temp`, derive ownership from `auth.uid()`, check `app_metadata.role` (never `user_metadata`) for admin functions, enforce `is_anonymous` `42501` guards on registered-only flows, and revoke `anon`/`public` execution on non-public functions. |
| **3. RLS Performance (`15` `auth_rls_initplan` Advisor Findings)** | **PASS (Plan Ready) / FAIL (Live Latency Debt)** | Live `pg_policies` confirms `12` direct `auth.uid()` policies and `3` `RESTRICTIVE` `is_anonymous` policies triggering `0003_auth_rls_initplan`. Prepared an exact, semantics-preserving forward-only SQL script using `(select auth.uid())` and `(select auth.jwt())`. Not applied to production in this phase. |
| **4. Leaked Password Protection (`auth_leaked_password_protection`)** | **BLOCKED (Plan Tier) / ACCEPTED RISK** | HaveIBeenPwned password breach checks are disabled because Supabase gates this toggle to the **Pro plan (`$25/mo+`)**. |
| **5. Local Automated Tests & Quality Gates** | **PASS** (`NOT TESTED` vs live prod) | Added [`tests/security-boundaries.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/security-boundaries.test.mjs); `npm test` (`103/103`), `npm run typecheck`, `npm run lint` (`0` errors), and `npm run build` all pass locally. |

---

## 1. Public `SECURITY DEFINER` RPC Data Minimization Audit (`0028`)

Verified against live Mumbai function definitions (`pg_get_functiondef`) and local migrations:

1. **`public.get_global_jaap_totals()` (`anon, authenticated`, `SECURITY DEFINER`, `SET search_path TO 'public', 'pg_temp'`):**
   - **Exposed fields:** Strictly aggregate counts `{ total_jaap, total_mala, total_jyoti, today_jaap, participants }`.
   - **Privacy guarantees:** Excludes ephemeral guest rows (`where coalesce(s.is_anonymous_owner, false) = false`); never selects `user_id`, `email`, `display_name`, `jaap_events`, or personal daily breakdowns. Runtime wrapper [`fetchPublicGlobalJaapTotals`](file:///f:/maharaj-ji-ram-jyoti/lib/soft-launch.js#L64-L120) explicitly rebuilds the 5 numeric keys only and discards any unexpected transport properties.
2. **`public.get_approved_ram_wall()` (`anon, authenticated`, `SECURITY DEFINER`, `SET search_path TO 'public', 'pg_temp'`):**
   - **Exposed columns:** `TABLE(id uuid, entry_text text, created_at timestamptz)` filtered strictly `WHERE w.status = 'approved' ORDER BY w.created_at DESC LIMIT 100`.
   - **Privacy guarantees:** Never exposes `user_id`, `status`, `moderated_at`, `email`, `display_name`, pending submissions, or rejected entries.

- **Advisor Disposition (`0028_anon_security_definer_function_executable`):** **`ACCEPTED RISK`** — intentionally public aggregate/approved read endpoints; revoking `anon` or switching to `SECURITY INVOKER` without opening base tables would break public homepage counters.

---

## 2. Audit of All `14` Callable `SECURITY DEFINER` Functions (+ Trigger) (`0029`)

Verified on Mumbai (`pg_proc`) and across [`supabase/migrations/`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations): **all `15` functions (`14` API RPCs + trigger `handle_new_ram_jyoti_user`) declare `SECURITY DEFINER` and `proconfig = ["search_path=public, pg_temp"]`**.

| Function | Roles (`EXECUTE`) | `auth.uid()` / Scope | Anonymous (`is_anonymous`) Policy | Admin Role Source |
| :--- | :--- | :--- | :--- | :--- |
| `get_global_jaap_totals()` | `anon, authenticated` | Global aggregate (`is_anonymous_owner = false`) | Excludes anonymous data | N/A |
| `get_approved_ram_wall()` | `anon, authenticated` | Approved wall rows only (`status = 'approved'`) | Read-only public feed | N/A |
| `record_jaap_batch(uuid, integer, date)` | `authenticated` | `v_user := auth.uid()` + `jaap_sync_batches(user_id, batch_id)` | Allowed (`is_anonymous_owner` tracked) | N/A |
| `record_one_jaap(uuid)` | `authenticated` | Delegates to `record_jaap_batch(p_request_id, 1, null)` | Allowed (same as batch) | N/A |
| `reset_current_mala()` | `authenticated` | `v_user := auth.uid()`, `where user_id = v_user` | Allowed (resets own current count only) | N/A |
| `import_guest_jaap_snapshot(uuid, jsonb)` | `authenticated` | `v_user := auth.uid()`, `guest_jaap_imports(user_id, migration_id)` | Rejects repeat/non-empty anonymous import (`42501`) | N/A |
| `transfer_guest_jaap_to_account(...)` | `authenticated` | `v_user := auth.uid()`, validates `p_source_user_id <> v_user` & `auth.users.is_anonymous = true` | **Blocked (`42501`)** | N/A |
| `delete_my_personal_seva_data()` | `authenticated` | `v_user := auth.uid()`, `where user_id = v_user` across 8 user tables | Allowed for own `auth.uid()` (*note: retains `auth.users`, `profiles`, `sankalp_progress`*) | N/A |
| `start_my_sankalp(integer)` | `authenticated` | `v_user := auth.uid()`, `where user_id = v_user` | **Blocked (`42501`)** | N/A |
| `end_my_sankalp()` | `authenticated` | `auth.uid()`, `where user_id = auth.uid()` | **Blocked (`42501`)** | N/A |
| `submit_ram_wall_entry(text)` | `authenticated` | `v_user := auth.uid()`, `user_id = v_user`, `10/hr` cap | **Blocked (`42501`)** | N/A |
| `get_my_ram_wall_submissions()` | `authenticated` | `where w.user_id = auth.uid()` | **Blocked (`42501`)** | N/A |
| `get_pending_ram_wall_entries()` | `authenticated` | Selects pending entries (`id, entry_text, created_at`) | **Blocked (`42501`)** | `auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'` |
| `moderate_ram_wall_entry(uuid, text)` | `authenticated` | Pending state transition only (`approved`/`rejected`) | **Blocked (`42501`)** | `auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'` |
| *(Trigger)* `handle_new_ram_jyoti_user()` | `postgres, service_role` only | Inserts `new.id` (`profiles`, `jaap_stats`) | Sets `is_anonymous_owner` from `new.is_anonymous` | Never grants role (`user_metadata` only for `display_name`) |

- **Advisor Disposition (`0029_authenticated_security_definer_function_executable`):** **`ACCEPTED RISK`** — intentional design avoiding direct client `INSERT`/`UPDATE` grants on Jaap/Sankalp/Wall tables while enforcing ownership, anonymous separation, and admin `app_metadata.role` inside `SECURITY DEFINER` bodies.
- **UI Security Note Observed:** [`PhaseSixAdmin`](file:///f:/maharaj-ji-ram-jyoti/components/phase-six-admin.tsx#L49-L52) is guarded by PostgreSQL (`42501`), though [`PhaseFiveTools`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L50-L75) and [`RamJyotiApp`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx) explicitly strip anonymous sessions (`registeredSession = isRegisteredSession(session) ? session : null`) before rendering registered-only sections.

---

## 3. RLS Performance Remediation SQL (`15` `auth_rls_initplan` Findings)

### Root Cause Observed in Live `pg_policies`
1. **12 `PERMISSIVE` own-row policies** call `auth.uid()` directly (`(auth.uid() = user_id)`), triggering per-row re-evaluation in planner scans.
2. **3 `RESTRICTIVE` anonymous-exclusion policies** (`sankalp_plans_registered_only`, `ram_wall_registered_only`, `guest_imports_registered_only`) wrapped `COALESCE(...)` inside `SELECT COALESCE(auth.jwt() ...)` rather than calling `(select auth.jwt())` directly, causing Supabase's linter (`0003_auth_rls_initplan`) to flag `auth.jwt()` inside the subselect.

### Prepared Safe Forward-Only Remediation Script (NOT Applied to Production)

Preserves **every existing `PERMISSIVE`/`RESTRICTIVE` mode, role (`authenticated`), command scope, `USING`, and `WITH CHECK` semantics** identically while wrapping `(select auth.uid())` and `(select auth.jwt())`:

```sql
-- Proposed Phase 17A.24 forward-only RLS performance optimization (DO NOT apply without explicit approval).
-- Resolves all 15 auth_rls_initplan warnings without weakening any USING or WITH CHECK predicate.

-- 1. profiles (SELECT, INSERT, UPDATE)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. Jaap, Sankalp & Import own-row SELECT policies
drop policy if exists "jaap_stats_select_own" on public.jaap_stats;
create policy "jaap_stats_select_own"
  on public.jaap_stats for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "jaap_events_select_own" on public.jaap_events;
create policy "jaap_events_select_own"
  on public.jaap_events for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "daily_stats_select_own" on public.daily_jaap_stats;
create policy "daily_stats_select_own"
  on public.daily_jaap_stats for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "mala_select_own" on public.mala_completions;
create policy "mala_select_own"
  on public.mala_completions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "sankalp_select_own" on public.sankalp_progress;
create policy "sankalp_select_own"
  on public.sankalp_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "guest_imports_select_own" on public.guest_jaap_imports;
create policy "guest_imports_select_own"
  on public.guest_jaap_imports for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "sankalp_plans_select_own" on public.sankalp_plans;
create policy "sankalp_plans_select_own"
  on public.sankalp_plans for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "ram_wall_select_own" on public.ram_wall_submissions;
create policy "ram_wall_select_own"
  on public.ram_wall_submissions for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "jaap_sync_batches_select_own" on public.jaap_sync_batches;
create policy "jaap_sync_batches_select_own"
  on public.jaap_sync_batches for select to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Restrictive registered-only policies wrapping (select auth.jwt()) directly
drop policy if exists "sankalp_plans_registered_only" on public.sankalp_plans;
create policy "sankalp_plans_registered_only"
  on public.sankalp_plans
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false);

drop policy if exists "ram_wall_registered_only" on public.ram_wall_submissions;
create policy "ram_wall_registered_only"
  on public.ram_wall_submissions
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false);

drop policy if exists "guest_imports_registered_only" on public.guest_jaap_imports;
create policy "guest_imports_registered_only"
  on public.guest_jaap_imports
  as restrictive
  for all
  to authenticated
  using (coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) is false);

-- Optional accompanying FK index (0001_unindexed_foreign_keys on sankalp_progress):
-- create index if not exists sankalp_progress_user_id_idx on public.sankalp_progress(user_id);
```

*(Note on `0005_unused_index` INFO for `jaap_sync_batches_user_processed_idx`: retain this index — `jaap_sync_batches` was just deployed and has zero batch traffic yet.)*

---

## 4. Leaked Password Protection Limitation (`auth_leaked_password_protection`)

- **Current Status:** **Disabled** on `tbxnnhmkwtohcxlwhzza`.
- **Plan Constraint:** Supabase HaveIBeenPwned (HIBP) compromised-password rejection requires the **Supabase Pro plan (`$25/mo+`) or Enterprise** and is unavailable under `tier_free` (`₹0` budget).
- **Disposition:** **`BLOCKED` (budget/plan tier) / `ACCEPTED RISK`**, partially mitigated by enforcing `>= 8` character password minimums in Dashboard & UI (`>= 8` client recovery constraint + server-side Auth policy). Re-enable immediately if the project upgrades to Pro.

---

## 5. Local Test Hardening & Quality Verification Results

### Files Added / Changed
- **Added [`tests/security-boundaries.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/security-boundaries.test.mjs):**
  - Verifies `get_global_jaap_totals()` SQL + runtime client transport minimization (strips unexpected `user_id`, `email`, `pending_entries`, negative counts).
  - Verifies `get_approved_ram_wall()` projection minimization (approved rows only, zero PII/status/moderation columns).
  - Verifies all `15` `SECURITY DEFINER` definitions pin `search_path = public, pg_temp` and never use `user_metadata` for roles.
  - Verifies negative authorization contracts for unauthenticated (`public, anon` revocations + `auth.uid()` checks), anonymous JWTs (`42501` guards + restrictive RLS), cross-user protections (`transfer_guest_jaap_to_account` rejecting registered targets & duplicate claims), and non-admin callers (`app_metadata.role` check).
  - Verifies client anonymous-session isolation and `toSafeUserError()` leakage masking.
- **Created [`docs/PHASE_17A_23B_LOCAL_SECURITY_REMEDIATION_PLAN.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_23B_LOCAL_SECURITY_REMEDIATION_PLAN.md)** (this report).

### Exact Command Results (Run After Final Code/Test Edit)

| Check | Result | Exact Observed Output |
| :--- | :--- | :--- |
| **`npm test`** | **PASS** | **`103/103` passed** (`0` failed, `0` skipped, `0` cancelled; includes `5` new test suites in `tests/security-boundaries.test.mjs`) |
| **`npm run typecheck`** | **PASS** | `tsc --noEmit` exited `0` |
| **`npm run lint`** | **PASS** | `eslint .` exited `0` (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings) |
| **`npm run build`** | **PASS** | Next.js `16.5.1` Turbopack build succeeded (`/` ○, `/_not-found` ○, `/api/health` ƒ, `/offline` ○, `/robots.txt` ○, `/sitemap.xml` ○) |
| **Live Production Synthetic Execution / Mutating Checks** | **NOT TESTED** | Strictly avoided per Phase 17A.23B safety rules (`0` real or synthetic users/writes against `tbxnnhmkwtohcxlwhzza`). |

---

## 6. Remaining Risks & Recommended Next Step

### Remaining Risks
1. **RLS Performance Advisory (`0003_auth_rls_initplan` — LOW at 1-user scale, MEDIUM at scale):** Until the Section 3 `(select auth.uid())` / `(select auth.jwt())` policy update is approved and applied, high-concurrency queries evaluate `auth.uid()`/`auth.jwt()` per row.
2. **Auth Delivery & Bot Abuse (`CRITICAL/HIGH` for Public Launch):** Built-in SMTP restriction (`email_address_not_authorized`), disabled `external.anonymous_users`, Turnstile CAPTCHA decision, missing `NEXT_PUBLIC_SITE_URL` on Vercel `Production`, and Pro-gated HIBP check remain open operational items.
3. **`delete_my_personal_seva_data()` Residual Data Note (`LOW`):** Deletes `8` core tables for `auth.uid()` while retaining legacy `sankalp_progress` and `profiles` (plus `auth.users`); document clearly in privacy/deletion UI or add `sankalp_progress` in a future migration if needed.

### Recommended Next Step
Review and approve whether to package Section 3's additive `(select auth.uid())` / `(select auth.jwt())` RLS optimization SQL (plus `sankalp_progress_user_id_idx`) into a new forward-only timestamped migration (`supabase/migrations/20261223..._optimize_rls_initplan.sql`), validate it on local Docker Supabase first, and then apply it to Mumbai with your existing pre-migration backup safety practices before moving to Auth/Vercel final configuration.

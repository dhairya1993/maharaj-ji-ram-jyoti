# PHASE 17A.16C — Critical Defect Remediation & Reliability Hardening Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration`  
**Date:** 2026-12-19  
**Baseline:** Phase 17A.16 Implementation & Phase 17A.16B Independent Audit (`docs/PHASE_17A_16B_INDEPENDENT_AUDIT_AND_LOCAL_E2E_REPORT.md`)  
**Scope:** Local defect remediation, regression testing, build/UI verification, and isolated temporary local Supabase (PostgreSQL 17 + GoTrue + PostgREST) E2E testing. Zero remote Mumbai Supabase, Auth, Git, or Vercel changes performed.

---

## 1. Remediated Findings & Severities

| Finding ID | Original Severity | Summary of Defect | Remediation Status |
| --- | --- | --- | --- |
| `IDEMP-01` | **HIGH** | Bounded `128`-UUID `recent_sync_ids` array could evict unacknowledged batches and duplicate Jaap on delayed retry | **RESOLVED (Unit + Live Local PG17)** |
| `CONC-01` | **HIGH** | Two unauthenticated guest tabs could race `signInAnonymously()` and overwrite/orphan the first guest identity; `subscribeToAuthEvents` ignored `SIGNED_IN`/`SIGNED_OUT` | **RESOLVED (Unit + Code Contract)** |
| `SQL-01` | **MEDIUM** | `import_guest_jaap_snapshot` lacked anonymous reuse limits; `get_global_jaap_totals()` counted anonymous guest rows despite UI privacy copy | **RESOLVED (Unit + Live Local PG17)** |
| `SQL-02` | **MEDIUM** | `transfer_guest_jaap_to_account` could raise unhandled `23505` on concurrent `guest_imports_source_guest_unique`; snapshot allowed `mala * 108 + current_mala > total_jaap` | **RESOLVED (Unit + Live Local PG17)** |
| `TRANSFER-01` | **MEDIUM** | Unsynced offline guest queue batches under `guestSession.user.id` were dropped when switching to a registered account if cloud `source_stats.total_jaap > 0` | **RESOLVED (Unit + Live Local PG17)** |
| `CONC-03` | **LOW** | Non-retryable queue errors (`> 365` days) stalled subsequent batches; `chant()` didn't sync server `today_jaap`; `.transfer-modal` lacked Escape/focus trap | **RESOLVED (Unit + Code Contract)** |
| `UI-01` | **LOW** | Header brand `"MAHARAJ JI"` clipped slightly against the `"हिन्दी"` language dropdown at `320px` mobile width | **RESOLVED (Browser Verified)** |

---

## 2. Exact SQL & Source Code Changes

### 2.1 Migration (`supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql`)
- **`public.jaap_sync_batches` (`IDEMP-01`):**
  - Created table `(user_id uuid, batch_id uuid, delta integer check (1..10000), jaap_date date, processed_at timestamptz, primary key (user_id, batch_id))` with `RLS` enabled and `jaap_sync_batches_select_own` (`auth.uid() = user_id`), managed strictly via `SECURITY DEFINER` RPCs.
  - Updated `record_jaap_batch(p_batch_id, p_delta, p_jaap_date)` to lock `jaap_stats` `for update` and insert into `public.jaap_sync_batches` with `on conflict (user_id, batch_id) do nothing returning batch_id`. Duplicate detection now relies **solely** on this durable primary key (`recent_sync_ids` remains optional metadata only).
  - Updated `record_jaap_batch` response to include authoritative `jaap_date`, `target_date_jaap`, `today_date`, and `today_jaap`.
  - Updated `delete_my_personal_seva_data()` to also delete `public.jaap_sync_batches where user_id = v_user`.
- **`public.get_global_jaap_totals()` (`SQL-01`):**
  - Filtered `public.jaap_stats` and `daily_jaap_stats` joins by `coalesce(is_anonymous_owner, false) = false` so ephemeral anonymous guest sessions never affect public community counters, aligning SQL behavior with the UI privacy copy.
- **`public.import_guest_jaap_snapshot(uuid, jsonb)` (`SQL-01` & `SQL-02`):**
  - Enforced `(v_mala * 108 + v_current) <= v_total`, preserved PG17 `jsonb_object_keys()` and `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, updated `sync_version`/`last_synced_at`, used `generate_series` + `on conflict do nothing` for `mala_completions`, and restricted anonymous callers to a single initial one-time seed while preserving idempotent retries of the same `p_migration_id`.
- **`public.transfer_guest_jaap_to_account(...)` (`SQL-02` & `TRANSFER-01`):**
  - Added `p_offline_batches jsonb default '[]'::jsonb` to fold unseen guest offline batches (skipping any `batchId` already in `jaap_sync_batches` for `p_source_user_id` or `v_user`) even when cloud `source_stats.total_jaap > 0`, and persisted transferred batch IDs into `jaap_sync_batches`.
  - Added `exception when unique_violation` handler around `guest_jaap_imports` insert: same-user collision returns `{ duplicate: true }` cleanly; cross-account claim raises `42501` (`'Guest session has already been transferred to another account'`).
  - Enforced `(v_mala * 108 + v_current) <= v_total`.

### 2.2 Application & Library Changes
- [`lib/jaap-sync.js`](file:///f:/maharaj-ji-ram-jyoti/lib/jaap-sync.js): Added in-runtime Promise mutex serialization fallback inside `withTabLock` when `navigator.locks` is unavailable, plus deterministic `resolveAuthStateTransition(...)` helper.
- [`lib/offline-jaap.js`](file:///f:/maharaj-ji-ram-jyoti/lib/offline-jaap.js): Added `REJECTED_OFFLINE_JAAP_KEY`, `removeQueuedJaapForUser`, `exportQueuedBatchesForTransfer`, and `isNonRetryableSyncError`.
- [`lib/guest-import.js`](file:///f:/maharaj-ji-ram-jyoti/lib/guest-import.js): Extended `PendingGuestTransfer` with validated `queuedBatches` (`[{ batchId, delta, jaapDate }]`).
- [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts): Updated `recordCloudJaap`/`recordCloudJaapBatch` types (`jaap_date`, `target_date_jaap`, `today_date`, `today_jaap`) and forwarded `p_offline_batches` in `transferGuestJaapToAccount`.
- [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx):
  - Serialized `ensureGuestCloudSession()` under `withTabLock('mrj-anon-bootstrap-lock')`, checking `getValidSession()` before `signInAsGuestAnonymously()` and persisting deterministic `LOCAL_SEED_MIGRATION_KEY` before `importGuestSnapshot`.
  - Handled `PASSWORD_RECOVERY`, `INITIAL_SESSION`, `SIGNED_IN`, `TOKEN_REFRESHED`, `USER_UPDATED`, and `SIGNED_OUT` via `resolveAuthStateTransition`, preserving anonymous guest snapshots on unexpected replacement/sign-out without reviving silent imports (`session_restore`).
  - Preserved guest offline batches during `captureGuestTransferBeforeAuthSwitch()` and cleaned them strictly after verified `executeGuestTransfer()` RPC completion.
  - Quarantined non-retryable queue failures (`isNonRetryableSyncError`) to `REJECTED_OFFLINE_JAAP_KEY` so valid batches continue syncing; refreshed cloud stats on tab focus/visibility and consumed server `today_jaap`.
  - Added `transferModalRef` with `Escape` dismissal, initial focus, Tab/Shift+Tab trap, and backdrop click dismissal.
- [`app/globals.css`](file:///f:/maharaj-ji-ram-jyoti/app/globals.css): Constrained `.brand` (`flex:1 1 auto;min-width:0;overflow:hidden`) and added text ellipsis at `@media(max-width:370px)` so header brand never collides with `.language-select` at `320px`.
- [`tests/migration-portability.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/migration-portability.test.mjs) & [`tests/dual-mode-cloud-jaap.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/dual-mode-cloud-jaap.test.mjs): Updated final defining migration assertion (`20261219180000_dual_mode_cloud_jaap.sql`) and expanded suite with deterministic regression tests for every Phase 17A.16C scenario.

---

## 3. Rollback Considerations & Backup/Restore Documentation

- **Pre-Rollout Requirement:** Before applying `20261219180000_dual_mode_cloud_jaap.sql` to Mumbai (`tbxnnhmkwtohcxlwhzza`), take a complete schema+data database dump (`pg_dump` using existing backup scripts) as baseline recovery point.
- **Durable Batch Ledger in Backups (`public.jaap_sync_batches`):**
  - Backup and restore procedures **must include `public.jaap_sync_batches`** alongside `jaap_stats`, `daily_jaap_stats`, `mala_completions`, `guest_jaap_imports`, `sankalp_plans`, and `ram_wall_submissions` so restored instances never lose knowledge of previously synced `batch_id`s from offline clients.
- **Migration Rollback Considerations:**
  - Dropping `public.jaap_sync_batches` cleanly requires first restoring the previous `record_jaap_batch` / `record_one_jaap` (`0001`), `import_guest_jaap_snapshot` (`20261218201500`), `get_global_jaap_totals` (`0002`), and `delete_my_personal_seva_data` (`0004`) definitions, then dropping `transfer_guest_jaap_to_account`, restrictive anonymous policies, `guest_imports_source_guest_unique`, `jaap_sync_batches`, and added columns — **only if zero live anonymous users or post-migration batches need to be preserved** (otherwise a forward fix is strongly preferred over destructive rollback).

---

## 4. Verification Matrix & Exact Results

### 4.1 Automated Codebase Checks
| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Unit & Regression Tests | `npm test` | **PASS (95/95)** | `0` failed, `0` cancelled, `0` skipped (`tests/*.test.mjs`) |
| TypeScript Check | `npm run typecheck` | **PASS** | `tsc --noEmit` exited `0` |
| ESLint | `npm run lint` | **PASS (0 errors)** | `0` errors; `7` pre-existing `react-hooks/set-state-in-effect` warnings in untouched phase components |
| Production Build | `npm run build` | **PASS** | `next build` succeeded (`16.5.1` Turbopack), exit `0` |

### 4.2 Local Isolated Supabase E2E (`mrj-e2e-17a16c`, Postgres 17 + GoTrue + PostgREST)
Executed in temporary directory `%TEMP%\mrj-e2e-17a16c` (outside repo, cleaned up and stopped with `supabase stop --no-backup` afterwards):
- `supabase start` applied **all 11 migrations** (`0001` through `20261219180000`) cleanly on fresh PostgreSQL 17 with `enable_anonymous_sign_ins: true` locally.
- Live API script (`E2E_EXIT=0`) executed against `http://127.0.0.1:54321` verified:
  1. **Anonymous sign-in (`PASS`):** Created disposable Guest A & Guest B with `is_anonymous = true`.
  2. **`SQL-01` & `SQL-02` live Postgres (`PASS`):** Invalid snapshot invariant (`mala * 108 + current > total`) rejected; initial Guest A seed accepted & idempotently retried; second distinct anonymous `import_guest_jaap_snapshot` rejected with `42501`; `get_global_jaap_totals()` returned `0` for anonymous Guest A and `175` only for Registered C.
  3. **Live RLS & `42501` isolation (`PASS`):** Anonymous Guest A rejected (`42501`) on `start_my_sankalp`, `end_my_sankalp`, `submit_ram_wall_entry`, `get_my_ram_wall_submissions`, `get_pending_ram_wall_entries`, `moderate_ram_wall_entry`, and `transfer_guest_jaap_to_account`; Guest B reading `jaap_stats` saw `0` rows from Guest A.
  4. **Live `IDEMP-01` (`> 140` batches) + concurrent duplicates + `108` Mala/Jyoti (`PASS`):** Registered C recorded `25` + `10` (concurrent duplicate pair -> exactly 1 applied, 1 `duplicate: true`) + `140` single batches = `175` (`1` Mala, `1` Jyoti, `67/108`, `today_jaap = 175`); retrying the very first batch after `141` intervening commits returned `duplicate: true` with totals unchanged at `175`.
  5. **Live `TRANSFER-01`, concurrent unique claim race & cleanup (`PASS`):** Merging non-anonymous Registered D blocked (`42501`); merging Guest A (`15` cloud including `5`-Jaap ACK-lost batch + `10`-Jaap unseen offline batch) while Registered D concurrently raced to claim Guest A gave exact merged total `200`, folded `1` unseen batch (`0` duplicate on the `5`-Jaap ACK-lost batch), caught cross-account contention cleanly (`42501`, no `23505`), retried idempotently, verified `keep_account` preserved target totals, verified non-admin moderation block (`42501`), and verified `delete_my_personal_seva_data()` cleared `jaap_sync_batches`.

### 4.3 Browser Viewport Check (`UI-01` Verification)
Inspected local production build on `http://localhost:3178` (read-only, daemon terminated cleanly afterward):
- **`320×680` (`PASS`):** Zero overlap (`6.00px` gap between `header .brand` at `x:10..103.83` and `.language-select` at `x:109.83`), brand text cleanly ellipsized (`MAHAR...`), zero horizontal overflow, `0` console errors.
- **`375×812` & `1280×800` (`PASS`):** Zero horizontal overflow, `0` console errors.

### 4.4 Explicit Remaining Untested / Blocked Scope
| Area | Status | Reason / Note |
| --- | --- | --- |
| Live multi-tab browser UI E2E (clicking Chant simultaneously in two real browser tabs against live local Supabase + browser offline/online toggle) | **NOT TESTED** | Verified separately via Node unit concurrency/state-transition tests + live Postgres/GoTrue API E2E; full interactive two-tab browser E2E against running local Supabase stack was not scripted in Playwright/Chrome DevTools |
| Remote Mumbai Supabase rollout (`tbxnnhmkwtohcxlwhzza`) & Auth Dashboard Anonymous Sign-ins + Custom SMTP | **BLOCKED (Pending Owner Approval)** | Remote changes prohibited in Phase 17A.16C |

---

## 5. Remaining Risks & Pre-Rollout Checklist

1. **Unresolved HIGH/MEDIUM Defects:** **None known** locally (`IDEMP-01`, `CONC-01`, `SQL-01`, `SQL-02`, and `TRANSFER-01` are all remediated and verified in unit/contract tests plus isolated local PostgreSQL 17 E2E).
2. **Recommended Optional Interactive Check:** A quick manual/automated two-tab browser sanity check (clicking Chant in two open tabs and executing Guest-to-Registered transfer in the browser UI) against `supabase start` before pushing/deploying provides end-to-end UI confidence, though database, RPC, and state-machine invariants are now live-verified.
3. **Operational Limits Remain:** Supabase anonymous sign-in rate limit (`30/hr` per IP) and periodic cleanup of abandoned 0-Jaap anonymous `auth.users` rows remain Supabase platform considerations, along with Custom SMTP setup for public email confirmation/password reset.

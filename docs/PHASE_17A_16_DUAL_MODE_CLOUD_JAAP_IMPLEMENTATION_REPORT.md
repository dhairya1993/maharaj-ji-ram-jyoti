# PHASE 17A.16 — Dual-Mode Cloud Jaap Storage Implementation Report

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration`  
**Supabase Target:** Mumbai (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`)  
**Scope:** Local implementation, database migration authoring, and offline/contract verification only (zero remote Supabase, Auth, RLS, Git, or Vercel mutations performed)

---

## 1. Architecture Overview

Maharaj Ji Ram Jyoti now supports **dual-mode cloud Jaap persistence** while keeping the existing Email + Password authentication, password recovery, soft-launch isolation, and backup/export features intact:

1. **Guest Mode (Supabase Anonymous Authentication):**
   - Visitors without an email/password account remain in Guest mode by default without blocking initial render.
   - On the guest user's first Jaap interaction (when Supabase is configured and soft-launch mode is off), `ensureGuestCloudSession()` lazily invokes `supabase.auth.signInAnonymously()`, establishing a unique anonymous Supabase user UUID (`is_anonymous = true` in the JWT).
   - Jaap counts, `108` Mala / Digital Jyoti milestones, and `daily_jaap_stats` are persisted compactly in Supabase Cloud (`public.jaap_stats`, `public.daily_jaap_stats`, `public.mala_completions`) and restored automatically when returning in the same browser session.
   - Both the main workspace and the Account modal (`components/account-control.tsx`) display a localized (`en` / `hi` / `gu`) notice explaining that guest cloud sessions are temporary and may not be recoverable if browser data or the session is cleared.

2. **Registered Mode (Email + Password):**
   - Preserves existing Email + Password signup, login, logout, PKCE recovery callback, and disabled Google OAuth (`external.google = false`).
   - Registered sessions (`isRegisteredSession(session)`) restore full cloud Jaap progress across devices under the registered user's UUID, with full RLS isolation (`auth.uid() = user_id`).
   - Guest-only sessions are cleanly separated (`registeredSession` vs `isGuestCloud`) so anonymous guests cannot access registered-only modules (`PhaseFiveTools` Sankalp/Ram Wall, `PhaseSixAdmin` moderation, or signed-in Account modal views).

3. **Compact Storage & Batch Synchronization:**
   - Individual Jaap increments coalesce locally in compact offline batch entries (`enqueueCompactOfflineJaap`, up to `delta = 10000` per batch) and seal before flush (`sealOfflineBatch`).
   - Sync writes execute through `public.record_jaap_batch(p_batch_id, p_delta, p_jaap_date)`, updating summary columns (`total_jaap`, `total_mala`, `total_jyoti`, `current_mala_count`, `daily_jaap_stats`, `sync_version`, `last_synced_at`, `updated_at`) without inserting per-chant rows into `jaap_events`.
   - Client fallback preserves compatibility with existing `0001`–`0009` schemas via `isMissingSchemaObjectError` until migration `20261219180000` is approved and applied.

4. **Multi-Tab Concurrency & Network/Session Resilience:**
   - `lib/jaap-sync.js` wraps sync/transfer critical sections in `withTabLock` (`navigator.locks`) and propagates updates across open tabs via `BroadcastChannel` (`JAAP_SYNC_CHANNEL_NAME`) and `storage` events.
   - `shouldAcceptCloudSnapshot()` enforces monotonic `sync_version` acceptance so stale out-of-order responses never overwrite newer client/cloud totals.
   - Expired anonymous/registered sessions or transient network failures queue updates locally in `offline-jaap.js` for automatic retry without losing taps.

---

## 2. Files Changed & Created

### New Files
- `supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql` — Forward-only SQL migration for compact batch Jaap RPC, anonymous-vs-registered hardening, and guest-to-account transfer/conflict RPC.
- `lib/jaap-sync.js` — Cross-tab lock (`navigator.locks`), `BroadcastChannel` event helper, and monotonic `sync_version` guard (`shouldAcceptCloudSnapshot`).
- `tests/dual-mode-cloud-jaap.test.mjs` — 6 automated unit/contract tests covering compact offline batching, state-machine batch idempotency, conflict resolution, anonymous JWT/SQL guards, and multi-tab snapshot monotonicity.
- `docs/PHASE_17A_16_DUAL_MODE_CLOUD_JAAP_IMPLEMENTATION_REPORT.md` — This implementation & verification report.

### Modified Tracked Files (Phase 17A.16 Scope)
- `lib/offline-jaap.js` — Preserved existing queue exports (`sanitizeOfflineQueue`, `enqueueOfflineJaap`, `removeQueuedJaap`) and added compact coalescing batch helpers (`enqueueCompactOfflineJaap`, `sealOfflineBatch`, `countPendingOfflineJaap`).
- `lib/guest-import.js` — Preserved existing consent decision exports (`GUEST_IMPORT_DECISION_KEY_PREFIX`, `resolveGuestImportAction`, etc.) and added pending cloud-guest transfer state, conflict classification (`resolveGuestTransferConflict`), and additive preview helpers (`PENDING_GUEST_TRANSFER_KEY`, `buildPendingGuestTransfer`, `sanitizePendingGuestTransfer`, `computeMergedJaapPreview`).
- `lib/supabase-browser.ts` — Added `isAnonymousSession`, `isRegisteredSession`, `signInAsGuestAnonymously`, `recordCloudJaapBatch`, `transferGuestJaapToAccount`, `sync_version`/`last_synced_at` handling in `loadCloudJaapStats`, and `isMissingSchemaObjectError` fallback.
- `components/account-control.tsx` — Added `guestCloudActive` notice (`guestCloudNotice` in `en`, `hi`, `gu`) and `onBeforeAuthSwitch` hook before `signInWithEmail`, `signUpWithEmail`, and `beginGoogleSignIn`.
- `components/ram-jyoti-app.tsx` — Integrated `isGuestCloud` vs `registeredSession` state, lazy anonymous sign-in, compact offline batch queue flush under `withTabLock`, cross-tab sync listeners, pre-auth guest snapshot capture, and the trilingual Transfer / Conflict Resolution modal.
- `app/globals.css` — Added responsive styles for `.auth-guest-cloud-note` and `.transfer-modal`.

*(Note: Previously existing uncommitted files from Phases 17A.7.2–17A.15 remain untouched in the working tree.)*

---

## 3. Proposed Database Migration (`20261219180000_dual_mode_cloud_jaap.sql`)

**Status:** Authored locally only. **NOT applied** locally (Docker daemon unavailable) and **NOT applied** remotely.

Key schema and RPC changes:
1. **`public.jaap_stats` extensions:**
   - Adds `last_synced_at timestamptz`, `sync_version bigint not null default 0`, `recent_sync_ids uuid[] not null default '{}'`, and `is_anonymous_owner boolean not null default false`.
2. **`public.guest_jaap_imports` extensions:**
   - Adds `source_guest_user_id uuid` and `resolution_strategy text` (`'merge'` or `'keep_account'`).
   - Adds partial unique index `guest_imports_source_guest_unique` on `(user_id, source_guest_user_id)` where `source_guest_user_id is not null` to prevent duplicate transfers of the same anonymous guest UUID.
3. **`public.handle_new_ram_jyoti_user()` update:**
   - Populates `is_anonymous_owner` on initial user provisioning.
4. **Compact batch RPC `public.record_jaap_batch(p_batch_id uuid, p_delta integer default 1, p_jaap_date date default null)`:**
   - Acquires row-level lock (`for update`) on `jaap_stats`.
   - Enforces idempotency via bounded `128`-UUID `recent_sync_ids` ring buffer.
   - Computes `108 Jaap = 1 Mala` and Jyoti increments in SQL.
   - Upserts `daily_jaap_stats` within bounded range `[v_today - 365, v_today + 1]` and inserts 1 `mala_completions` row per 108-count milestone.
   - Increments `sync_version` and `last_synced_at`; writes **zero** per-chant rows to `jaap_events`.
   - Updates `public.record_one_jaap(uuid)` to delegate to `record_jaap_batch(p_request_id, 1, null)` and updates `public.reset_current_mala()` to advance `sync_version` and `last_synced_at`.
5. **Guest-to-Account Transfer RPC `public.transfer_guest_jaap_to_account(...)`:**
   - Supports parameters `(p_migration_id uuid, p_source_user_id uuid default null, p_snapshot jsonb default null, p_strategy text default 'merge')`.
   - Rejects anonymous callers (`42501`).
   - Validates `p_source_user_id <> v_user` and verifies against `auth.users` that `is_anonymous = true` whenever `p_source_user_id` is provided, blocking any attempt to merge another registered user's account.
   - Supports `'merge'` (additive counts + daily date merge + `108` Mala recomputation) and `'keep_account'` (records resolution in `guest_jaap_imports` without overwriting registered totals).
   - Enforces idempotency via `(user_id, migration_id)` and `guest_imports_source_guest_unique`.

---

## 4. RLS & `is_anonymous` Security Review

- **Anonymous JWT Gating in RPCs:** `start_my_sankalp`, `end_my_sankalp`, `submit_ram_wall_entry`, `get_my_ram_wall_submissions`, `get_pending_ram_wall_entries`, `moderate_ram_wall_entry`, and `transfer_guest_jaap_to_account` explicitly verify `(auth.jwt() ->> 'is_anonymous')` and reject anonymous sessions with SQLSTATE `42501`.
- **Restrictive RLS Policies Added:**
  - `sankalp_plans_registered_only`
  - `ram_wall_registered_only`
  - `guest_imports_registered_only`
- **Account Isolation:** `jaap_stats`, `daily_jaap_stats`, and `mala_completions` continue to enforce `auth.uid() = user_id`, isolating anonymous and registered users alike.
- **Limitation (Static Review Only):** Live Postgres/PostgREST policy enforcement with real anonymous vs registered JWTs has not been executed yet because Docker Desktop is not running locally and remote changes are outside Phase 17A.16 authorization.

---

## 5. Guest-to-Account Transfer & Conflict Resolution Strategy

1. **Capture Before Auth Switch:** Before `AccountControl` triggers Email login, signup, or OAuth (`onBeforeAuthSwitch`), `ram-jyoti-app.tsx` captures the active guest state (anonymous `user.id`, `totalJaap`, `dailyHistory`, local backup counts) into `PENDING_GUEST_TRANSFER_KEY` (`buildPendingGuestTransfer` only permits `'anonymous_cloud'` or `'local'` sources — never `'registered'`).
2. **Conflict Detection (`resolveGuestTransferConflict`):**
   - **Registered account has existing progress (`> 0`) AND guest snapshot has progress (`> 0`):** Enters `conflict_prompt` (manual confirmation required; never silently overwrites or silently merges). User explicitly chooses **Combine both (`merge`)**, **Keep account data only (`keep_account`)**, or **Decide later**.
   - **Registered account is empty (`0`) and guest has progress:** Prompts user to import guest progress (`prompt`), preserving guest data locally if dismissed.
   - **`kept_account` state:** Recorded idempotently both client-side and in `guest_jaap_imports` (`resolution_strategy = 'keep_account'`) so re-login/reload does not re-prompt.
3. **Unrelated-User Protection:** Both client (`buildPendingGuestTransfer`) and SQL (`transfer_guest_jaap_to_account` checking `auth.users.is_anonymous = true`) refuse transfers from non-anonymous user IDs.

---

## 6. Verification Matrix & Results

### Executed Local Commands (After Final Code Edits)
| Check | Command | Result | Scope & Notes |
| --- | --- | --- | --- |
| Unit & Contract Tests | `npm test` | **PASS (91/91)** | `0` failed, `0` cancelled, `0` skipped (`6` new tests in `tests/dual-mode-cloud-jaap.test.mjs` + `85` existing regression tests) |
| TypeScript Check | `npm run typecheck` | **PASS** | `tsc --noEmit` completed with exit code `0` |
| ESLint | `npm run lint` | **PASS (0 errors)** | `0` errors; `7` pre-existing `react-hooks/set-state-in-effect` warnings in `phase-four-seva`, `phase-nine-audio`, `phase-seven-library`, `phase-six-admin` |
| Production Build | `npm run build` | **PASS** | `next build` built `/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml` |
| Local Docker / Supabase CLI | `docker info`, `supabase --version` | **BLOCKED (Daemon Stopped)** | `supabase` CLI is `3.7.0`, but `docker info` failed to connect to `npipe:////./pipe/dockerDesktopLinuxEngine` |

### Feature & Security Test Classification Matrix
| # | Verification Area | Status | Evidence / Reason |
| --- | --- | --- | --- |
| 1 | Compact offline Jaap batch coalescing & seal | **PASS (Unit)** | `tests/dual-mode-cloud-jaap.test.mjs` verifies `enqueueCompactOfflineJaap` coalescing & `sealOfflineBatch` |
| 2 | Batch retry idempotency (`recent_sync_ids`) | **PASS (Unit Simulation)** | State-machine simulation + SQL contract inspection in `tests/dual-mode-cloud-jaap.test.mjs` |
| 3 | 108 Jaap Mala completion & Digital Jyoti math | **PASS (Unit)** | `tests/jaap.test.mjs` (`addOneJaap`) + `tests/dual-mode-cloud-jaap.test.mjs` (`computeMergedJaapPreview`) |
| 4 | Daily history IST date key & bounded upsert SQL | **PASS (Unit / Contract)** | `localDateKey`, `jaapDate` batch tracking, and `20261219180000` SQL `daily_jaap_stats` assertions |
| 5 | Conflict resolution (`merge`, `keep_account`, `kept_account`) | **PASS (Unit)** | `tests/dual-mode-cloud-jaap.test.mjs` verifies `resolveGuestTransferConflict` & `computeMergedJaapPreview` |
| 6 | Unrelated-user merge rejection | **PASS (Unit / SQL Contract)** | `buildPendingGuestTransfer` rejects `'registered'`; SQL enforces `auth.users.is_anonymous = true` |
| 7 | Multi-tab lock & monotonic `sync_version` guard | **PASS (Unit)** | `withTabLock` & `shouldAcceptCloudSnapshot` verified in `tests/dual-mode-cloud-jaap.test.mjs` |
| 8 | Existing auth UX, PKCE, OAuth disabled & soft-launch isolation | **PASS (Regression)** | `tests/auth-contract.test.mjs`, `tests/soft-launch.test.mjs` (`91/91` total) |
| 9 | Encrypted backup & legacy import regression | **PASS (Regression)** | `tests/backup-crypto.test.mjs`, `tests/guest-import.test.mjs` (`91/91` total) |
| 10 | `is_anonymous` JWT guard & restrictive RLS migration contract | **PASS (Contract)** | `tests/dual-mode-cloud-jaap.test.mjs`, `tests/phase-six.test.mjs`, `tests/sql-contract.test.mjs` |
| 11 | Live `signInAnonymously()` & same-browser restore | **NOT TESTED / BLOCKED** | Requires Docker local Supabase (`docker` daemon stopped) or remote Anonymous Sign-ins (intentionally disabled) |
| 12 | Live Email signup/login & cross-device restore on `20261219180000` | **NOT TESTED / BLOCKED** | Migration `20261219180000` unapplied locally & remotely; Custom SMTP unconfigured remotely (Phase 17A.14/15) |
| 13 | Live Postgres `record_jaap_batch` & `transfer_guest_jaap_to_account` execution | **NOT TESTED / BLOCKED** | Requires running PostgreSQL instance (`docker` stopped locally; remote writes prohibited) |
| 14 | Live PostgREST cross-user & anonymous-JWT RLS enforcement | **NOT TESTED / BLOCKED** | Requires running Supabase stack (`docker` stopped locally; remote writes prohibited) |
| 15 | Live concurrent multi-tab browser E2E under offline/online flip | **NOT TESTED / BLOCKED** | Requires active Supabase backend with `20261219180000` + Anonymous Sign-ins enabled |
| 16 | Owner baseline preservation (`216 / 2 / 2 / 0`) | **PRESERVED (Unmodified)** | Zero remote database connections or mutations executed in Phase 17A.16 |

---

## 7. Compact Storage Estimates & Supabase Free-Tier Limitations

### Estimated Storage Impact (Estimate — Not Measured on Live DB)
- **Compact model per active user:**
  - `public.profiles`: `1` row (~`200 B` payload).
  - `public.jaap_stats`: `1` row (~`250–350 B` base + bounded `recent_sync_ids` up to `128` UUIDs = ~`2.1 KB` max).
  - `public.daily_jaap_stats`: `1` row per active day (~`120 B` payload).
  - `public.mala_completions`: `1` row per `108` Jaap (~`120 B` payload).
  - `public.jaap_events`: **`0` new rows** under `record_jaap_batch`.
- **Scaling comparison (Estimated):**
  - `10,000` users active `30` days/year (~`300,000` `daily_jaap_stats` rows + `10,000` stats/profile rows) stays well within the `500 MB` Supabase Free Postgres database limit (roughly `~60–90 MB` of application table/index footprint above Postgres/Supabase baseline, depending on B-tree index bloat).
  - By contrast, the legacy `1` row per Jaap pattern in `jaap_events` (`10,000` users x `1,000` Jaap = `10,000,000` rows) would rapidly breach `500 MB`.

### Known Platform & Operational Limitations
1. **Anonymous User Accumulation & Rate Limits:** Supabase Anonymous Sign-ins are subject to Supabase IP rate limits (documented at `30` anonymous sign-ins/hour per IP on default settings) and are **not** automatically garbage-collected when visitors clear browser storage. Lazy creation on first Jaap tap avoids crawler bloat, and a periodic admin/SQL pruning policy for stale anonymous users with `0` Jaap should be considered later.
2. **Guest Browser/Session Loss:** Clearing site data, using private/incognito browsing, or switching devices clears the anonymous refresh token, making anonymous cloud progress unrecoverable unless the visitor signs up/logs in to transfer it first.
3. **Custom SMTP Still Required for Public Email Auth:** As established in Phases 17A.14 and 17A.15, Supabase's built-in mailer cannot reliably deliver confirmation or password-recovery emails to arbitrary public devotees until a verified custom SMTP provider or Send Email Auth Hook is configured.

---

## 8. Remaining Remote Prerequisites (Pending Explicit Owner Approval)

Before enabling Full Cloud Dual-Mode Jaap on the Mumbai Supabase project (`tbxnnhmkwtohcxlwhzza`) or deploying to Vercel Production:

1. **Local Live Postgres/GoTrue Verification (Recommended First):** Start Docker Desktop locally and run an isolated `supabase start` test stack to apply migrations `0001`–`20261219180000`, enable anonymous auth locally, and execute live Tests #11–#15 without touching Mumbai production.
2. **Remote Migration Approval:** Explicitly approve and apply pending migrations (`20261218201500_consolidate_guest_import_rpc.sql` if unapplied, followed by `20261219180000_dual_mode_cloud_jaap.sql`) on `tbxnnhmkwtohcxlwhzza`.
3. **Supabase Dashboard — Anonymous Sign-ins:** Enable **Allow anonymous sign-ins** under Authentication -> Providers/Settings on `tbxnnhmkwtohcxlwhzza` (and review CAPTCHA / rate-limit protection if abuse protection is desired).
4. **Supabase Dashboard — Custom SMTP & Redirect URLs:** Configure a production-capable transactional email sender (per Phase 17A.15 options) and verify `Site URL` + `Redirect URLs` include `https://maharaj-ji-ram-jyoti.vercel.app/**`.
5. **Vercel Environment & Branch Deployment:** Confirm `NEXT_PUBLIC_SOFT_LAUNCH` is disabled/absent for Full Cloud builds and `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` is set before committing/deploying.

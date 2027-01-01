# PHASE 17A.16B — Independent Security Audit & Local Supabase E2E Verification Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration`  
**Audit Date:** 2026-12-19  
**Audit Scope:** Strictly local read-only SQL/code security audit, idempotency & concurrency proof analysis, local Docker/Supabase E2E check, automated test/lint/typecheck/build verification, and local browser viewport inspection.  
**Remote Safety:** Zero remote Mumbai Supabase (`tbxnnhmkwtohcxlwhzza`) connections, zero remote migrations, zero Anonymous Sign-ins enabled remotely, zero Git/Vercel operations, zero owner-account access, and **zero modifications** to implementation files.

---

## 1. Executive Summary & Overall Verdicts

| Audit Area | Verdict | Key Summary |
| --- | --- | --- |
| **Static SQL Security & RLS Boundaries** | **PASS WITH FINDINGS** | Core `is_anonymous` gating (`42501`), pinned `search_path = public, pg_temp`, `authenticated`-only EXECUTE grants, and zero browser `service_role` exposure verified. Two medium gaps identified (`SQL-01`, `TRANSFER-01`). |
| **Idempotency & Concurrency Proof** | **FAIL (Defect Proven)** | Bounded `128`-UUID `recent_sync_ids` ring buffer cannot guarantee long-term idempotency (`IDEMP-01`); unserialized `ensureGuestCloudSession()` across two tabs can orphan anonymous sessions (`CONC-01`); offline queue during guest transfer has drop edge case (`TRANSFER-01`). |
| **Local Supabase E2E (`supabase start`)** | **BLOCKED** | `supabase` CLI `3.7.0` is installed, but Docker Desktop daemon (`npipe:////./pipe/dockerDesktopLinuxEngine`) is not running (`docker info` exited `1`). No E2E claimed as passed. |
| **Automated Functional Checks** | **PASS** | `npm test` (`91/91`), `npm run typecheck`, `npm run lint` (`0` errors, `7` pre-existing warnings), and `npm run build` all exited `0`. |
| **Local Browser UI Inspection** | **PASS WITH MINOR FINDING** | `0` console/page errors and `0` horizontal overflow at `1280×800`, `375×812`, and `320×680`. Account modal initial focus (`#auth-email`), password visibility toggle, and `Escape` focus restoration work. Minor header brand/language overlap at `320px` (`UI-01`). |

---

## 2. Independent SQL Security Audit

Reviewed files:
- `supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql`
- `supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql`
- Prior foundation/hardening migrations `0001`–`0007` and `0009`/`20261214181054`
- Client/API code (`app/`, `components/`, `lib/`)

### 2.1 Security Controls Verified (PASS)

1. **No Privileged Secrets in Browser Code (`PASS`):**
   - Recursive search across `app/`, `components/`, and `lib/` for `service_role`, `SERVICE_ROLE`, `SUPABASE_SECRET`, and `sb_secret` returned `0` matches.
   - `lib/supabase-browser.ts` (`lines 183–188`) uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. **Row-Level Isolation for Anonymous and Registered Jaap Data (`PASS`):**
   - `jaap_stats`, `daily_jaap_stats`, and `mala_completions` retain RLS (`0001:63–66`) with `SELECT`-only policies scoped to `to authenticated using (auth.uid() = user_id)` (`0001:73, 75, 76`) and zero direct client `INSERT`/`UPDATE`/`DELETE` policies.
   - All writes flow through `SECURITY DEFINER` RPCs deriving `v_user := auth.uid()` internally.
3. **Registered-Only Gating (`is_anonymous`) on Community, Sankalp, Moderation & Transfer (`PASS`):**
   - In `20261219180000`, `start_my_sankalp`, `end_my_sankalp`, `submit_ram_wall_entry`, `get_my_ram_wall_submissions`, `get_pending_ram_wall_entries`, `moderate_ram_wall_entry`, and `transfer_guest_jaap_to_account` explicitly check `(auth.jwt() ->> 'is_anonymous')::boolean` and raise SQLSTATE `42501` for anonymous callers.
   - Admin moderation RPCs (`get_pending_ram_wall_entries`, `moderate_ram_wall_entry` at `lines 559–561`, `584–587`) additionally enforce `auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'`.
   - Restrictive RLS policies `sankalp_plans_registered_only`, `ram_wall_registered_only`, and `guest_imports_registered_only` (`lines 603–625`) block anonymous `SELECT` access on those tables.
4. **Source Ownership & Unrelated-User Merge Protection (`PASS` in `transfer_guest_jaap_to_account`):**
   - `20261219180000` lines `261–276`: rejects `p_source_user_id = auth.uid()`, queries `auth.users u where u.id = p_source_user_id`, and rejects (`42501`) whenever `u.is_anonymous is distinct from true`. A user cannot merge another registered user's stats or steal another non-anonymous user's data.
5. **SECURITY DEFINER `search_path` and `EXECUTE` Grants (`PASS`):**
   - Every `SECURITY DEFINER` function in `20261219180000` (`handle_new_ram_jyoti_user`, `record_jaap_batch`, `record_one_jaap`, `reset_current_mala`, `transfer_guest_jaap_to_account`, `start_my_sankalp`, `end_my_sankalp`, `submit_ram_wall_entry`, `get_my_ram_wall_submissions`, `get_pending_ram_wall_entries`, `moderate_ram_wall_entry`) sets `search_path = public, pg_temp`.
   - `handle_new_ram_jyoti_user()` is revoked from `public, anon, authenticated` (`line 43`). All user/admin RPCs revoke from `public, anon` and grant strictly to `authenticated`.
   - `import_guest_jaap_snapshot` in `20261218201500` (`lines 13–14, 99–100`) also pins `search_path = public, pg_temp` and grants only to `authenticated`.

### 2.2 SQL Security & Integrity Findings

#### Finding `SQL-01` (MEDIUM): `import_guest_jaap_snapshot` Allows Anonymous Self-Inflation + `get_global_jaap_totals` Includes Anonymous Sessions
- **Exact References:**
  - `supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql` lines `7–100`
  - `supabase/migrations/0002_global_community_and_guest_import.sql` lines `141–158`
  - `components/ram-jyoti-app.tsx` lines `96`, `524–534`
- **Issue:**
  1. `import_guest_jaap_snapshot(uuid, jsonb)` has `grant execute ... to authenticated` and checks `if v_user is null` (`line 29`), without checking `is_anonymous`. `ensureGuestCloudSession()` (`ram-jyoti-app.tsx:531`) deliberately uses it to migrate prior device-local counts into a newly created anonymous user (`signInAnonymously()`), which also skips incrementing `sync_version`/`last_synced_at` and uses single-row `mala_completions` insert (`20261218201500:89–90`) instead of `generate_series` + `on conflict do nothing`.
  2. Any anonymous JWT holder can invoke `import_guest_jaap_snapshot` directly via PostgREST with a synthetic snapshot up to `totalJaap = 1,000,000,000` (`20261218201500:39`).
  3. Because `get_global_jaap_totals()` (`0002:148–154`) sums all rows in `public.jaap_stats` regardless of `is_anonymous_owner`, anonymous guest counts (and any direct anonymous snapshot abuse) affect public global counters — contradicting the UI statement at `ram-jyoti-app.tsx:96` (`"A shared count of Jaap voluntarily recorded by signed-in devotees. Guest Jaap remains private on each device."`).
- **Additional Observation (INFO):** `public.profiles` (`0001:70–72`) and unused legacy table `public.sankalp_progress` (`0001:77`) do not have restrictive `is_anonymous = false` policies. Anonymous sessions can update their own `profiles` row (`auth.uid() = user_id`), though not other users' rows. `delete_my_personal_seva_data()` (`0004:102–118`) was not updated in `20261219180000`, so anonymous sessions can invoke it to clear their own `jaap_stats`.

#### Finding `SQL-02` (MEDIUM): Concurrent Unique Violation & Snapshot Consistency Gap in `transfer_guest_jaap_to_account`
- **Exact References:** `supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql` lines `18–20`, `286–302`, `332`, `355–382`; `20261218201500` line `42`.
- **Issue:**
  1. `guest_imports_source_guest_unique` enforces global uniqueness on `(source_guest_user_id)` (`lines 18–20`), while `INSERT ... INTO public.guest_jaap_imports` (`lines 359, 380`) specifies `ON CONFLICT (user_id, migration_id) DO NOTHING`. Because the pre-insert `EXISTS` check (`line 286`) runs *before* any lock covering `p_source_user_id` across two *different* target users (`v_user = A` and `v_user = B`), two concurrent registered accounts attempting to import the same `p_source_user_id` with different `p_migration_id`s can race past `line 286`, causing the second transaction to fail with an unhandled SQLSTATE `23505` instead of returning `{ duplicate: true }` cleanly.
  2. Snapshot invariant check `if v_mala <> v_jyoti or v_mala > floor(v_total / 108.0)` (`20261219180000:332`, `20261218201500:42`) permits `v_mala * 108 + v_current > v_total` (e.g., `totalJaap: 108, totalMala: 1, totalJyoti: 1, currentMalaCount: 50`). (Because `reset_current_mala()` allows `v_mala * 108 + v_current <= v_total`, `>` is always invalid and should be rejected.)

---

## 3. Idempotency and Concurrency Audit (Exact Code & SQL Proof)

### Finding `IDEMP-01` (HIGH — Concrete Idempotency Defect): Bounded `recent_sync_ids` (`128` UUIDs) Can Duplicate Jaap Totals

- **Exact References:** `supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql` lines `9`, `88`, `91`, `120`; `components/ram-jyoti-app.tsx` lines `287–317`, `742–784`.
- **Proof of Failure:**
  1. `record_jaap_batch` checks `if p_batch_id = any(coalesce(v_stats.recent_sync_ids, '{}'))` (`line 91`) and stores only the latest `128` UUIDs via `recent_sync_ids = (array[p_batch_id] || coalesce(recent_sync_ids, '{}'))[1:128]` (`line 120`).
  2. Suppose Device 1 submits batch `B1` (`delta = 25`), PostgreSQL commits `B1` (`B1` enters `recent_sync_ids[1]`), and the network drops **before Device 1 receives the HTTP 200 acknowledgement** (or the browser closes before `removeQueuedJaap` saves to `localStorage` at `ram-jyoti-app.tsx:310`).
  3. While Device 1 remains offline (or queued), Device 2 (signed into the same account) performs `128` online Jaap actions (`B2..B129`). Because each call slices `recent_sync_ids[1:128]`, batch `B129` **evicts `B1` from `recent_sync_ids`**.
  4. When Device 1 reconnects and `syncOfflineJaapQueue()` retries the sealed batch `B1`, `B1 = any(recent_sync_ids)` evaluates to **`FALSE`**.
  5. PostgreSQL executes `lines 111–128` again, **permanently adding `B1`'s `delta = 25` a second time** to `total_jaap`, `total_mala`, `total_jyoti`, and `daily_jaap_stats`.
- **Recommendation:** Replace the bounded array check with a durable unique batch ledger table `public.jaap_sync_batches(user_id uuid not null, batch_id uuid not null, created_at timestamptz not null default now(), primary key (user_id, batch_id))` checked via `INSERT ... ON CONFLICT (user_id, batch_id) DO NOTHING RETURNING batch_id`. To stay compact on Supabase Free tier (`500 MB`), optionally coalesce/debounce rapid online taps on the client OR pair the ledger with a monotonically pruned server watermark / max-age rejection so evicted batches cannot silently replay as new.

### Scenario-by-Scenario Analysis

| Scenario | Current Behavior & Proof | Verdict |
| --- | --- | --- |
| **1. Same batch submitted twice** | Serialized by `SELECT ... FOR UPDATE` (`20261219180000:88`). Duplicate within last `128` batches returns `{ duplicate: true }` cleanly (`line 91`). Duplicate after `>= 128` intervening batches **duplicates totals** (`IDEMP-01`). | **FAIL (Long-term)** |
| **2. Two tabs submit simultaneously** | **Same offline queue:** `withTabLock` (`navigator.locks`, `lib/jaap-sync.js:34–43`) serializes `syncOfflineJaapQueue` (`ram-jyoti-app.tsx:289`), preventing two tabs from flushing the same queue concurrently (except browsers/contexts lacking `navigator.locks`, which fall back to SQL `FOR UPDATE`). **Concurrent `chant()` calls:** `chant()` does not acquire `withTabLock` (`ram-jyoti-app.tsx:726`), generating distinct `batchId`s serialized by Postgres `FOR UPDATE`. However, **`CONC-01` (below)** breaks concurrent initial guest taps across two unauthenticated tabs! | **FAIL (`CONC-01`)** |
| **3. Browser restarts during sync** | `syncOfflineJaapQueue` persists `sealed: true` (`sealOfflineBatch`, `ram-jyoti-app.tsx:302–303`) to `localStorage` *before* calling `recordCloudJaapBatch`. If the tab crashes after DB commit and before `removeQueuedJaap` (`line 310`), restart re-submits the exact `requestId` (`batchId`), handled idempotently *if still within `128` recent IDs*. | **PASS WITHIN 128 WINDOW** |
| **4. Network disconnects after DB commit, before client ACK** | In `syncOfflineJaapQueue`: batch remains `sealed: true` and retries safely (subject to `128` limit). In `chant()` (`lines 761–783`): `catch` queues `batchId` (`delta: 1`) into `OFFLINE_JAAP_QUEUE_KEY` and applies optimistic `+1` UI update (`addOneJaap(state)`). On reconnect, retry hits `duplicate: true` (if within `128` IDs) and `loadCloudJaapStats` (`line 321`) reconciles the optimistic double-count back to true DB state. **However, in `ensureGuestCloudSession()` (`line 531`), `migrationId = crypto.randomUUID()` is NOT persisted prior to `importGuestSnapshot` + `removeItem(STORAGE_KEY)`, so lost ACK before `removeItem` duplicates local-to-guest import on next tap.** | **PARTIAL / DEFECT (`IDEMP-01`, `ensureGuestCloudSession`)** |
| **5. Offline batch retried after a long delay** | Fails permanently if delayed **`> 365` days** (`v_target_date < v_today - 365` throws `'Invalid Jaap sync date window'` at `20261219180000:80`). Worse, `syncOfflineJaapQueue` (`ram-jyoti-app.tsx:314–316`) **`break`s** on any error without discarding/isolating non-retryable validation errors, creating **head-of-line blocking** that prevents all newer queued batches behind it from ever syncing (`CONC-03`). Also fails idempotency if `>= 128` batches occurred in between (`IDEMP-01`). | **FAIL** |
| **6. Two devices update the same account concurrently** | PostgreSQL row lock (`FOR UPDATE` at `20261219180000:88`) guarantees server-side atomicity across devices (`total_jaap`, `total_mala`, `daily_jaap_stats`, `mala_completions` with `ON CONFLICT DO NOTHING`). Client-side caveat: `chant()` (`ram-jyoti-app.tsx:743–754`) updates `dailyCounts` from pre-tap React `state` (`addOneJaap(state)`) rather than server `daily_jaap_stats`, so Device A's `"Today's Jaap"` display lags Device B's same-day increments until `loadCloudJaapStats` refreshes (`CONC-02`). | **PASS (Server) / LAG (Client Today UI)** |

### Additional Concurrency & Transfer Defects Found

#### Finding `CONC-01` (HIGH): Two Tabs in Initial Guest Mode Can Race `signInAnonymously()` and Orphan Guest Progress
- **Exact References:** `components/ram-jyoti-app.tsx` lines `172–183`, `521–539`, `729–733`.
- **Proof:** `subscribeToAuthEvents` (`lines 172–183`) ignores `SIGNED_IN`, `SIGNED_OUT`, and `TOKEN_REFRESHED` events (handling only `PASSWORD_RECOVERY`). If Tab 1 and Tab 2 are both open with `session === null`, tapping Chant in Tab 1 triggers `ensureGuestCloudSession()` (`line 731`) -> `signInAsGuestAnonymously()` -> creates anonymous user `U1` in browser auth storage. Tab 2 still holds `session === null`, so tapping Chant in Tab 2 calls `signInAsGuestAnonymously()` again, creating a *second* anonymous user `U2`, overwriting `U1`'s refresh token in `localStorage`, and permanently orphaning `U1`'s cloud Jaap data.

#### Finding `TRANSFER-01` (MEDIUM): Unsynced Guest Offline Queue Batches Dropped When Switching to Registered Account
- **Exact References:** `components/ram-jyoti-app.tsx` lines `298`, `451–465`, `558–563`; `supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql` lines `304–319`.
- **Proof:** Suppose Guest `G` has `50` Jaap synced in cloud `jaap_stats` and records `10` offline taps queued in `OFFLINE_JAAP_QUEUE_KEY` under `userId = G` (`stateRef.current.totalJaap = 60`). If the user then signs into Registered Account `R` while offline (or if `syncOfflineJaapQueue(G)` at `line 453` fails), `captureGuestTransferBeforeAuthSwitch()` saves `snapshot = 60, sourceUserId = G` to `PENDING_GUEST_TRANSFER_KEY`. When online later and the user clicks Merge, `transfer_guest_jaap_to_account` (`20261219180000:305–319`) finds `v_source_stats.total_jaap = 50` (`v_total <> 0`) and **skips** `p_snapshot`, dropping the `10` unsynced taps—while `syncOfflineJaapQueue(R)` (`ram-jyoti-app.tsx:298`) filters strictly by `item.userId === R` and never flushes `G`'s offline queue entries.

#### Finding `CONC-03` (LOW): Sync Head-of-Line Blocking, Missing Modal Escape/Focus Trap, and Stale `Today's Jaap`
- **Exact References:** `components/ram-jyoti-app.tsx` lines `314–317`, `530–532`, `743–754`, `1019–1077`.
- **Proof:**
  - `syncOfflineJaapQueue` breaks on non-network errors (e.g., `Invalid Jaap sync date window` > 365 days), stalling subsequent batches forever.
  - `.transfer-modal` (`lines 1019–1077`) lacks Escape-key dismissal and focus trapping (whereas `account-control.tsx` implements both).

---

## 4. Local Supabase E2E Verification (`BLOCKED`)

Checked environment before any E2E attempt:
- `supabase --version` -> **`3.7.0`** (`SB_EXIT=0`)
- `docker info` -> **Exit `1`**: `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`

Because the Docker Desktop Linux engine daemon is not running locally and connecting to or mutating the remote Mumbai project is strictly prohibited:

| E2E Test Case | Status | Prerequisite |
| --- | --- | --- |
| Isolated `supabase start` & sequential migration execution (`0001`–`20261219180000`) | **BLOCKED** | Start Docker Desktop (Linux containers) locally |
| Disposable Anonymous Guest `signInAnonymously()` & same-browser cloud restore | **NOT TESTED (BLOCKED)** | Local Supabase stack + anonymous auth enabled locally |
| Registered signup/login, `record_jaap_batch`, daily history, 108 Mala/Jyoti | **NOT TESTED (BLOCKED)** | Local Supabase stack |
| Live offline-to-online queue retry, crash recovery & duplicate protection | **NOT TESTED (BLOCKED)** | Local Supabase stack |
| Guest-to-account transfer (`merge` & `keep_account`) + duplicate replay check | **NOT TESTED (BLOCKED)** | Local Supabase stack |
| Live PostgREST RLS isolation (Guest A vs Guest B vs Registered C; anon blocked from Sankalp/Wall/Admin) | **NOT TESTED (BLOCKED)** | Local Supabase stack |

---

## 5. Automated Functional Verification (`PASS`)

Executed sequentially in `F:\maharaj-ji-ram-jyoti` against the current unmodified working tree:

| Check | Command | Exit Code | Exact Result |
| --- | --- | --- | --- |
| Unit & Contract Tests | `npm test` | `0` | **PASS — 91/91 passed** (`0` failed, `0` cancelled, `0` skipped across `tests/*.test.mjs`) |
| TypeScript Typecheck | `npm run typecheck` | `0` | **PASS — `tsc --noEmit` succeeded with zero errors** |
| ESLint | `npm run lint` | `0` | **PASS — `0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings** (`phase-four-seva.tsx`, `phase-nine-audio.tsx`, `phase-seven-library.tsx`, `phase-six-admin.tsx`) |
| Production Build | `npm run build` | `0` | **PASS — `next build` (`16.5.1` Turbopack) built `/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml`** |

---

## 6. Local Browser UI Inspection (`http://localhost:3177`)

Inspected a temporary local `next start -p 3177` instance (terminated cleanly after inspection) strictly read-only (no Chant clicks, no auth form submissions):

| Check | Result | Observed Evidence |
| --- | --- | --- |
| Console & Page Errors | **PASS (`0` errors)** | Zero console errors or uncaught page exceptions across Desktop `1280×800`, Mobile `375×812`, and Mobile `320×680` |
| Desktop Viewport (`1280×800`) | **PASS** | `html`/`body` width `1265px`, `0` horizontal scroll/overflow; guest topline/privacy notes & `"खाता"` account trigger visible |
| Mobile Viewport (`375×812`) | **PASS** | `html`/`body` width `360px`, `0` horizontal overflow; hero portrait, Jaap card, and bottom bar fit cleanly |
| Narrow Mobile Viewport (`320×680`) — **Finding `UI-01` (LOW)** | **PASS WITH MINOR FINDING** | `0` horizontal page overflow (`305px` content width), mobile bottom bar & portrait fit cleanly; however, the header brand text `"MAHARAJ JI"` slightly clips behind the left edge of the `"हिन्दी"` language selector pill (`MAHARAJ J...`) at `320px` (clears cleanly at `375px`) |
| Account Modal UX | **PASS** | Initial focus lands on `#auth-email`; eye button toggles `#auth-password` `type="password"` <-> `text` (`aria-label` updates); `Escape` closes modal and restores focus to trigger |

---

## 7. Prioritized Defect List & Proposed Minimal Fixes (Not Yet Applied)

No implementation files were modified during this audit. Recommended fixes before Mumbai rollout:

1. **`IDEMP-01` (HIGH) — Durable Batch Idempotency Ledger:**
   - Add a forward-only migration creating `public.jaap_sync_batches(user_id uuid not null, batch_id uuid not null, created_at timestamptz not null default now(), primary key (user_id, batch_id))` with `RLS` enabled (server-managed via `record_jaap_batch` `INSERT ... ON CONFLICT (user_id, batch_id) DO NOTHING RETURNING batch_id`). Coalesce online taps cleanly if desired to minimize ledger growth, and never evict unseen pending batch IDs blindly.
2. **`CONC-01` (HIGH) — Serialize & Sync Anonymous Guest Initialization Across Tabs:**
   - Wrap `ensureGuestCloudSession()` in `withTabLock('mrj-anon-bootstrap-lock', ...)`, check `await getValidSession()` inside the lock before calling `signInAsGuestAnonymously()`, persist `migrationId` before `importGuestSnapshot()`, and handle `SIGNED_IN` / `SIGNED_OUT` events in `subscribeToAuthEvents` (`ram-jyoti-app.tsx:172–183`).
3. **`SQL-01` & `TRANSFER-01` (MEDIUM) — Harden Anonymous Imports, Global Stats Alignment & Offline Guest Transfer:**
   - Exclude `is_anonymous_owner = true` from `get_global_jaap_totals()` (or align copy if guest counts are intended to be included) and harden `import_guest_jaap_snapshot` / transfer invariant checks (`(v_mala * 108 + v_current) <= v_total`).
   - Handle `guest_imports_source_guest_unique` conflict cleanly inside `transfer_guest_jaap_to_account` (`ON CONFLICT DO NOTHING` / `EXCEPTION WHEN unique_violation`) and flush or fold un-synced guest offline queue deltas during guest-to-registered handoff so offline taps prior to login are never silently dropped.
4. **`CONC-03` & `UI-01` (LOW) — Queue Error Recovery, Transfer Modal Focus Trap, and `320px` Header Polish:**
   - Quarantine permanently invalid queue items (e.g., `Invalid Jaap sync date window` > 365 days) instead of blocking newer batches in `syncOfflineJaapQueue`.
   - Add `Escape` + focus trap to `.transfer-modal` and tighten `320px` navbar `.brand` spacing.

---

## 8. Remaining Prerequisites Before Mumbai Rollout

1. Fix **`IDEMP-01`**, **`CONC-01`**, and **`SQL-01` / `TRANSFER-01`** in local migrations/code via an authorized remediation phase.
2. Start Docker Desktop locally and run the full **Phase 17A.16B Local Supabase E2E suite** (`supabase start`, `0001`–final migration, live `signInAnonymously()`, live RLS isolation, live concurrent multi-tab & offline tests).
3. Obtain explicit approval to apply verified pending migrations to Mumbai (`tbxnnhmkwtohcxlwhzza`), enable **Allow anonymous sign-ins**, and configure verified **Custom SMTP + Redirect URLs** (`https://maharaj-ji-ram-jyoti.vercel.app/**`).

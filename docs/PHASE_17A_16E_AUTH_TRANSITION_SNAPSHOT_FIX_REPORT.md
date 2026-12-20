# PHASE 17A.16E — Auth Transition Snapshot Isolation Fix Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration`  
**Date:** 2026-12-20  
**Scope:** Local remediation of confirmed defect `BUG-16D-01`, user-scoped snapshot version isolation, regression test coverage, isolated local Supabase two-tab browser re-verification (`http://localhost:3181`), and controlled proxy offline E2E verification (`http://127.0.0.1:54399 -> http://127.0.0.1:54321`). Zero remote Supabase, Git, Vercel, Auth Dashboard, or owner-account changes performed.

---

## 1. Root Cause of `BUG-16D-01`

1. **Global Unscoped `syncVersionRef` + Lazy `useEffect` `sessionRef` Race:**
   - `components/ram-jyoti-app.tsx` previously maintained a single unscoped `syncVersionRef = useRef(0)` and updated `sessionRef.current` asynchronously inside a `useEffect([session])`.
   - When switching from a Guest session with `sync_version = 8` (Test 4A) or `sync_version = 3` (Test 4B) into a Registered account whose cloud row held a lower `sync_version = 1` or `2`, `activateAccount` called `setSession(nextSession)` before `await loadCloudJaapStats(nextSession)`. React committed `sessionRef.current = nextSession` during that `await`.
   - When `loadCloudJaapStats` resolved, `applyCloudSnapshot` compared `nextVersion` (`1`) against the previous guest's `syncVersionRef.current` (`8` or `3`) with `currentUserId === nextUserId`, causing `shouldAcceptCloudSnapshot` to **reject** the registered account's fresh snapshot (`1 >= 8 -> false`). As a result, Tab A showed stale guest counts after `Decide later` and `Keep account data only`, and Tab B showed stale guest counts after `Combine both` until full page reload reset `syncVersionRef`.
2. **Stale Cross-Tab Transfer Modal/Button State & Delayed-Response Risk:**
   - Tab B did not clear its in-memory `pendingTransfer` / `pendingGuestImport` / `transferModalOpen` state when Tab A completed transfer (`PENDING_GUEST_TRANSFER_KEY` removal / `transfer_completed`), keeping the manual import button visible until reload.
   - Without an auth-epoch token per request, delayed responses from a superseded identity or prior login epoch could race into state after transition or sign-out.

---

## 2. Exact Implementation Changes

### [`lib/jaap-sync.js`](file:///f:/maharaj-ji-ram-jyoti/lib/jaap-sync.js)
- Added user-scoped, epoch-guarded snapshot tracking helpers:
  - `createSnapshotStateTracker()` -> `{ activeUserId: null, authEpoch: 0, versionsByUser: new Map() }`
  - `transitionSnapshotIdentity(tracker, nextUserId)` -> deletes outgoing user's cached version, clears incoming user's cached version when switching identities, updates `activeUserId`, and increments `authEpoch`.
  - `beginCloudSnapshotRequest(tracker, userId)` -> binds `{ userId, epoch }` prior to any asynchronous cloud read/write.
  - `commitCloudSnapshot(tracker, { userId, epoch, nextVersion })` -> rejects any snapshot whose `userId !== tracker.activeUserId`, `epoch !== tracker.authEpoch`, or `nextVersion < tracker.versionsByUser.get(userId) ?? 0`, advancing `versionsByUser` strictly per user.
- Preserved backward-compatible `shouldAcceptCloudSnapshot(...)` export (now optionally reading `versionsByUser` when provided).

### [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx)
- Replaced global `syncVersionRef` with `snapshotTrackerRef = useRef(createSnapshotStateTracker())`.
- Synchronized `sessionRef.current` and `transitionSnapshotIdentity(snapshotTrackerRef.current, ...)` immediately inside `activateAccount`, `ensureGuestCloudSession`, `deactivateAccount`, and `PASSWORD_RECOVERY`.
- When `activateAccount` detects a user switch (`activeUserId !== nextSession.user.id`), clears prior user's transient UI/transfer modal state synchronously (checking `CLOUD_OFFLINE_SNAPSHOT_KEY` for the incoming user if cached) before fetching cloud stats, and aborts `activateAccount` post-await if `activeUserId` or `authEpoch` changed while in flight.
- Bound `beginCloudSnapshotRequest` + `commitCloudSnapshot` in `applyCloudSnapshot`, `syncOfflineJaapQueue`, `refreshFromCloud`, `resolveTransferDecision`, `chant`, and `resetCurrentMala` so delayed responses from a superseded identity or sign-out epoch never overwrite active state.
- Emitted `broadcastSyncEvent({ type: 'transfer_completed', userId, syncVersion })` from `resolveTransferDecision`, and wired both `transfer_completed` broadcast handling and `storage` event (`event.key === PENDING_GUEST_TRANSFER_KEY && !event.newValue`) to clear `pendingTransfer` / `pendingGuestImport` / `transferModalOpen` in sibling tabs immediately without reload.

### [`tests/dual-mode-cloud-jaap.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/dual-mode-cloud-jaap.test.mjs)
- Added 2 regression test blocks verifying:
  - Guest `v8 ->` Registered `v1/v2` transition, Guest `v3 ->` Registered `v1`, delayed Guest response after Registered login rejected, delayed Registered response after sign-out rejected, same-user out-of-order `v1` after `v2` rejected while `v3` accepted, sign-out -> new anonymous guest `v1` accepted, and same-user re-login epoch isolation.
  - Code-level contract assertions for `snapshotTrackerRef`, `transitionSnapshotIdentity`, `commitCloudSnapshot`, `transfer_completed`, and `PENDING_GUEST_TRANSFER_KEY` cross-tab cleanup.

---

## 3. Before vs After Behavior

| Scenario | Before (Phase 17A.16D) | After (Phase 17A.16E) |
| --- | --- | --- |
| Guest (`8`, `v8`) -> `qa-merge` (`107`, `v1`) -> `Decide later` | Tab A displayed stale `8` until reload | Tab A & Tab B immediately displayed **`107`** before reload (`99%`, `guest-import-action` visible) |
| `Combine both` (`8 + 107 -> 115`, `v2`) on Tab A -> Tab B focus | Tab B displayed stale `8` + stale import button until reload | Tab A & Tab B (without reload) immediately displayed **`115`** (`1` Mala, `1` Jyoti, `7/108`) & hid `guest-import-action` |
| Guest (`3`, `v3`) -> `qa-keep` (`25`, `v1`) -> `Keep account data only` | Tab A displayed stale `3` until reload | Tab A immediately displayed **`25`** (`25/108`, `guest-import-action` hidden) before reload |
| Sign-out (`115` -> `0`) -> new Guest tap (`1`) | Passed on Tab A (`0` -> `1`) | Both Tab A & Tab B immediately showed `0`, then **`1`** before and after reload |

---

## 4. Verification Matrix & Results

### 4.1 Automated Codebase Checks
| Check | Command | Result | Details |
| --- | --- | --- | --- |
| Unit & Regression Tests | `npm test` | **PASS (97/97)** | `0` failed, `0` cancelled, `0` skipped (`tests/*.test.mjs`) |
| TypeScript Check | `npm run typecheck` | **PASS** | `tsc --noEmit` exit `0` |
| ESLint | `npm run lint` | **PASS (0 errors)** | `0` errors; `7` pre-existing `react-hooks/set-state-in-effect` warnings |
| Production Build | `npm run build` | **PASS** | `next build` (`16.5.1` Turbopack) exit `0` |

### 4.2 Isolated Two-Tab Browser E2E (`http://localhost:3181` -> Proxy `127.0.0.1:54399` -> Local Supabase `127.0.0.1:54321`)
All temporary test stack artifacts (`mrj-e2e-17a16e`, proxy daemon, local test Next server) were stopped and removed after verification.

| Test Case | Verdict | Observed Browser & DB Evidence |
| --- | --- | --- |
| **Test 1 & 2:** Two Guest Tabs Init & Sync (`8`, `v8`) | **PASS** | Simultaneous click triggered `1` `auth/v1/signup` (`200`), created **1** anonymous user (`39127364-f5b3-4472-bb87-4dbb5ece6dbf`), settled at `8` in Tab A, Tab B, and DB (`sync_version: 8`) |
| **Test 4A (`Decide later` BEFORE reload)** | **PASS** | Guest `8` signed into `qa-merge-17a16e` (`273d9c1d-f401-472c-b136-ccc74463de1b`, `107`, `v1`) -> `Decide later` -> **BOTH Tab A and Tab B showed `107` & `guest-import-action` immediately BEFORE reload** |
| **Test 4A (`Combine both` BEFORE & AFTER reload)** | **PASS** | Tab A & Tab B (focused without reload) **both showed `115`, `1` Mala, `1` Jyoti, `7/108` & `guest-import-action = 0` immediately BEFORE reload**; double-reloads stayed `115`; DB verified `total_jaap: 115`, `mala_completions: [{ 1, 108 }]`, `guest_jaap_imports.resolution_strategy: 'merge'` |
| **Test 4B (`Keep account data only` BEFORE & AFTER reload)** | **PASS** | Guest `3` (`a2fc337c-d579-4170-9fba-eea60f42c590`, `v3`) signed into `qa-keep-17a16e` (`06ff88c4-c318-4ad6-a94b-145958f9192d`, `25`, `v1`) -> `Keep account data only` -> **immediately showed `25` (`25/108`) BEFORE reload**; reload kept `25` with zero re-prompt; DB verified `total_jaap: 25`, `resolution_strategy: 'keep_account'` |
| **Sign-out -> New Guest (`1`, `v1`)** | **PASS** | Sign-out reset both tabs to `0` (`Guest mode`) immediately; chanting created new anonymous user (`v1` -> `33d1ee32-be0a-4344-b3ef-2dcd6a614065`) showing `1` across both tabs before & after reload; `0` console errors |
| **Controlled Proxy Offline E2E (Real Transport Failure + Recovery)** | **PASS** | Online Guest `33d1ee32...` (`total_jaap: 2`, DB verified `2`) -> proxy `127.0.0.1:54399` switched to `offline` (TCP socket destroy) -> 3 Chant taps hit real `net::ERR_EMPTY_RESPONSE`, queued in browser, UI displayed `5` + `.offline-jaap-status` (`"3 जाप सिंक के लिए बाकी"`) while DB remained `2` -> proxy restored `online` -> page reload synced 1 compact `record_jaap_batch` (`200`, `total_jaap: 5`, `sync_version: 3`), `.offline-jaap-status` cleared (`0`), second reload confirmed `5` (`SYNC_BATCHES` sum = `5` across `16` total DB rows) |
| **Delayed-response unit proofs** (old Guest after Login, old Registered after Sign-out, out-of-order `v1` after `v2`) | **PASS (Unit)** | Deterministically verified in `tests/dual-mode-cloud-jaap.test.mjs` (`97/97`) |
| **Logout HUD `net::ERR_ABORTED` note** | **INFO** | Sign-out `POST /auth/v1/logout?scope=global` succeeded (`204`), with 1 `net::ERR_ABORTED` trace in browser HUD during cross-tab sign-out (unchanged pre-existing Supabase JS SDK behavior; UI state transitioned cleanly) |

---

## 5. Evidence Artifacts

- Test 1, 2, 4A, Sign-out -> New Guest (`2f7de907-d2e7-4c96-ab4a-f8c5eeb94626`): `browser_evidence/2f7de907-d2e7-4c96-ab4a-f8c5eeb94626/final_step_24.png`
- Test 4B + Controlled Offline Proxy Queue + Recovery Sync (`ba7c9ccf-26cd-40bf-baa1-1ead369945e8`): `browser_evidence/ba7c9ccf-26cd-40bf-baa1-1ead369945e8/final_step_30.png`

---

## 6. Remaining Risks & Rollout Readiness

- **Known Bugs Remaining:** None (`BUG-16D-01` is fixed and verified before & after reload across both tabs; controlled offline failure + compact sync recovery passed against real PostgreSQL 17).
- **Note on Offline Test Method:** Because `webview_browser` lacks `context.setOffline` (`navigator.onLine` stays `true`), offline recovery was verified via a controlled local proxy TCP connection-reset (`net::ERR_EMPTY_RESPONSE`) triggering client queueing + post-recovery reload sync (`activateAccount -> syncOfflineJaapQueue`). Real browser network drop where OS fires the DOM `online` event without reload remains verified via unit tests and Phase 11.4 manual checks.
- **Remote Rollout Prerequisites:** Pending owner approval to apply `20261218201500` + `20261219180000` on Mumbai (`tbxnnhmkwtohcxlwhzza`), enable **Allow anonymous sign-ins**, configure Custom SMTP + Redirect URLs, and deploy from Vercel.

# PHASE 17A.16D — Live Two-Tab Browser E2E Verification Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration`  
**Date:** 2026-12-19  
**Local App URL:** `http://localhost:3180` (verified `REMOTE_MATCHES=0` against Mumbai/Seoul; `/api/health` confirmed `schemaReady: true` against `http://127.0.0.1:54321`)  
**Isolated Backend:** Temporary local Supabase (`mrj-e2e-17a16d`, Postgres 17 + GoTrue + PostgREST, `enable_anonymous_sign_ins: true`, migrations `0001`–`20261219180000`, stopped & cleaned up after testing)  
**Zero Remote Mutation:** Never touched Mumbai (`tbxnnhmkwtohcxlwhzza`), Seoul (`yqxvprfutxmzjmixlqpm`), Git, Vercel, or owner account.

---

## 1. Test Summary & Verdicts

| Test | Scenario | Verdict | Key Finding / Evidence |
| --- | --- | --- | --- |
| **Test 1** | Two Guest Tabs Simultaneous Init | **PASS** | Single `POST /auth/v1/signup` (HTTP 200); `auth.users` created **exactly 1** anonymous user (`588adf67-c7a4-4a7a-9085-c66d853ece4a`), both tabs synced to `Total Jaap = 2` (`jaap_sync_batches = 2`), zero orphaned guest identities |
| **Test 2** | Cross-Tab Jaap Synchronization | **PASS** | Tab A (`-> 3`) auto-updated Tab B (`3`) without reload; Tab B (`-> 4`) auto-updated Tab A (`4`); concurrent + alternating taps settled identically at `8` across both tabs and post-reload DB (`sync_version: 8`, `daily_jaap_stats: 8`) |
| **Test 3** | Browser Offline Queue & Recovery | **BLOCKED** | `webview_browser` lacks both `context.setOffline` (`typeof === 'function'` -> `false`) and `page.route` (`typeof === 'function'` -> `false`), so live browser network disconnection/abort could not be emulated in the browser worker |
| **Test 4A** | Guest -> Registered (`Decide later` -> reload -> `Combine both`) | **PARTIAL / FAIL (`BUG-16D-01`)** | **DB math & consent PASS (100%):** No silent import on `Decide later` or reload; `Combine both` produced exact DB `115` (`1` Mala, `1` Jyoti, `7/108`, `mala_completions = 1`, `guest_jaap_imports = merge`); reload kept `115`. **UI State Defect (`BUG-16D-01`):** Immediately after `Decide later` (before reload), Tab A displayed stale Guest `8` instead of `107`, and immediately after `Combine both` (before reload), Tab B displayed stale `8` until reload |
| **Test 4B** | Guest B -> Registered (`Keep account data only`) | **PARTIAL / FAIL (`BUG-16D-01`)** | **DB math & consent PASS (100%):** Registered `qa-keep` stayed `25` (`resolution_strategy = 'keep_account'`, `imported_total_jaap = 0`), zero re-prompt on reload. **UI State Defect (`BUG-16D-01`):** Immediately after clicking `Keep account data only` (before reload), Tab A displayed stale Guest `3` until reload updated to `25` |
| **Test 5** | Isolation, Sign-out & Tab Reopen Persistence | **PASS WITH SUB-GAPS** | Sign-out reset UI to `0` (`Guest mode`) without leaking registered data (`115` or `25`); closing Tab A & opening fresh Tab B restored Guest C (`2` Jaap) automatically; DB confirmed 3 distinct anonymous guest UUIDs + 2 registered UUIDs fully isolated. **Untested/Incomplete sub-cases:** Browser process restart after OS exit (`NOT TESTED`), live UI offline pending batches folded into transfer (`BLOCKED` by Test 3), and unexpected external session replacement in UI (`NOT TESTED` in browser; `logout` HUD logged `net::ERR_ABORTED` alongside `204` status) |
| **Test 6** | `npm test`, `typecheck`, `lint`, `build` | **PASS** | `npm test` **95/95**, `tsc --noEmit` **PASS**, `eslint .` **0 errors** (`7` pre-existing warnings), `next build` **PASS** |

---

## 2. Synthetic Identities Used (No Secrets or Tokens Exposed)

| Label | UUID | Type | Initial DB State | Final DB State |
| --- | --- | --- | --- | --- |
| `Guest A` | `588adf67-c7a4-4a7a-9085-c66d853ece4a` | Anonymous (`is_anonymous = true`) | Created live in Test 1 (`0`) | `total_jaap: 8`, `sync_version: 8`, `daily_jaap: 8` (`2026-12-19`) |
| `Guest B` | `d78dcccc-6458-406f-941c-e25465743e8d` | Anonymous (`is_anonymous = true`) | Created live in Test 4B (`0`) | `total_jaap: 3`, `sync_version: 3`, `daily_jaap: 3` (`2026-12-19`) |
| `Guest C` | `4f2e919d-79e5-47fe-93f7-6906d068c43f` | Anonymous (`is_anonymous = true`) | Created live in Test 5 (`0`) | `total_jaap: 2`, `sync_version: 2`, `daily_jaap: 2` (`2026-12-19`) |
| `qa-merge` (`qa-merge-17a16d@example.com`) | `b7c55eaa-1729-4e52-9555-33be092d9ac2` | Registered (`is_anonymous = false`) | Seeded `107` Jaap (`sync_version: 1`, `107/108`) | `total_jaap: 115`, `total_mala: 1`, `total_jyoti: 1`, `current_mala_count: 7`, `sync_version: 2`, `mala_completions: [{ completion_number: 1, jaap_count: 108 }]` |
| `qa-keep` (`qa-keep-17a16d@example.com`) | `1c458df0-9536-4f5d-9917-c339a8097202` | Registered (`is_anonymous = false`) | Seeded `25` Jaap (`sync_version: 1`, `25/108`) | `total_jaap: 25`, `total_mala: 0`, `total_jyoti: 0`, `current_mala_count: 25`, `sync_version: 1` |

**Database Ledger & Import Rows Verified:**
- `jaap_sync_batches`: `15` total rows summing strictly per user (`b7c55eaa...`: `107`, `1c458df0...`: `25`, `588adf67...`: `8`, `d78dcccc...`: `3`, `4f2e919d...`: `2`).
- `guest_jaap_imports`:
  1. `{ user_id: "b7c55eaa-...", migration_id: "e6aebd78-...", imported_total_jaap: 8, source_guest_user_id: "588adf67-...", resolution_strategy: "merge" }`
  2. `{ user_id: "1c458df0-...", migration_id: "7ed7059a-...", imported_total_jaap: 0, source_guest_user_id: "d78dcccc-...", resolution_strategy: "keep_account" }`

---

## 3. Confirmed Defect Discovered During Live Two-Tab Testing

### `BUG-16D-01` (MEDIUM — Pre-Reload UI Counter Lag on Guest -> Registered Switch & `Keep account`)
- **Observed Behavior:**
  1. In **Test 4A**, when `Guest A` (`total_jaap = 8`, `sync_version = 8`) signed into `qa-merge` (`total_jaap = 107`, `sync_version = 1`) and clicked `Decide later`, Tab A stayed showing **`8`** until reload updated it to **`107`**.
  2. After `Combine both` (`qa-merge` -> `115`, `sync_version = 2`), **Tab B** updated its header to `qa-merge-17a16d` and topline to `खाते में सुरक्षित`, **but kept displaying `8` and the manual import button until reloaded**, even after focus refresh.
  3. In **Test 4B**, when `Guest B` (`total_jaap = 3`, `sync_version = 3`) signed into `qa-keep` (`total_jaap = 25`, `sync_version = 1`) and clicked `Keep account data only`, Tab A immediately showed toast `"आपके खाते का मौजूदा डेटा सुरक्षित रखा गया है।"`, **but kept displaying `3` until reloaded**, after which it displayed `25`.
- **Root Cause Diagnosis (Not Patched During Testing per Phase 17A.16D Rule):**
  - `components/ram-jyoti-app.tsx` tracks monotonic `syncVersionRef.current` in a ref, while `sessionRef.current` is synced lazily in `useEffect` (`[session]`) **or** updated before `syncVersionRef.current` is reset to `0` on account switch (`activateAccount` / `subscribeToAuthEvents`).
  - When transitioning from Guest (`syncVersionRef = 8` or `3`) to an older-versioned Registered account (`cloud.sync_version = 1` or `2`), `sessionRef.current` already matches `activeSession.user.id`, so `shouldAcceptCloudSnapshot({ currentVersion: 8, nextVersion: 1, currentUserId: regId, nextUserId: regId })` evaluates `1 >= 8 -> false` and **drops the registered account's initial cloud snapshot and post-`keep_account` refresh**! Reloading resets `syncVersionRef.current` to `0`, fixing the display.
- **Database Integrity Impact:** Zero database corruption or wrong write occurred (all writes in Postgres were exact); the impact is strictly a stale React UI display until page reload when `guest.sync_version > registered.sync_version`.

---

## 4. Visual Evidence & Console Logs

- **Console errors across Tests 1, 2, 4A, 4B, 5:** **`0`**
- **HTTP `>= 400` responses:** **`0`** (Note: browser HUD `[Failed Network Requests]` logged `POST http://127.0.0.1:54321/auth/v1/logout?scope=global -> ERROR (net::ERR_ABORTED)` alongside HTTP `204` during sign-out in both Test 4A and Test 5; UI state reset cleanly in both cases).
- **Host-Verified Artifacts:**
  - Test 1–2 final two-tab screenshot: `browser_evidence/2d5b8c8a-c1a0-4f60-a545-9df1b14ac109/final_step_12.png`
  - Test 4A screenshots (`qa-merge` `115` and post-sign-out `0`): `browser_evidence/2d5b8c8a-c1a0-4f60-a545-9df1b14ac109/final_step_28.png`
  - Test 4B–5 final screenshot (`Guest C` `2` restored in fresh Tab B): `browser_evidence/8f39ff90-8683-4c86-9497-0d078a673e03/final_step_20.png`

---

## 5. Final Verification Command Results (`Test 6`)

Executed cleanly after tearing down `mrj-e2e-17a16d` and rebuilding standard `.next`:

| Command | Result | Scope |
| --- | --- | --- |
| `npm test` | **PASS (95/95)** | `0` failed, `0` cancelled, `0` skipped |
| `npm run typecheck` | **PASS** | `tsc --noEmit` exit `0` |
| `npm run lint` | **PASS (0 errors)** | `0` errors, `7` pre-existing warnings |
| `npm run build` | **PASS** | `next build` (`16.5.1` Turbopack) exit `0` |

---

## 6. Next Steps Before Any Remote Rollout

1. **Fix `BUG-16D-01`:** Reset `syncVersionRef.current = 0` inside `activateAccount` and `applyCloudSnapshot` whenever `activeSession.user.id !== lastAppliedUserIdRef.current` (tracked independently of React render timing), plus refresh Tab B transfer/session state cleanly on cross-tab `SIGNED_IN` / `jaap_updated` events.
2. **Execute Offline Browser Test (Test 3) in a Network-Emulation-Capable Environment:** Run Test 3 using a browser runner that exposes DevTools `Network.emulateNetworkConditions` (`offline: true`) so live browser offline-queue capture + online flush + reload recovery is verified end-to-end.
3. **Inspect `auth/v1/logout?scope=global` `net::ERR_ABORTED` HUD note** on sign-out and confirm clean single logout request ordering.

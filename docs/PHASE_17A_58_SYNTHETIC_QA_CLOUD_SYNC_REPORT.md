# Phase 17A.58 — Synthetic QA Account & Complete Cloud Sync Verification Report

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Master Preview URL:** `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` (`dpl_5eT1cW4hBJVz5xZW8KQyV6a8xFFw`, `f4d76208e6f55105dd877d329f485954250f0992`)  
**Supabase Mumbai Project:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`)  
**Authorized QA User ID (Masked):** `d7ec8d57-••••-••••-••••-•••••••5d77` (`provider = "google"`, `is_anonymous = false`)  
**Primary Owner ID Prefix (Untouched):** `ee39763e-••••-••••-••••-•••••••ad96`  
**Allowed Status Labels Used:** `PASS` | `FAIL` | `BLOCKED` | `NOT TESTED` | `ACCEPTED RISK`

---

## Executive Scorecard

| Test | Status | Verification Summary |
|---|---|---|
| **Cloud Jaap Sync** | `PASS` | `3` live Preview UI taps (`"I chanted one naam"`) -> `POST /rest/v1/rpc/record_jaap_batch` (`200 OK` × 3); `total_jaap: 0 -> 3`, `sync_version = 3`, India `jaap_date = 2026-12-27`, `daily_jaap_stats = 3`; persisted across `reload()` (`GET /rest/v1/jaap_stats` `200 OK`). |
| **Idempotency** | `PASS` | Replaying exact UI batch `9660b71d-4e23-468b-9801-c8f99e6dea8d` returned `duplicate = true` at `total_jaap = 109`; submitting distinct synthetic batch `e1111111-1111-4111-8111-111111111101` (`delta = 3`) incremented `109 -> 112` (`sync_version = 110`); immediate replay returned `duplicate = true` with zero extra increment (`110` batch ledger rows, `sum(delta) = 112`). |
| **108 Jaap / Mala** | `PASS` | Real UI clicks from `3 -> 107` kept `Mala Completed = 0` (`Current Bead: 108 / 108`); `108th` tap triggered `"108 · MALA COMPLETED"` (`total_mala: 0 -> 1`, `mala_completions` row `b44787bc-5aee-41fd-9bdf-57faa4541ac1`); `109th` tap & `reload()` preserved `total_mala = 1` with zero duplicate Mala. |
| **Digital Diya** | `PASS` | `total_jyoti` incremented `0 -> 1` exclusively on completion `108` (`"1 Digital Jyoti"` / `"1 illuminated"`), remained `1` on the `109th` boundary tap, and remained `1` after `reload()`. |
| **Guest Transfer** | `PASS` (RPC) / `BLOCKED` (Isolated Browser Context) | Executed `public.transfer_guest_jaap_to_account` as `d7ec8d57-...-5d77` with synthetic isolated snapshot (`migration_id = e2222222-2222-4222-8222-222222222201`, `+5` Jaap `merge`): `conflict_detected = true`, `112 -> 117`, `guest_jaap_imports` row `5691f810-e08b-4e18-95d5-f276ff14e151`, replay returned `duplicate = true` at `117`. Existing browser `"217 saved guest Jaap"` stayed untouched; fresh incognito Google login UI is `BLOCKED` by `accounts.google.com` host guard. |
| **Offline Queue / Retry** | `BLOCKED` (Browser Offline Emulation) / `PASS` (Queue Unit Tests + Cloud Delta) | `typeof page.context().setOffline === 'undefined'` in the built-in browser sandbox (`["pages", "newPage", "waitForEvent"]`), blocking live offline UI toggling. Compact offline coalescing, sealing, quarantine, and idempotent `delta = 3` cloud replay are verified via `tests/dual-mode-cloud-jaap.test.mjs` and Test B (`e1111111-...-1101`). |
| **RLS Isolation** | `PASS` | Live HTTP anon probes (`200 []` on `jaap_stats`/`daily_jaap_stats`/`jaap_sync_batches`, `HTTP 401` `42501` on `record_jaap_batch` / `transfer_guest_jaap_to_account` / `get_pending_ram_wall_entries`); live authenticated SQL checks under `d7ec8d57`: `qa_own_jaap_stats = 1`, `owner_*_visible_to_qa = 0`, `owner_rows_updated_by_qa = 0`, `admin_rpc_denied_42501 = true`; `0` service-role keys in `app/`, `components/`, `lib/`. |
| **Session Persistence** | `PASS` | Final `reload()` in Preview browser (`b1935ffc-5c8e-4859-934f-14c8b430b470`) returned `200 OK` on `/rest/v1/jaap_stats` & `/rest/v1/daily_jaap_stats`, kept QA session active (`"Saved securely to your account"`), reconciled DB total `117` (`Today's Jaap: 117`, `Mala Completed: 1`, `Digital Diya: 1`, `Current Bead: 10 / 108`), and preserved `"Import 217 saved guest Jaap"` unclicked. |

---

## 1. Mandatory Preflight & Identity Isolation (`PASS`)

- **Supabase User Summary (`tbxnnhmkwtohcxlwhzza`):** `total_users = 2`, `non_owner_users = 1`.
- **QA Account Baseline (`d7ec8d57-••••-5d77`):** `total_jaap = 0`, `total_mala = 0`, `current_mala_count = 0`, `total_jyoti = 0`, `sync_version = 0`, `daily_rows = 0`, `mala_rows = 0`, `batch_rows = 0`, `import_rows = 0`.
- **Owner Account Baseline Checksum (`ee39763e-••••-ad96`):**
  - Pre-QA (`15:42 IST`): `stats_hash = c38f2865ff4ca9114d8685eaa3efb496`, `daily_hash = 51a17c52ca5142d710fd0634629db48b`, `mala_hash = fe46f7a76e803563d30fb4e16f4941dc`, `batches_count = 84`, `last_sign_in_at = 2026-12-27T09:51:12.838813+00:00`.
  - Post-QA (`15:50 IST`): `stats_hash = c38f2865ff4ca9114d8685eaa3efb496`, `daily_hash = 51a17c52ca5142d710fd0634629db48b`, `mala_hash = fe46f7a76e803563d30fb4e16f4941dc`, `batches_count = 84` (**100% UNCHANGED**).

---

## 2. Detailed Test Execution & Evidence

### Test A — Cloud Jaap Sync (`PASS`)
- Clicked `"I chanted one naam"` `3` times in the Preview browser -> `3` `POST /rest/v1/rpc/record_jaap_batch` calls (`HTTP 200`).
- **Observed UI:** `Total Jaap: 3`, `Today's Jaap: 3`, `Mala Completed: 0`, `Digital Diya: 0`, `Current Bead: 4 / 108` (`3 / 108`, `3%`), `"Import 217 saved guest Jaap"` untouched (`step_20_shot_1.png`).
- **Observed DB:** `jaap_stats.total_jaap = 3`, `sync_version = 3`, `last_synced_at = 2026-12-27T10:13:35.272223Z`, `daily_jaap_stats['2026-12-27'] = 3`, `3` `jaap_sync_batches` rows:
  - `9660b71d-4e23-468b-9801-c8f99e6dea8d` (`delta: 1`)
  - `ec7f45e3-853a-4b97-8c28-9fd9130128a5` (`delta: 1`)
  - `8840f012-cd2f-4ad1-a1ed-1ec076ad667b` (`delta: 1`)
- **Reload Check:** `GET /rest/v1/jaap_stats` (`200 OK`); UI persisted `3` cleanly (`step_22_shot_1.png`).

### Test B — Idempotency (`PASS`)
- Executed `public.record_jaap_batch` on `tbxnnhmkwtohcxlwhzza` under `role = authenticated` (`sub = d7ec8d57-ecdf-47e6-8df3-ff5b31785d77`):
  1. Replay of existing Test A batch `9660b71d-4e23-468b-9801-c8f99e6dea8d` (`delta: 1`): returned `duplicate = true`, `total_jaap` stayed `109`.
  2. New distinct synthetic batch `e1111111-1111-4111-8111-111111111101` (`delta: 3`): returned `duplicate = false`, `total_jaap = 112`, `sync_version = 110`.
  3. Immediate replay of `e1111111-1111-4111-8111-111111111101`: returned `duplicate = true`, `total_jaap` stayed `112`.
- Ledger verified: `110` rows in `public.jaap_sync_batches`, `sum(delta) = 112`.

### Test C — 108 Jaap / Mala / Digital Diya (`PASS`)
- Tapped `104` times (`3 -> 107`): UI confirmed `107 / 108` (`99%`), `Mala Completed: 0`, `Digital Diya: 0`, `Current Bead: 108 / 108`.
- `108th` tap: `"108 · MALA COMPLETED / A Jyoti has been illuminated / 1 Digital Jyoti"` modal appeared (`step_42_shot_1.png`), counters updated to `Total Jaap: 108`, `Mala Completed: 1`, `Digital Diya: 1`, `Current Bead: 1 / 108`.
- Dismissed modal + tapped `109th` (`+1`): `record_jaap_batch` (`200 OK`); counters updated to `Total Jaap: 109`, `Current Bead: 2 / 108` (`1%`), `Mala Completed: 1`, `Digital Diya: 1` (zero duplicate Mala/Diya). Reload verified (`step_46_shot_1.png`).
- **DB Verified:** `mala_completions` row `b44787bc-5aee-41fd-9bdf-57faa4541ac1` (`completion_number: 1`, `jaap_count: 108`, `completed_at: 2026-12-27T10:16:10.036394Z`).

### Test D — Isolated Guest-to-Account Transfer (`PASS` RPC / `BLOCKED` Interactive Second-Browser Login)
- Preserved browser `"217 saved guest Jaap"` untouched per safety rules. Interactive fresh-profile Google OAuth consent is blocked by `accounts.google.com` host guard.
- Executed `public.transfer_guest_jaap_to_account` as `d7ec8d57`:
  - Inputs: `p_migration_id = 'e2222222-2222-4222-8222-222222222201'`, `p_snapshot = {"totalJaap":5,"totalMala":0,"currentMalaCount":5,"totalJyoti":0,"dailyCounts":{"2026-12-27":5}}`, `p_strategy = 'merge'`, `p_offline_batches = []`.
  - First call: `duplicate = false`, `conflict_detected = true`, `imported_total_jaap = 5`, `total_jaap: 112 -> 117`, `current_mala_count: 4 -> 9`, `sync_version = 111`.
  - Replay call (exact same `p_migration_id`): `duplicate = true`, `total_jaap` remained `117` (zero duplicate merge).
  - Recorded row in `public.guest_jaap_imports`: `id = 5691f810-e08b-4e18-95d5-f276ff14e151`.

### Test E — Offline Queue & Retry (`BLOCKED` Browser Offline Mode / `PASS` Unit & Delta Coverage)
- Built-in browser sandbox lacks `page.context().setOffline` (`typeof page.context().setOffline === 'undefined'`), blocking live offline UI queue/reconnect testing.
- Compact batch coalescing, frozen in-flight sealing, permanent error quarantine, and duplicate batch suppression remain covered by `tests/dual-mode-cloud-jaap.test.mjs`, and server-side compact delta processing (`delta = 3`) succeeded cleanly in Test B.

### Test F — RLS Isolation (`PASS`)
- **HTTP Anonymous Negative Probes (`tbxnnhmkwtohcxlwhzza.supabase.co`, publishable anon key only):**
  - `GET /rest/v1/jaap_stats?select=*` -> `HTTP 200`, body `[]`
  - `GET /rest/v1/daily_jaap_stats?select=*` -> `HTTP 200`, body `[]`
  - `GET /rest/v1/jaap_sync_batches?select=*` -> `HTTP 200`, body `[]`
  - `POST /rest/v1/rpc/record_jaap_batch` -> `HTTP 401` (`42501 permission denied for function record_jaap_batch`)
  - `POST /rest/v1/rpc/transfer_guest_jaap_to_account` -> `HTTP 401` (`42501 permission denied for function transfer_guest_jaap_to_account`)
  - `POST /rest/v1/rpc/get_pending_ram_wall_entries` -> `HTTP 401` (`42501 permission denied for function get_pending_ram_wall_entries`)
- **Postgres Authenticated Negative Probes (`role = authenticated`, `sub = d7ec8d57`, non-mutating):**
  - `rls_visible_jaap_stats_total = 1` (`qa_own_jaap_stats = 1`)
  - `owner_jaap_stats_visible_to_qa = 0`, `owner_daily_visible_to_qa = 0`, `owner_mala_visible_to_qa = 0`, `owner_batches_visible_to_qa = 0`, `owner_sankalp_visible_to_qa = 0`
  - `owner_rows_updated_by_qa = 0`
  - `admin_rpc_denied_42501 = true`
- **Client Bundle Key Scan:** `0` references to `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_SECRET_KEY` across `app/`, `components/`, `lib/`.

### Test G — Session & Reload Persistence (`PASS`)
- Final Preview browser `reload()` returned `200 OK` on `/rest/v1/jaap_stats` and `/rest/v1/daily_jaap_stats`, preserved QA session (`"Saved securely to your account"`), reconciled final totals (`Total Jaap: 117`, `Today's Jaap: 117`, `Mala Completed: 1`, `Digital Diya: 1`, `Current Bead: 10 / 108`), kept `"Import 217 saved guest Jaap"` untouched (`step_65_shot_1.png`), with `0` application errors.

---

## 3. QA Data Remaining in `tbxnnhmkwtohcxlwhzza` (Preserved Until Cleanup Approval)

All synthetic records below belong exclusively to **`d7ec8d57-••••-5d77`**:
- **`public.jaap_stats`:** `total_jaap = 117`, `total_mala = 1`, `current_mala_count = 9`, `total_jyoti = 1`, `sync_version = 111`, `last_synced_at = 2026-12-27T10:18:44.984442Z`
- **`public.daily_jaap_stats`:** `jaap_date = '2026-12-27'`, `jaap_count = 117`
- **`public.mala_completions`:** `id = b44787bc-5aee-41fd-9bdf-57faa4541ac1` (`completion_number = 1`, `jaap_count = 108`)
- **`public.guest_jaap_imports`:** `id = 5691f810-e08b-4e18-95d5-f276ff14e151` (`migration_id = e2222222-2222-4222-8222-222222222201`, `imported_total_jaap = 5`, `resolution_strategy = 'merge'`)
- **`public.jaap_sync_batches`:** `110` rows (`109` UI taps summing to `109` + `1` synthetic SQL replay batch `e1111111-1111-4111-8111-111111111101` with `delta = 3`, total batch sum `112`).

*(No records or QA accounts were deleted automatically. Separate authorization is required if you wish to purge `d7ec8d57`'s test rows or delete the QA user.)*

---

## 4. Regression Suite & Discovered Defects

### Regression Checks (`PASS`)
- `npm test`: `141/141` pass (`0` fail, `0` skipped, `3847.05ms`)
- `npm run typecheck`: Exit `0` (`0` errors)
- `npm run lint`: Exit `0` (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings)
- `npm run build`: Exit `0` (`6/6` routes built)

### Discovered Defects
- **`P2` (`LOW` — First-Frame 3D Canvas Flash on Reload, `step_65_shot_1.png`):** Immediately after `reload()`, `.mala-stage` shows a plain light frame briefly before the `8.35 MB` desktop GLB finishes painting. Adding a subtle loading placeholder indicator during GLB fetch/decode would improve UX.
- **`P2` (`LOW` — Footer Button Spacing When Guest Import Button Shows, `step_20_shot_1.png` / `step_65_shot_1.png`):** `"Reset current mala"` and `"Import ... saved guest Jaap"` sit flush horizontally on desktop; adding explicit horizontal/vertical flex gap would tidy spacing.
- **Zero `P0` / `P1` functional defects** found in Cloud Jaap Sync, Idempotency, 108-Mala/Diya accounting, Guest Transfer RPC, or RLS Isolation.

---

## 5. Phase 17A.58 Final Readiness Verdict

**Verdict: `PASS (CLOUD SYNC & RLS QA VERIFIED)` — Ready for Next Operational Step (`PROD-ENV-01` Alignment + QA Data Cleanup Decision)**

All critical database/cloud-sync mechanisms (cloud Jaap batch persistence, India-date aggregation, durable idempotency ledger, exact 108-bead Mala & Digital Diya incrementing without boundary duplicates, guest-transfer conflict merge + migration idempotency, session reload reconciliation, and strict cross-user/anon RLS isolation) passed cleanly against live Mumbai Supabase (`tbxnnhmkwtohcxlwhzza`) and Master Preview without touching owner data (`ee39763e`). Only live browser `setOffline` network simulation and a second incognito Google login UI check remained `BLOCKED` by agent browser-sandbox constraints (covered via unit tests and live RPC execution).

**Before Production Promotion:**
1. Decide whether to purge synthetic QA records for `d7ec8d57-••••-5d77` (`total_jaap = 117` currently contributes to `get_global_jaap_totals`).
2. Align Vercel `Production` environment variables (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_ENFORCE_CSP=true`, Mumbai Supabase keys) per Phase 17A.56/17A.57.
3. Optional quick manual DevTools `Offline` toggle check in desktop Chrome on Preview if desired, then proceed to separately authorized Production promotion.

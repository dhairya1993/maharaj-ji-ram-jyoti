# Phase 17A.54 — Google OAuth End-to-End & Cloud Sync Verification Report

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Preview URL (Stable Alias):** `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`  
**Latest Preview Commit:** `bc9a4daae18697fc36593614854d0dfcd89bcc10`  
**Supabase Mumbai Project:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`)  
**Privacy & Safety:** All email addresses, personal account handles, user UUIDs, access/refresh tokens, and cookies are redacted. Zero cloud write mutations, zero Supabase config edits, zero migrations, and zero Git/deployment changes were performed.  
**Allowed Status Labels Used:** `PASS` | `FAIL` | `BLOCKED` | `NOT TESTED` | `ACCEPTED RISK`

---

## Summary Scorecard

| Check | Status | Notes |
|---|---|---|
| Google login | `PASS` | User completed interactive Google OAuth in the shared browser pane; app rendered signed-in authenticated state (`[REDACTED]`). |
| PKCE OAuth callback & no redirect loop | `PASS` | Callback settled cleanly on stable Preview alias with zero redirect loops, zero password-recovery misrouting, and zero anonymous signup calls (`0` `/auth/v1/signup`). |
| Session hydration | `PASS` | Jaap card transitioned from guest banner to `"Saved securely to your account"`; header displayed signed-in account pill; non-intrusive guest import option remained unclicked. |
| Reload persistence | `PASS` | Full `reload()` returned HTTP `200 OK`; authenticated state persisted across reload (`0` revert to guest mode, `0` `401/403/422` responses). |
| Authenticated read access | `PASS` | Safe read-only user-scoped REST & RPC queries returned HTTP `200 OK` (`jaap_stats`, `daily_jaap_stats`, `sankalp_plans`, `get_my_ram_wall_submissions`, `get_global_jaap_totals`, `get_approved_ram_wall`). |
| Logout | `PASS` | Application Account modal Sign Out executed `POST .../auth/v1/logout` returning HTTP `204` and terminated the session cleanly. |
| Guest return & local persistence | `PASS` | Post-logout header reverted to `"Account"` and banner returned to `"Guest mode · Your progress is saved on this device"`, preserving local guest totals (`Total Jaap: 110`, `Today's Jaap: 109`, `Completed Mala: 1`, `Digital Jyoti: 1`, `Current Bead: 2 / 108`). |
| Cloud sync architecture & RLS audit | `PASS` | Verified code + live read-only Mumbai Postgres catalog (`12` migrations, `10/10` tables `rls = true`, `15` RLS policies). |
| Cloud write tests (`record_jaap_batch`, Mala completion write, Guest-to-Account transfer) | `BLOCKED` | `auth.users` has `total_users = 1`, `synthetic_qa_candidates = 0` (owner account only). Cloud writes remain blocked until separate synthetic QA account approval. |

---

## 1. Google Login, Session Hydration & Callback Verification (`PASS`)

- **Pre-Login Baseline Inspection:** Prior to interactive user sign-in, inspecting the existing browser session (without clearing storage) confirmed Guest mode (`"You are using guest mode."` / `"Continue with Google"` in `step_80_shot_1_phase17a54_session_check.png`). User was prompted to sign in via Google inside the Antigravity browser pane.
- **Post-Login Verification (Same Browser Context, `f443dd23-7356-437d-8703-9ba09c3ef1b0`):**
  - **Authenticated UI:** Header rendered the signed-in account pill (`[REDACTED]`), and the Jaap card banner displayed `"Saved securely to your account"` instead of `"Guest mode · Your progress is saved on this device"`.
  - **Active Supabase Session & Modal State:** DOM check on Account modal confirmed `dialogHasSignedIn: true` and `signOutBtnCount: 1` (modal closed immediately to keep PII out of screenshots; non-PII authenticated Jaap card captured in `step_90_shot_1_step1_authenticated_jaap_card.png`).
  - **Guest Import Safety:** Non-intrusive `"Import 110 saved guest Jaap"` control appeared cleanly without overwriting or mutating either cloud or local totals.
  - **Callback & Error Checks:** Zero callback race conditions, zero redirect loops, zero password-recovery misrouting, and zero `/auth/v1/signup` calls (`Anonymous Auth` remains disabled).

---

## 2. Page Reload Persistence (`PASS`)

- Reloaded `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` cleanly without touching cookies, `localStorage`, `sessionStorage`, or `IndexedDB`.
- Document returned HTTP `200 OK`; after client hydration completed:
  - Authenticated state remained active (`"Saved securely to your account"` visible, signed-in header pill retained).
  - `0` fallback to Guest mode and `0` redirect loops occurred.
  - `0` `/auth/v1/signup` requests and `0` HTTP `4xx`/`5xx` Supabase errors (`401`/`403`/`422` count = `0`) were logged.

---

## 3. Authenticated Read-Only Cloud Check (`PASS`)

Observed live HTTP `200 OK` responses on safe read-only authenticated endpoints against `tbxnnhmkwtohcxlwhzza.supabase.co`:

| Endpoint | Method | Status | Purpose |
|---|---|---|---|
| `/rest/v1/jaap_stats` | `GET` | `200 OK` | User-scoped cumulative totals (`total_jaap`, `total_mala`, `current_mala_count`, `total_jyoti`, `sync_version`) |
| `/rest/v1/daily_jaap_stats` | `GET` | `200 OK` | Daily India-local (`Asia/Kolkata`) aggregate Jaap counts |
| `/rest/v1/sankalp_plans` | `GET` | `200 OK` | Registered-only Sankalp plan lookup |
| `/rest/v1/rpc/get_my_ram_wall_submissions` | `POST` | `200 OK` | Registered-only user Ram Naam Wall submissions |
| `/rest/v1/rpc/get_global_jaap_totals` | `OPTIONS`, `POST` | `200 OK` | Public aggregate totals (no PII) |
| `/rest/v1/rpc/get_approved_ram_wall` | `POST` | `200 OK` | Approved public Ram Naam Wall entries |

Zero write RPCs (`record_jaap_batch`, `reset_current_mala`, `transfer_guest_jaap_to_account`, `import_guest_jaap_snapshot`, `start_my_sankalp`, `submit_ram_wall_entry`) were triggered.

---

## 4. Logout & Guest Mode Regression (`PASS`)

- **Logout Action:** Opened Account modal and clicked the application's standard Sign Out control.
  - Observed `POST https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/logout` returning HTTP `204` (network HUD also noted an aborted background `logout?scope=global` request `net::ERR_ABORTED`, while session termination completed cleanly).
- **Guest Mode Restoration & Local Persistence:**
  - Header button reverted to `"Account"`.
  - Jaap card status reverted to `"Guest mode · Your progress is saved on this device"`.
  - Existing local guest data remained completely intact (`Total Jaap: 110`, `Today's Jaap: 109`, `Completed Mala: 1`, `Digital Jyoti: 1`, `Current Bead: 2 / 108` — captured in `step_97_shot_1_step4_post_logout_guest.png` and `step_99_shot_1_step4_post_logout_guest_full.png`).
  - `0` anonymous signup requests occurred during or after logout.

---

## 5. Cloud Sync Architecture & Read-Only Mumbai Database Audit (`PASS`)

### 5.1 Application & Migration Architecture Verified
- **Totals & Daily Aggregates:** Stored in `public.jaap_stats` (`total_jaap`, `total_mala`, `current_mala_count`, `total_jyoti`, `sync_version`, `last_synced_at`) and `public.daily_jaap_stats` (per-day India-local date `jaap_date` count via `now() at time zone 'Asia/Kolkata'`), rather than individual per-chant timestamp logs (`record_jaap_batch` increments aggregate counters directly).
- **Mala Completions & Digital Jyoti/Diya Integrity:** `record_jaap_batch` calculates `v_completed_malas := (current_mala_count + p_delta) / 108`, updates both `total_mala` and `total_jyoti` atomically, and inserts `mala_completions` rows with `on conflict (user_id, completion_number) do nothing`.
- **Durable Idempotency:** Atomic row lock (`select ... for update` on `jaap_stats`) + `insert into public.jaap_sync_batches(user_id, batch_id, delta, jaap_date, processed_at) ... on conflict (user_id, batch_id) do nothing returning batch_id` prevents duplicate increments across retries even beyond `128` subsequent batches.
- **Offline Queue & Retry Safety ([lib/offline-jaap.js](file:///f:/maharaj-ji-ram-jyoti/lib/offline-jaap.js), [lib/jaap-sync.js](file:///f:/maharaj-ji-ram-jyoti/lib/jaap-sync.js)):** `enqueueCompactOfflineJaap` coalesces unsealed same-day increments up to `MAX_BATCH_DELTA = 10000`, `sealOfflineBatch` freezes in-flight batches before transmission, `isNonRetryableSyncError` quarantines permanent SQL `22*`/window errors (`REJECTED_OFFLINE_JAAP_KEY`), and `createSnapshotStateTracker` (`authEpoch` + `versionsByUser`) isolates identity transitions cleanly.
- **Guest-to-Account Transfer:** Explicitly consented transfer (`import_guest_jaap_snapshot` / `transfer_guest_jaap_to_account`) prevents silent auto-import on sign-in or session restoration.

### 5.2 Live Mumbai Supabase Metadata Verified (Read-Only `execute_sql`)
- **Applied Migrations (`12` total):** `20261212144942`, `20261212145015`, `20261212145037`, `20261212145059`, `20261212145113`, `20261212175306`, `20261212175329`, `20261214181054`, `20261214183456`, `20261222141740`, `20261222175219`, `20261223173753`.
- **Table RLS Enforcement (`10/10` enabled):** `daily_jaap_stats`, `guest_jaap_imports`, `jaap_events`, `jaap_stats`, `jaap_sync_batches`, `mala_completions`, `profiles`, `ram_wall_submissions`, `sankalp_plans`, `sankalp_progress` all report `rowsecurity = true`.
- **Active RLS Policies (`15` total):** Own-row `auth.uid()` InitPlan policies on all `10` tables plus `3` `RESTRICTIVE` `is_anonymous = false` policies on `guest_jaap_imports`, `ram_wall_submissions`, and `sankalp_plans`.

---

## 6. Synthetic Account Availability & Blocked Write Tests (`BLOCKED`)

- **Mumbai `auth.users` Summary (No PII Queried):** `total_users = 1`, `anonymous_users = 0`, `synthetic_qa_candidates = 0`.
- **Determination:** Zero pre-existing synthetic/disposable QA accounts exist; only the single owner account is registered.
- **Blocked Tests (Not Executed):**
  - Live Preview `record_jaap_batch` (`1 tap = 1 cloud Jaap`) verification -> `BLOCKED`
  - Live Preview `108 Jaap` cloud Mala completion + Digital Diya persistence -> `BLOCKED`
  - Live Preview offline batch replay & duplicate retry rejection -> `BLOCKED`
  - Live Preview consented Guest-to-Account transfer -> `BLOCKED`
  *(Separate explicit approval to create/authorize a disposable synthetic QA account is required before executing live cloud write QA.)*

---

## 7. Redacted Network & Screenshot Evidence

- **Console / Page Errors:** `0` uncaught page errors; only the recurring Vercel Preview toolbar notice (`vercel.live` report-only CSP `frame-src 'none'`).
- **Pre-Login Guest Check:** `C:\Users\Dhairya\.gemini\antigravity\brain\f443dd23-7356-437d-8703-9ba09c3ef1b0\browser_sandbox\screenshots\step_80_shot_1_phase17a54_session_check.png`
- **Authenticated Cloud Card (Modal Closed):** `C:\Users\Dhairya\.gemini\antigravity\brain\f443dd23-7356-437d-8703-9ba09c3ef1b0\browser_sandbox\screenshots\step_90_shot_1_step1_authenticated_jaap_card.png`
- **Post-Logout Guest Mode Banner:** `C:\Users\Dhairya\.gemini\antigravity\brain\f443dd23-7356-437d-8703-9ba09c3ef1b0\browser_sandbox\screenshots\step_97_shot_1_step4_post_logout_guest.png`
- **Post-Logout Guest Summary Preserved (`109` / `110` / `1` / `1`):** `C:\Users\Dhairya\.gemini\antigravity\brain\f443dd23-7356-437d-8703-9ba09c3ef1b0\browser_sandbox\screenshots\step_99_shot_1_step4_post_logout_guest_full.png`

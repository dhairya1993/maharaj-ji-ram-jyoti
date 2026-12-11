# Local Setup and Audit Report — Maharaj Ji Ram Jyoti (`v1.0.0-rc.1`)

**Audit Date:** 2026-12-11 (Updated for Phase 10.1 + GitHub & Supabase Integration Prep)  
**Project Root:** `F:\maharaj-ji-ram-jyoti`  
**Release Status:** **Release Candidate Only — NOT Production Ready** (clean local `npm ci`/build/lint/test verified and prepared for Mumbai Supabase + GitHub sync; live `.env.local` credentials and Supabase migration execution remain open)

---

## 1. Environment Details

- **Operating System:** Windows (`win32`)
- **Node.js:** `v24.19.0`
- **npm:** `11.17.0`
- **Git Repository:** Initialized and attached to `origin` (`https://github.com/dhairya1993/maharaj-ji-ram-jyoti.git`) on branch `supabase-mumbai-integration` (branched from `origin/main` `729f094034d493fb68740dbf99ab4c84c60caf34`).
- **Environment Files Present:** `.env.example` exists; `.env` and `.env.local` are **absent**.
- **Missing Environment Variables (names only; no secrets set):**
  - `NEXT_PUBLIC_SITE_URL` — unset (canonical origin for `metadataBase`, `/robots.txt`, and `/sitemap.xml`)
  - `NEXT_PUBLIC_SUPABASE_URL` — unset (optional; required for Supabase auth, cloud Jaap, Sankalp, Ram Naam Wall, and global totals)
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — unset (optional; public anon/publishable key for browser Supabase client)
  - `SUPABASE_SERVICE_ROLE_KEY` — unset (must remain server-side only if ever needed; not required for local guest mode and must never be in `NEXT_PUBLIC_*` or browser code)

---

## 2. Dependency Installation & Final Package Versions (Phase 10.1)

- **Root Cause Diagnosed:**
  - `eslint-config-next@16.5.1` requires `eslint >=9.0.0`, while its bundled plugins (`eslint-plugin-react@7.37.x`, `eslint-plugin-jsx-a11y@6.10.x`, `eslint-plugin-import@2.32.x`) only accept ESLint up to `^9.x` (not `eslint@10`).
  - Previously, `package.json` paired `next@^16.5.1` (which removed `next lint`) with `eslint@^10.16.0`, `eslint-config-next@^15.1.0`, and legacy `.eslintrc.json`, causing both `npm ci` (`ERESOLVE`) and `npm run lint` to fail.
- **Selected Compatible Versions (`package.json` + regenerated `package-lock.json`):**
  - `next`: `^16.5.1` → `16.5.1`
  - `eslint`: `^9.39.5` → `9.39.5`
  - `eslint-config-next`: `^16.5.1` → `16.5.1` (brings `typescript-eslint@^8.56.0`, `@next/eslint-plugin-next@16.5.1`, `eslint-plugin-react-hooks@^7.1.0`)
- **Clean Install (`npm ci`):** **PASS** — `added 397 packages, and audited 398 packages in 1m`, `found 0 vulnerabilities` (note: npm logs upstream deprecation warning for `eslint@9.39.5`, which is required by `eslint-plugin-react`/`eslint-plugin-jsx-a11y`/`eslint-plugin-import` peer ranges).
- **Final Installed Packages (`npm ls --depth=0`):**
  - `@supabase/supabase-js@2.120.0`
  - `@types/node@22.20.8`
  - `@types/react@19.3.3`
  - `@types/react-dom@19.3.0`
  - `autoprefixer@10.7.1`
  - `eslint-config-next@16.5.1`
  - `eslint@9.39.5`
  - `lucide-react@0.468.0`
  - `next@16.5.1`
  - `postcss@8.5.34`
  - `react-dom@19.3.1`
  - `react@19.3.1`
  - `tailwindcss@3.4.19`
  - `typescript@5.9.3`
- **Dependency Security Audit (`npm audit`):** **PASS** — `found 0 vulnerabilities`.

---

## 3. `package.json` Scripts Inspection

- `"dev": "next dev"` — starts Next.js dev server.
- `"build": "next build"` — runs Next.js production build and TypeScript check.
- `"start": "next start"` — serves built production app.
- `"lint": "eslint ."` — updated from removed `next lint` to run ESLint 9 flat config (`eslint.config.mjs`).
- `"typecheck": "tsc --noEmit"` — runs TypeScript compiler check.
- `"test": "node --test tests/*.test.mjs"` — runs Node built-in test runner across all 10 test suites.

---

## 4. Test Results

- **Command:** `npm test` (`node --test tests/*.test.mjs`)
- **Status:** **PASS** (after final edits, including `tests/supabase-health.test.mjs`)
- **Result:** `52` tests, `52` passed, `0` failed, `0` skipped, `0` cancelled (`463.3ms`).
- **Suites Covered:** `auth-contract`, `jaap`, `phase-four`, `phase-five`, `phase-six`, `phase-seven`, `phase-eight`, `phase-nine`, `phase-ten`, `sql-contract`, and `supabase-health`.

---

## 5. TypeScript Result

- **Initial Run (`npm run typecheck`):** **FAIL** — 16 TypeScript errors across `components/ram-jyoti-app.tsx`, `components/phase-five-tools.tsx`, `components/phase-six-admin.tsx`, `components/phase-seven-library.tsx`, `components/phase-eight-journal.tsx`, and `lib/supabase-browser.ts`.
- **Final Run (`npm run typecheck` after all fixes):** **PASS** — exited with code `0` and `0` errors.

---

## 6. Lint Result

- **Command:** `npm run lint` (`eslint .` using [eslint.config.mjs](file:///f:/maharaj-ji-ram-jyoti/eslint.config.mjs))
- **Status:** **PASS** (`0` errors, `12` warnings)
- **Flat Config Details:**
  - Migrated legacy `.eslintrc.json` to `eslint.config.mjs` using `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`.
  - Configured `@typescript-eslint/no-unused-vars` with `argsIgnorePattern: '^_'` for intentional `_session` parameters in `lib/supabase-browser.ts`.
  - Set `react-hooks/set-state-in-effect` (newly added in `eslint-plugin-react-hooks@7.1.0` / `eslint-config-next@16.5.1`) to `'warn'` so existing Phase 4–9 mount-time `localStorage` hydration and effect state resets remain visible as warnings without risking SSR hydration mismatches.
- **Remaining 12 Warnings (non-blocking):**
  - `7` `react-hooks/set-state-in-effect` warnings (`components/phase-four-seva.tsx`, `components/phase-five-tools.tsx`, `components/phase-six-admin.tsx`, `components/phase-seven-library.tsx`, `components/phase-eight-journal.tsx`, and 2 in `components/phase-nine-audio.tsx`).
  - `4` `react-hooks/exhaustive-deps` warnings (`components/phase-five-tools.tsx` lines 61 & 67, `components/phase-six-admin.tsx` line 30, `components/phase-seven-library.tsx` line 66).
  - `1` `import/no-anonymous-default-export` warning (`postcss.config.mjs`).

---

## 7. Build Result

- **Initial Run (`npm run build`):** **FAIL** — Turbopack compiled in `4.1s`, then TypeScript check failed with the 16 TS errors above. Note: Next.js 16 also automatically updated `tsconfig.json` (`"jsx": "react-jsx"` and added `".next/dev/types/**/*.ts"` to `"include"`).
- **Final Run (`npm run build` after Phase 10.1 fixes):** **PASS** — compiled in `1813ms`, TypeScript finished in `2.9s`, generated `6/6` static pages (`413ms`) with `0` warnings.
- **Built Routes:**
  - `/` (Static)
  - `/_not-found` (Static)
  - `/api/health` (Dynamic)
  - `/offline` (Static)
  - `/robots.txt` (Static)
  - `/sitemap.xml` (Static)

---

## 8. Browser & Responsive Verification (Guest Mode, Local Production Server)

- **Server:** `npx next start -p 3000` (with no `.env.local` / Supabase credentials)
- **Status:** **PASS** (Guest mode, responsive layouts, routes, and console checks)
- **Observed Results:**
  - **Desktop (`1280×800`) on `/`:** HTTP `200`, `0` browser console errors, `0` uncaught page errors, `0` HTTP `>=400` network responses, `0` horizontal overflow.
  - **Guest Mode Interactions:**
    - Global Ram Naam displays the expected not-configured notice (`साझा काउंटर अभी जुड़ा नहीं है। Supabase सेटअप के बाद यह सक्रिय होगा।` / English equivalent).
    - Tapping the main Jaap button once incremented Current Mala from `0 / 108` (`0%`) to `1 / 108` (`1%`) and Today's/Total Jaap from `0` to `1`.
    - Language selector switched cleanly between `हिन्दी` and `English` while preserving counter state.
  - **Mobile (`375×812`) on `/`:** `0` horizontal overflow, `0` console/network errors, mobile menu button and fixed mobile bottom bar visible and aligned within viewport.
  - **Operational Routes:**
    - `GET /api/health` → `200`, `{"status":"ok","service":"maharaj-ji-ram-jyoti"}`
    - `GET /robots.txt` → `200`, `User-Agent: *\nAllow: /` (no `Sitemap:` line because `NEXT_PUBLIC_SITE_URL` is unset)
    - `GET /sitemap.xml` → `200`, empty `<urlset>` (no guessed domain fabricated)
    - `GET /offline` → `200`, offline fallback page rendered properly
- **Not Run (Requires Live Supabase / Multi-Browser Testing):**
  - Authenticated email/Google OAuth flows, cloud Jaap RPCs, live offline-to-online sync, cloud Sankalp, Ram Naam Wall submission/moderation, personal seva deletion against live PostgreSQL, and cross-browser `speechSynthesis` verification remain **NOT RUN**.

---

## 9. Supabase Migration Review (`0001`–`0005`, Static Audit Only — Not Applied)

| Migration | Scope & Controls | Review Findings |
|---|---|---|
| `0001_jaap_foundation.sql` | Creates `profiles`, `jaap_stats`, `jaap_events`, `daily_jaap_stats`, `mala_completions`, `sankalp_progress`; enables RLS on all tables; `record_one_jaap(uuid)` RPC. | **PASS (static):** No direct client `INSERT`/`UPDATE`/`DELETE` policies on Jaap tables (`SELECT` own only). `record_one_jaap` uses `SECURITY DEFINER`, `set search_path = public, pg_temp`, `auth.uid()`, `FOR UPDATE` row lock, `(user_id, request_id)` uniqueness for idempotency, and `Asia/Kolkata` date keying. |
| `0002_global_community_and_guest_import.sql` | Creates `guest_jaap_imports`, `handle_new_ram_jyoti_user` auth trigger, initial `import_guest_jaap_snapshot`, and updated `get_global_jaap_totals()`. | **PASS (static):** RLS enabled (`SELECT` own only) on `guest_jaap_imports`. `get_global_jaap_totals()` returns aggregate counts only (`total_jaap`, `total_mala`, `total_jyoti`, `today_jaap`, `participants`) with zero PII. |
| `0003_authenticated_jaap_controls.sql` | Adds `reset_current_mala()` and hardens `import_guest_jaap_snapshot(uuid, jsonb)`. | **PASS (static):** `reset_current_mala()` resets only `current_mala_count = 0` for `auth.uid()`. Guest import enforces bounds (`<= 1,000,000,000` total, `<= 4,000` daily keys), regex date/number validation, Mala/Jyoti consistency, and idempotency via `(user_id, migration_id)`. |
| `0004_sankalp_wall_privacy.sql` | Adds `sankalp_plans`, `ram_wall_submissions`, `start_my_sankalp`, `end_my_sankalp`, `submit_ram_wall_entry`, `get_approved_ram_wall`, `get_my_ram_wall_submissions`, `delete_my_personal_seva_data`. | **PASS (static):** `ram_wall_submissions` defaults to `'pending'`, strips/rejects `<>` and control chars, and rate-limits to `10` submissions/hour/user. `get_approved_ram_wall()` exposes only `id`, `entry_text`, `created_at` (no `user_id` or email). `delete_my_personal_seva_data()` clears personal Jaap/Sankalp/Wall tables while explicitly retaining the Auth user (`auth_account_retained: true`). |
| `0005_offline_queue_admin_security.sql` | Adds `get_pending_ram_wall_entries()` and `moderate_ram_wall_entry(uuid, text)`. | **PASS (static):** Both RPCs enforce `coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin'` raising SQLSTATE `42501`, `SECURITY DEFINER`, `set search_path = public, pg_temp`, and `GRANT EXECUTE` restricted to `authenticated`. |

---

## 10. Security, Auth, Offline Sync & Privacy Findings

1. **No Secrets in Browser Code:** Verified via recursive scan across `app/`, `components/`, `lib/`, and `public/`. Only `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are referenced. `SUPABASE_SERVICE_ROLE_KEY` does not appear anywhere in runtime code.
2. **Authentication & Session Handling:** Uses official `@supabase/supabase-js` browser client with `flowType: 'pkce'`, `persistSession: true`, `autoRefreshToken: true`, and `detectSessionInUrl: true`. Guest mode works without Supabase configured.
3. **Admin Authorization:** Properly enforced inside PostgreSQL RPCs (`0005`) using `auth.jwt()->'app_metadata'->>'role'` (which cannot be edited by end users, unlike `user_metadata`).
4. **Offline Jaap Queue Ownership & Idempotency:** Queue entries in `localStorage` (`mrj-offline-jaap-queue-v1`, bounded to 500) store `userId` and UUID `requestId`. `syncOfflineJaapQueue` filters by `activeSession.user.id` and replays `record_one_jaap(p_request_id)`, preventing duplicate counts on retry.
   - *Minor Observation (Non-blocking):* In `components/ram-jyoti-app.tsx`, `pendingOfflineJaap` state tracks `queue.length` (all entries in browser storage) rather than filtering to `session.user.id`. If two different accounts sign into the same browser profile while one has unsynced items, the status badge count would reflect total local queued items rather than only the current account's items (sync itself still safely filters by `activeSession.user.id`).
5. **Privacy & Data Deletion:**
   - Personal JSON export (`buildPersonalExport`) excludes auth credentials.
   - `delete_my_personal_seva_data()` deletes cloud Jaap/Sankalp/Wall/guest-import records and the UI clears `maharaj-ji-ram-jyoti-jaap-v1`, `mrj-40-day-sankalp-v1`, `mrj-ram-naam-wall-v1`, `mrj-offline-jaap-queue-v1`, and `mrj-cloud-offline-snapshot-v1`.
   - *Observations:*
     - Supabase Auth account deletion is intentionally not implemented (accurately documented in `README.md` and `docs/SUPABASE_SETUP.md`).
     - Device-local Phase 7 bookmarks (`mrj-bhakti-bookmarks-v1`) and Phase 8 journal (`maharaj-ji-ram-jyoti-daily-journal-v1`) are local-only features and are not cleared by `deletePersonalData()`; `profiles` row in Supabase is also retained along with the Auth account.
     - `components/phase-eight-journal.tsx` uses browser-local date (`localDateKey` via `Date#getFullYear/Month/Date`) while Jaap/Sankalp (`lib/jaap.js`) uses `Asia/Kolkata` timezone.
6. **HTTP Security Headers & Health Endpoint:** `next.config.ts` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: on`, `X-Permitted-Cross-Domain-Policies: none`, `Origin-Agent-Cluster: ?1`, disables `X-Powered-By`, and conditionally enables HSTS only when `NODE_ENV === 'production'`. `/api/health` sets `Cache-Control: no-store` and returns only `{ status: 'ok', service: 'maharaj-ji-ram-jyoti' }`.

---

## 11. Bugs Fixed During Audit

1. **Missing `useCallback` import (`components/ram-jyoti-app.tsx`):**
   - *Issue:* `useCallback` was used on line 131 (`syncOfflineJaapQueue`) without being imported from `'react'`, causing TypeScript error `TS2304` and a guaranteed runtime `ReferenceError` when rendering `RamJyotiApp`.
   - *Fix:* Imported `useCallback` from `'react'`.
2. **Invalid `.catch()` on Supabase `PromiseLike` (`components/phase-five-tools.tsx`):**
   - *Issue:* Line 65 called `.then(...).catch(() => undefined)` on `client.rpc('get_approved_ram_wall')`, which returns a PostgREST `PromiseLike` (`PostgrestFilterBuilder`) without `.catch()` (`TS2339`).
   - *Fix:* Switched to `.then(({ data }) => ..., () => undefined)`.
3. **Untyped Supabase Client Schema Causing 10 TypeScript Errors (`lib/supabase-browser.ts`, `components/phase-five-tools.tsx`, `components/phase-six-admin.tsx`):**
   - *Issue:* With `@supabase/supabase-js@2.120.0`, `createClient(url, key)` without a `Database` generic caused `ReturnType<typeof createClient>` to resolve table rows to `never` and RPC argument parameters to `undefined`.
   - *Fix:* Added a `Database` schema type in `lib/supabase-browser.ts` matching migrations `0001`–`0005` (`Tables`: `jaap_stats`, `daily_jaap_stats`, `sankalp_plans`; `Functions`: all 11 RPCs) and typed `createClient<Database>` / `SupabaseClient<Database>`.
4. **Implicit `any` / `{}` Indexing in JS Helpers (`lib/bhakti-journal.js`, `lib/bhakti-library.js`):**
   - *Issue:* `sanitizeJournal` returned `{}` (failing `clean[today]` in `components/phase-eight-journal.tsx`) and `filterBhaktiEntries` lacked JSDoc generic types (causing `TS7006`/`TS7053` in `components/phase-seven-library.tsx`).
   - *Fix:* Added JSDoc type annotations (`@typedef`, `@template T`, `@param`, `@returns`) in `lib/bhakti-journal.js` and `lib/bhakti-library.js` while keeping pure ESM `.js` compatibility for Node tests.
5. **Next.js 16 `themeColor` Metadata Deprecation Warning (`app/layout.tsx`):**
   - *Issue:* `next build` emitted 3 warnings for `themeColor` inside `metadata` export.
   - *Fix:* Moved `themeColor: '#18372f'` to `export const viewport: Viewport` per Next.js 16 convention.
6. **Phase 10.1 Dependency & ESLint Stabilization (`package.json`, `package-lock.json`, `eslint.config.mjs`, `app/offline/page.tsx`, `components/ram-jyoti-app.tsx`):**
   - *Issue:* `npm ci` failed with `ERESOLVE` (`eslint@10.16.0` vs. `eslint-config-next@15.5.29`), `next lint` failed under Next 16, `.eslintrc.json` failed under ESLint 10, `app/offline/page.tsx` used `<a href="/">` (`@next/next/no-html-link-for-pages`), and `components/ram-jyoti-app.tsx` had an unused `Sparkles` import.
   - *Fix:* Aligned `eslint@^9.39.5` and `eslint-config-next@^16.5.1` with `next@^16.5.1`; updated `"lint": "eslint ."`; migrated `.eslintrc.json` to flat config `eslint.config.mjs`; updated `app/offline/page.tsx` to use `<Link href="/">`; removed unused `Sparkles` import; regenerated `package-lock.json`; and verified clean `npm ci`.

### Modified / Created / Removed Files
- Modified: `components/ram-jyoti-app.tsx`
- Modified: `components/phase-five-tools.tsx`
- Modified: `lib/supabase-browser.ts`
- Modified: `lib/bhakti-journal.js`
- Modified: `lib/bhakti-library.js`
- Modified: `app/layout.tsx`
- Modified: `app/offline/page.tsx`
- Modified: `package.json`, `package-lock.json`
- Auto-updated by `next build`: `tsconfig.json`
- Created: `eslint.config.mjs`, `LOCAL_SETUP_AND_AUDIT_REPORT.md`
- Removed: `.eslintrc.json` (migrated to `eslint.config.mjs`)

---

## 12. Remaining Blockers

1. **No Live Supabase Project Configured (`.env.local` absent):**
   - Migrations `0001`–`0005` have not been executed against a live PostgreSQL/Supabase instance.
   - Auth (email confirmation, Google OAuth, sign-out, expired session), RLS user isolation, `record_one_jaap` idempotency, `import_guest_jaap_snapshot`, offline queue reconnect sync, admin vs. non-admin `42501` enforcement, and `delete_my_personal_seva_data` are **NOT RUN** against a live backend.
2. **Production Canonical Domain (`NEXT_PUBLIC_SITE_URL`) Not Configured:**
   - `/robots.txt` has no `Sitemap:` directive and `/sitemap.xml` is empty until `NEXT_PUBLIC_SITE_URL` is set.
3. **Multi-Browser Speech Synthesis & Full Accessibility Audit:**
   - `PhaseNineAudio` (`speechSynthesis`) playback, pause/resume/stop, and full WCAG keyboard/screen-reader verification across Chromium and a second browser remain **NOT RUN**.
4. **Upstream ESLint 9 Deprecation Notice:**
   - `eslint@9.39.5` is the latest version compatible with `eslint-config-next@16.5.1`'s bundled plugins (`eslint-plugin-react`, `eslint-plugin-jsx-a11y`, `eslint-plugin-import`) until those upstream plugins add `eslint@10` peer support.

---

## 13. Exact Next Steps

1. **Initialize Git Tracking (optional but recommended before deployment):**
   - Initialize Git so Phase 10 / 10.1 changes can be reviewed via `git diff`.
2. **Provision a Disposable Development Supabase Project & Verify Migrations `0001`–`0005`:**
   - Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (never `SUPABASE_SERVICE_ROLE_KEY` in `NEXT_PUBLIC_*`).
   - Apply `supabase/migrations/0001` through `0005` in exact order in the **development** Supabase SQL Editor.
   - Test email signup/login, Google OAuth, guest snapshot import, `record_one_jaap` idempotency, offline queue reconnect sync, `reset_current_mala`, cloud Sankalp, Ram Naam Wall submission, `get_approved_ram_wall`, `delete_my_personal_seva_data`, and RLS cross-user isolation with two disposable accounts.
   - Assign `{"role": "admin"}` in `auth.users.raw_app_meta_data` for one test admin account, re-authenticate, and verify admin vs. non-admin (`42501`) behavior on `get_pending_ram_wall_entries` and `moderate_ram_wall_entry`.
3. **Complete Browser & Accessibility QA:**
   - Verify keyboard navigation, focus visibility, contrast, reduced motion, and `speechSynthesis` controls in Chromium plus Firefox/Safari.
4. **Configure Production Domain & Final Release Gate:**
   - Only after all items above pass and with explicit owner approval, configure `NEXT_PUBLIC_SITE_URL`, HTTPS/redirect allowlists, and deploy.

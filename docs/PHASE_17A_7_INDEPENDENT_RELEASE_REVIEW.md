# PHASE 17A.7 — INDEPENDENT RELEASE REVIEW
## Maharaj Ji Ram Jyoti (`v1.0.0-rc.1`) | Strict Read-Only Audit

**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration`  
**HEAD Commit:** `db554459cc2f0262904629c54840a7614e199bb7`  
**Audit Date:** 2026-12-19 (`+05:30`)  
**Audit Constraints Observed:** Strict read-only inspection (excluding creation of this report). Zero existing source, config, lockfile, migration, `.env.local`, `.vercel`, Vercel, or remote Supabase changes performed. No secrets printed.

---

## 1. Executive Summary

An independent, read-only release audit was executed against the post-Phase 17A.6 working tree of **Maharaj Ji Ram Jyoti** (`v1.0.0-rc.1`).

- **Code, Build & Local Security Posture (`PASS`):** All `82` unit/contract tests pass (`0` failures, `0` skipped), TypeScript compiles cleanly (`0` errors), ESLint passes (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings), and `next build` succeeds cleanly. Authenticated personal backup encryption (`MRJ-PERSONAL-BACKUP-V1`) and archive CLI encryption (`MRJBKUP1`), Soft Launch (`NEXT_PUBLIC_SOFT_LAUNCH=true`) isolation, service worker exclusions, XSS sinks (`0` `dangerouslySetInnerHTML` / `innerHTML`), and database RLS/RPC privilege hardening are verified in source and tests.
- **Release Gate A — Devotional Soft Launch (`NEXT_PUBLIC_SOFT_LAUNCH=true`):** **PASS** *(code, build, security isolation, and local Phase 17A.6 interactive UAT)*, with two non-code operational dependencies classified separately (`Preview Vercel Authentication SSO QA` = **BLOCKED** externally on remote browser sign-in, and unconfigured canonical domain `NEXT_PUBLIC_SITE_URL` = **BLOCKED** for canonical/sitemap SEO; working tree also remains uncommitted pending user commit approval).
- **Release Gate B — Full Cloud Production Launch:** **BLOCKED** — Cloud Production must **not** be promoted until: (1) an isolated Supabase staging project validates migrations `0001–20261218201500` and live email confirmation / password recovery (`mailer_autoconfirm = false`); (2) forward-only migration `20261218201500_consolidate_guest_import_rpc.sql` is cleanly applied to Mumbai (`tbxnnhmkwtohcxlwhzza`); (3) confirmed production domain `NEXT_PUBLIC_SITE_URL` is configured; (4) real mobile hardware HTTPS PWA offline sync is verified; and (5) audited changes on `supabase-mumbai-integration` are cleanly committed and promoted per user approval.

---

## 2. Git Baseline & Working Tree Inventory

Verified directly via `git rev-parse`, `git status -uall --short`, `git diff --cached --name-only`, and `git check-ignore -v`:

| Metric | Observed Value | Expected / Verification |
| :--- | :--- | :--- |
| **Current Branch** | `supabase-mumbai-integration` | Matches expected `supabase-mumbai-integration` |
| **Current HEAD** | `db554459cc2f0262904629c54840a7614e199bb7` | Matches expected commit hash |
| **Total `git status --short` Entries (before report creation)** | **`52`** | Confirmed exact count (`24` modified + `28` untracked; `53` including this report) |
| **Modified Tracked Files (`M`)** | **`24`** | Confirmed (`0` deletions, `0` renames) |
| **Untracked Files (`??`, before this report)** | **`28`** | Confirmed (`29` after creating this report) |
| **Staged Changes (`git diff --cached`)** | **`0`** | Zero unintended staged changes |
| **`.env.local` Status** | Exists (`True`), Ignored (`.gitignore:5`) | Protected and not printed |
| **`.vercel/` Status** | Exists (`True`), Ignored (`.gitignore:12`) | Linked to `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`, `team_UgExkEWPMQgOKRRSP66AQYtF`), preserved untouched |
| **`.env.example` Status** | Modified (`M`), unignored (`!.env.example`) | Safe template only (`SUPABASE_SERVICE_ROLE_KEY=` empty) |

### Changed & Untracked Files Grouped by Feature

1. **Workspace & Environment Hygiene (`3` files)**
   - Modified: [`.env.example`](file:///f:/maharaj-ji-ram-jyoti/.env.example), [`.gitignore`](file:///f:/maharaj-ji-ram-jyoti/.gitignore)
   - Untracked: [`AGENTS.md`](file:///f:/maharaj-ji-ram-jyoti/AGENTS.md)
2. **Soft Launch Isolation (`NEXT_PUBLIC_SOFT_LAUNCH=true`) & Supabase Client Hardening (`8` files)**
   - Modified: [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), [`lib/supabase-health.js`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js), [`lib/supabase-public.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-public.ts), [`tests/supabase-health.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/supabase-health.test.mjs)
   - Untracked: [`lib/soft-launch.js`](file:///f:/maharaj-ji-ram-jyoti/lib/soft-launch.js), [`tests/soft-launch.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/soft-launch.test.mjs) *(plus UI integration in `components/*` below)*
3. **Authentication Recovery & Guest Jaap Consent (`6` files)**
   - Modified: [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [`tests/auth-contract.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/auth-contract.test.mjs)
   - Untracked: [`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js), [`lib/guest-import.js`](file:///f:/maharaj-ji-ram-jyoti/lib/guest-import.js), [`tests/guest-import.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/guest-import.test.mjs)
4. **Encrypted Backup, Restore & Overwrite Protection (`7` files)**
   - Modified: [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx), [`components/phase-four-seva.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-four-seva.tsx)
   - Untracked: [`lib/backup-crypto.js`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js), [`lib/personal-backup.js`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js), [`scripts/backup-archive.mjs`](file:///f:/maharaj-ji-ram-jyoti/scripts/backup-archive.mjs), [`tests/backup-crypto.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/backup-crypto.test.mjs) *(plus UI listener in [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx))*
5. **Security Headers, CSP Report-Only, Error Boundaries & Safe Error Sanitization (`8` files)**
   - Modified: [`next.config.ts`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts), [`components/phase-six-admin.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-six-admin.tsx), [`tests/phase-ten.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/phase-ten.test.mjs)
   - Untracked: [`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js), [`lib/error-safety.js`](file:///f:/maharaj-ji-ram-jyoti/lib/error-safety.js), [`app/error.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/error.tsx), [`app/global-error.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/global-error.tsx), [`app/not-found.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/not-found.tsx)
6. **SEO, PWA Offline Support, Accessibility & Lint Stabilization (`10` files)**
   - Modified: [`app/globals.css`](file:///f:/maharaj-ji-ram-jyoti/app/globals.css), [`app/layout.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx), [`app/offline/page.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/offline/page.tsx), [`app/robots.ts`](file:///f:/maharaj-ji-ram-jyoti/app/robots.ts), [`public/sw.js`](file:///f:/maharaj-ji-ram-jyoti/public/sw.js), [`components/service-worker-register.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/service-worker-register.tsx), [`components/phase-seven-library.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-seven-library.tsx), [`components/phase-eight-journal.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-eight-journal.tsx), [`components/phase-nine-audio.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-nine-audio.tsx), [`postcss.config.mjs`](file:///f:/maharaj-ji-ram-jyoti/postcss.config.mjs)
   - Untracked: [`lib/seo.js`](file:///f:/maharaj-ji-ram-jyoti/lib/seo.js)
7. **Database Migrations & Portability (`6` files)**
   - Untracked: [`supabase/migrations/0006_harden_rpc_execute_privileges.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0006_harden_rpc_execute_privileges.sql), [`supabase/migrations/0007_revoke_anon_pending_wall_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0007_revoke_anon_pending_wall_rpc.sql), [`supabase/migrations/0009_fix_guest_import_date_regex.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0009_fix_guest_import_date_regex.sql), [`supabase/migrations/20261214181054_fix_guest_import_jsonb_key_count.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261214181054_fix_guest_import_jsonb_key_count.sql), [`supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql), [`tests/migration-portability.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/migration-portability.test.mjs)
8. **Audit, Recovery & Staging Documentation (`7` files including this review)**
   - Untracked: [`docs/BACKUP_AND_RECOVERY.md`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md), [`docs/STAGING_VALIDATION_PLAN.md`](file:///f:/maharaj-ji-ram-jyoti/docs/STAGING_VALIDATION_PLAN.md), [`docs/PHASE_17A_3_FINAL_RELEASE_AUDIT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_3_FINAL_RELEASE_AUDIT.md), [`docs/PHASE_17A_4_REMEDIATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_4_REMEDIATION_REPORT.md), [`docs/PHASE_17A_5_SECURITY_VALIDATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_5_SECURITY_VALIDATION_REPORT.md), [`docs/PHASE_17B_LOCAL_RECOVERY_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17B_LOCAL_RECOVERY_REPORT.md), and [`docs/PHASE_17A_7_INDEPENDENT_RELEASE_REVIEW.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_7_INDEPENDENT_RELEASE_REVIEW.md)

---

## 3. Phase 17A.6 Overwrite Protection Review

Inspected [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L146-L177), [`lib/personal-backup.js`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L168-L310), and [`tests/backup-crypto.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/backup-crypto.test.mjs#L120-L206).

| Verification Check | Status | Code Evidence & Audit Notes |
| :--- | :--- | :--- |
| 1. Parsed, decrypted & validated before overwrite confirm | **PASS** | `restoreBackupFile` ([`phase-five-tools.tsx:153-163`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L153-L163)) awaits `importPersonalBackupContent(text, backupPassphrase)` completely before checking `window.confirm(t.restoreOverwriteConfirm)`. |
| 2. Confirmation required when Jaap, Sankalp, or Wall data exists | **PASS** | Condition checks `jaapState.totalJaap > 0 || hasLocalSankalp || hasLocalWall` ([`phase-five-tools.tsx:163`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L163)). |
| 3. Cancel leaves all local data unchanged | **PASS** | Early `return` at [`phase-five-tools.tsx:165`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L165) executes before `localStorage.setItem` or custom event dispatch; `setBackupPassphrase('')` clears secret beforehand at line `155`. |
| 4. Accept restores validated backup cleanly | **PASS** | Writes `maharaj-ji-ram-jyoti-jaap-v1`, `mrj-40-day-sankalp-v1`, `mrj-ram-naam-wall-v1` and dispatches `mrj-personal-data-restored` ([`phase-five-tools.tsx:167-170`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L167-L170)). |
| 5. Invalid backup never reaches confirmation or modifies data | **PASS** | Exceptions thrown by `importPersonalBackupContent` jump straight to `catch` at line `172`. *(See `MEDIUM-01` edge case below regarding crafted encrypted envelopes with injected `"exportVersion": 1`.)* |
| 6. Empty / missing backup rejected safely | **PASS** | Empty file or whitespace-only string throws `'Backup file is empty.'` at [`personal-backup.js:234-236`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L234-L236). |
| 7. Passphrase not logged, persisted, or exposed | **PASS** | `backupPassphrase` uses `type="password"`, `autoComplete="off"`, clears to `''` on lines `130` & `155`, and never writes to storage or `console`. |
| 8. Repeated import does not double-count records | **PASS** | Restore replaces local keys cleanly (`setState(sanitizeJaapState(...))` rather than adding counters). |
| 9. Legacy `exportVersion: 1` remains backward-compatible | **PASS** | Supported via `sanitizeRestoredPersonalBackup` (`personal-backup.js:254-256`) and confirmed in unit tests + Phase 17A.6 browser UAT. |
| 10. Unsafe fields & unexpected properties rejected/sanitized | **PASS** | Reconstruction explicitly extracts only known fields (`totalJaap`, `totalMala`, `totalJyoti`, `currentMalaCount`, `YYYY-MM-DD` `dailyCounts`, allowed Sankalp targets `27/54/108/216`, `sanitizeWallEntry` stripping `<>` and controls, capped to `100` entries). |

### Uncovered Edge Cases Identified
1. **`format` + injected `exportVersion` conflict (`MEDIUM-01`):** In [`lib/personal-backup.js:254`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L254), an encrypted `MRJ-PERSONAL-BACKUP-V1` payload modified to add `"exportVersion": 1` skips encrypted verification and restores `EMPTY_JAAP_STATE` (`totalJaap: 0`) without throwing.
2. **Signed-in cloud vs local check (`LOW-01`):** When signed in, [`phase-five-tools.tsx:163`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L163) checks cloud `jaapState.totalJaap` rather than `localStorage.getItem('maharaj-ji-ram-jyoti-jaap-v1')`.
3. **Unit test assertion depth (`LOW-02`):** [`tests/backup-crypto.test.mjs:203`](file:///f:/maharaj-ji-ram-jyoti/tests/backup-crypto.test.mjs#L203) checks `restoreOverwriteConfirm` presence via regex instead of invoking an extracted pure overwrite helper across Cancel/Accept/signed-in cases.

---

## 4. Backup Cryptography & Integrity Review

Inspected [`lib/backup-crypto.js`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js), [`lib/personal-backup.js`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js), [`scripts/backup-archive.mjs`](file:///f:/maharaj-ji-ram-jyoti/scripts/backup-archive.mjs), and [`tests/backup-crypto.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/backup-crypto.test.mjs).

| Security Control | Archive CLI (`lib/backup-crypto.js` + `scripts/backup-archive.mjs`) | Browser Personal Backup (`lib/personal-backup.js`) | Verification |
| :--- | :--- | :--- | :--- |
| **Authenticated Cipher (Confidentiality + Auth Tag)** | `aes-256-gcm` (`randomBytes(12)` IV, `16`-byte GCM tag) | WebCrypto `AES-GCM` `256`-bit (`getRandomValues(12)` IV) | **PASS** |
| **Key Derivation Function (KDF)** | `crypto.scryptSync` (`N=32768, r=8, p=1, maxmem=64 MiB`), `32`-byte salt | WebCrypto `PBKDF2-SHA256` (`310,000` iterations), `32`-byte salt | **PASS** |
| **Subkey Separation** | `HKDF-SHA256` with distinct info labels (`mrj-backup-aes-256-gcm-enc-v1` vs `mrj-backup-hmac-sha256-auth-v1`) | `HKDF-SHA256` with distinct info labels (`mrj-personal-aes-256-gcm-v1` vs `mrj-personal-hmac-sha256-v1`) | **PASS** |
| **AAD Binding** | Binds `MRJBKUP1 \|\| salt \|\| iv` | Binds `${format}\|${version}\|${saltB64}\|${ivB64}` | **PASS** |
| **Encrypt-then-MAC (`HMAC-SHA256`)** | Verified **before** decryption over `aad \|\| gcmTag \|\| ciphertext` | Verified **before** decryption over `aad \|\| ciphertextBytes` (note GCM tag is inside WebCrypto ciphertext tail) | **PASS** |
| **Envelope / Sidecar Checksum (`SHA-256`)** | Detached `.sha256` file verified before HMAC/decryption | Embedded `sha256` field over `aad \|\| ciphertextBytes \|\| hmacBytes` verified first | **PASS** |
| **Constant-Time Comparison** | `crypto.timingSafeEqual` on digest, magic, and HMAC tag | Constant-time XOR accumulator `timingSafeEqualBytes` on SHA-256 and HMAC | **PASS** |
| **DoS / Size & Passphrase Bounds** | Max `64 MiB` plaintext; passphrase `12`–`1024` bytes | Max `2 MiB` plaintext / `4 MiB` JSON; passphrase `12`–`1024` bytes | **PASS** |
| **Memory & Secret Hygiene** | `MRJ_BACKUP_PASSPHRASE` env only; `.fill(0)` zeroes `masterKey`, `encKey`, `hmacKey` in `finally` | React state cleared immediately (`setBackupPassphrase('')`); never logged or stored *(JS immutable string runtime limitation accepted)* | **PASS** |

### Cryptographic Guarantee vs. Plain Checksum Distinction
- **Unkeyed `SHA-256` Checksum (`computeBackupSha256`, `envelope.sha256`):** Detects **accidental** truncation, network corruption, or storage bit-rot before incurring expensive `scrypt`/`PBKDF2` derivation work. Anyone can recompute `SHA-256`, so it provides **zero authenticity** against an active attacker.
- **Cryptographic Guarantees (`HMAC-SHA256` + `AES-256-GCM` with AAD + `HKDF` key separation):** Any modification of ciphertext, salt, IV, format/version metadata, GCM tag, or MAC fails verification because computing either `HMAC-SHA256` or the `AES-GCM` tag requires keys derived from the secret passphrase. Wrong passphrases also fail constant-time HMAC verification pre-decryption without leaking plaintext or oracle structure.

---

## 5. Soft Launch Isolation Review (`NEXT_PUBLIC_SOFT_LAUNCH=true`)

Inspected [`lib/soft-launch.js`](file:///f:/maharaj-ji-ram-jyoti/lib/soft-launch.js), [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), [`lib/supabase-public.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-public.ts), [`lib/supabase-health.js`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js), [`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js), [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx), and [`components/phase-six-admin.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-six-admin.tsx).

- **Precedence Over Env Vars:** `isSoftLaunchMode()` ([`lib/soft-launch.js:9-11`](file:///f:/maharaj-ji-ram-jyoti/lib/soft-launch.js#L9-L11)) checks `NEXT_PUBLIC_SOFT_LAUNCH === 'true'` (trimmed, case-insensitive). When true:
  - `resolvePublicSupabaseConfig()` and `fetchPublicGlobalJaapTotals()` return `{ configured: false, totals: null, message: 'not_configured' }` with zero `fetch` calls.
  - `isSupabaseConfigured()` and `isGoogleOAuthEnabled()` in [`lib/supabase-browser.ts:145-153`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L145-L153) return `false`, ensuring `getSupabaseBrowserClient()` returns `null` without calling `createClient(...)`.
  - Every exported auth/RPC helper (`signInWithEmail`, `signUpWithEmail`, `beginGoogleSignIn`, `requestPasswordReset`, `updateAccountPassword`, `subscribeToAuthEvents`, `consumeOAuthCallbackAsync`, `getValidSession`, `signOut`, `loadCloudJaapStats`, `recordCloudJaap`, `importGuestSnapshot`, `resetCloudCurrentMala`) gates on `getSupabaseBrowserClient()`.
  - [`components/ram-jyoti-app.tsx:144`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L144) skips OAuth/session bootstrap when `isSoftLaunchMode()` is true and displays `t.globalSoftLaunch`.
  - [`components/account-control.tsx:128-129,256`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L256) hides login/signup/forgot/recovery/Google OAuth forms and displays `t.softLaunchSetup`.
  - [`components/phase-five-tools.tsx:71,208,226`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L71) skips cloud Sankalp/Wall RPCs and displays respectful paused notices (`t.softLaunchSankalp`, `t.softLaunchWall`).
  - [`components/phase-six-admin.tsx:49`](file:///f:/maharaj-ji-ram-jyoti/components/phase-six-admin.tsx#L49) disables `Check pending entries` when `softLaunch` is true.
  - [`lib/supabase-health.js:32-40`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js#L32-L40) (`/api/health`) immediately returns `{ configured: false, reachable: false, authAvailable: false, schemaReady: false, schemaStatus: 'not_configured' }` without probing remote endpoints.
  - [`lib/csp.js:17-18`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js#L17-L18) restricts `connect-src` in Report-Only CSP to `'self'` alone, omitting any Supabase origin.
  - **Client Bundle Secret Safety:** `SERVICE_ROLE` / `DB_DIRECT_URL` / `.env.local` values never appear anywhere in `app/`, `components/`, `lib/`, or `scripts/`. Only `NEXT_PUBLIC_*` public settings are referenced cleanly.

---

## 6. Security & Privacy Review

| Security / Privacy Control | Classification | Evidence & Details |
| :--- | :--- | :--- |
| **Database Ownership & RLS Policies (`9/9` public tables)** | **Verified Protection** *(Local DB & SQL Review)* | Migrations `0001–20261218201500` enable `relrowsecurity = true` on all `9` tables; `ram_wall_submissions` and `sankalp_plans` expose `SELECT`-only own-row RLS (`auth.uid() = user_id`), requiring `SECURITY DEFINER` (`search_path = public, pg_temp`) RPCs for mutations (`0004`, `0005`). Verified locally in Phase 17B (`13/13` RPCs, `anon` denied except aggregate `get_global_jaap_totals` & `get_approved_ram_wall`). |
| **Admin Authorization (`app_metadata.role = 'admin'`)** | **Verified Protection** *(SQL + UI)* | [`0005_offline_queue_admin_security.sql:10,25`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0005_offline_queue_admin_security.sql#L10-L27) validates `auth.jwt()->'app_metadata'->>'role' = 'admin'` inside PostgreSQL (`errcode = '42501'`), never `user_metadata`; [`0006`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0006_harden_rpc_execute_privileges.sql) and [`0007`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/0007_revoke_anon_pending_wall_rpc.sql) revoke `public` and `anon` `EXECUTE`. |
| **Authentication Boundaries & Password Recovery** | **Partial Protection** *(Local Verified; Cloud Staging Pending)* | PKCE flow enabled ([`supabase-browser.ts:163`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L163)), Google OAuth feature-flagged off (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=false`), callback URL parameters stripped (`replaceState`), `>= 8` char minimum enforced in UI & `validateRecoveryPassword`. Live email confirmation & inbox reset recovery remain **Unverified** until cloud staging QA. |
| **Backup Validation & Sanitization Boundaries** | **Verified Protection** *(with `MEDIUM-01` caveat)* | `sanitizeRestoredPersonalBackup` enforces `product`, `exportVersion: 1`, integer/date sanitizers, Sankalp target allowlist, `100`-entry Wall limit, and rejects oversized payloads. Needs guard for crafted `"exportVersion": 1` on `MRJ-PERSONAL-BACKUP-V1` envelopes (`MEDIUM-01`). |
| **XSS & Unsafe HTML Sinks** | **Verified Protection** | Static scan of `app/`, `components/`, `lib/`, and `scripts/` found **`0`** uses of `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`. Wall entries strip `<>` and control chars (`sanitizeWallEntry`) and render via React text nodes. |
| **Browser Storage & Privacy** | **Verified Protection** *(with `ACCEPTED RISK`)* | Guest Jaap/Sankalp/Wall/Journal/Bookmarks stay local until explicit user consent (`guest-import.js` fingerprint). Offline signed-in queue (`mrj-offline-jaap-queue-v1`) tags each `requestId` with `userId` and filters strictly on `item.userId === activeSession.user.id` (`ram-jyoti-app.tsx:204`), capped at `500` items. Passphrase input never touches storage. *(Trade-off: offline queue & guest data in `localStorage` rely on browser same-origin isolation.)* |
| **Error Messages & Console Logging** | **Verified Protection** | `toSafeUserError` ([`lib/error-safety.js:21-45`](file:///f:/maharaj-ji-ram-jyoti/lib/error-safety.js#L21-L45)) strips SQL keywords (`select/insert/update/delete/pg_/sqlstate/constraint`), stack/file paths, JWT prefixes (`eyJ...`), and messages `> 220` chars. Runtime `app/`/`components/`/`lib/` contain `0` secret logs (`app/error.tsx:18-19` logs only `error.digest` in non-production). |
| **`/api/health` Information Exposure** | **Verified Protection** | [`app/api/health/route.ts`](file:///f:/maharaj-ji-ram-jyoti/app/api/health/route.ts) + [`lib/supabase-health.js`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js) set `Cache-Control: no-store` and return only boolean status + enum `schemaStatus` — zero URLs, keys, errors, or user data. |
| **Service Worker Caching Exclusions** | **Verified Protection** | [`public/sw.js:43-50`](file:///f:/maharaj-ji-ram-jyoti/public/sw.js#L43-L50) skips non-`GET`, cross-origin requests (excluding Supabase REST/Auth), `/api/*`, and `Authorization`-bearing requests. |
| **CSP Configuration (`Report-Only`)** | **Accepted Risk** *(Not Enforced)* | [`next.config.ts:13`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts#L13) sets `Content-Security-Policy-Report-Only` (NOT enforcing `Content-Security-Policy`) with `script-src 'self' 'unsafe-inline'` and no reporting endpoint. Required for static Next.js 16 RSC scripts until `proxy.ts` nonce rollout (`MEDIUM-02`). |

---

## 7. Migration & Recovery Review

Inspected [`supabase/migrations/`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations), [`docs/BACKUP_AND_RECOVERY.md`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md), [`docs/PHASE_17B_LOCAL_RECOVERY_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17B_LOCAL_RECOVERY_REPORT.md), [`docs/PHASE_17A_5_SECURITY_VALIDATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_5_SECURITY_VALIDATION_REPORT.md), and [`docs/STAGING_VALIDATION_PLAN.md`](file:///f:/maharaj-ji-ram-jyoti/docs/STAGING_VALIDATION_PLAN.md). *(Note: `docs/PHASE_17A_6_UAT_FINAL_RELEASE_GATE_REPORT.md` does not exist on disk as a standalone file; Phase 17A.6 results were delivered interactively and verified in session.)*

1. **Migration Ordering & `import_guest_jaap_snapshot` Consolidation (`PASS` Locally / Pending Remotely):**
   - Verified `10` migration files (`0001`–`0007`, `0009`, `20261214181054`, `20261218201500`) with unique numeric prefixes (`tests/migration-portability.test.mjs`).
   - Lexicographical sort places `0009` before `20261214181054` (which originally had `^\d{4}`), whereas [`20261218201500_consolidate_guest_import_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql) sorts strictly last (`'20261218201500' > '20261214181054'`) and preserves BOTH `(select count(*) from jsonb_object_keys(v_daily)) > 4000` AND strict POSIX regex `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, `SECURITY DEFINER`, `search_path = public, pg_temp`, and `authenticated`-only grants.
   - Local clean Docker PostgreSQL 17.12 verification (`Phase 17B`) passed all `10` migrations; remote Mumbai (`tbxnnhmkwtohcxlwhzza`) has not yet had `20261218201500` applied (audited read-only, untouched).
2. **Backup & Restore Scope Honesty (`PASS` with `LOW-03` Doc Drift):**
   - [`docs/BACKUP_AND_RECOVERY.md:15-17`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md#L15-L17) explicitly warns that `pg_dump --schema=public` is **not** a complete Supabase backup, excludes `auth.users` / `auth.identities` / `on_auth_user_created_ram_jyoti`, fails FK constraints unless matching `auth.users` exist via Pro/PITR or controlled provisioning, and forbids ad-hoc SQL restores onto managed `auth` tables.
   - **Minor doc drift caught (`LOW-03`):** Line `35` of [`docs/BACKUP_AND_RECOVERY.md`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md#L35) cites `scrypt (N=16384, r=8, p=1)` while [`lib/backup-crypto.js:13`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js#L13) actually uses stronger `N: 32768, r: 8, p: 1`.

---

## 8. Non-Mutating Verification Evidence (Task 7)

All verification commands were executed in read-only mode against the current workspace after verifying `.env.local` remained untouched (`git status --short` remained unchanged at `52` entries prior to writing this report):

| Check | Command | Current Result (17A.7) | Phase 17A.6 Baseline | Comparison |
| :--- | :--- | :--- | :--- | :--- |
| **Test Suite** | `npm test` (`node --test tests/*.test.mjs`) | **`82` passed, `0` failed, `0` skipped** (`2.24s`) | `82/82` PASS | Identical |
| **TypeScript** | `npm run typecheck` (`tsc --noEmit`) | **PASS** (`0` errors) | PASS (`0` errors) | Identical |
| **ESLint** | `npm run lint` (`eslint .`) | **PASS** (`0` errors, **`7` warnings**) | PASS (`0` errors, `7` warnings) | Identical |
| **Production Build** | `npm run build` (`next build`, Next.js `16.5.1` Turbopack) | **PASS** (`/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml`) | PASS | Identical |

---

## 9. Preview & Production Boundary Check

Verified locally via [`.vercel/project.json`](file:///f:/maharaj-ji-ram-jyoti/.vercel/project.json), [`docs/PHASE_17A_3_FINAL_RELEASE_AUDIT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_3_FINAL_RELEASE_AUDIT.md#L47-L60), and [`docs/STAGING_VALIDATION_PLAN.md`](file:///f:/maharaj-ji-ram-jyoti/docs/STAGING_VALIDATION_PLAN.md):

- **Preview vs. Production Separation:** Confirmed intact. Preview Soft Launch deployment (`NEXT_PUBLIC_SOFT_LAUNCH=true`, `dpl_Cym41VHsdjyiBG8nFGFkztgTRjra`) remains strictly isolated from Vercel Production and is protected by Vercel SSO (`vercel_authentication`).
- **No Production Promotion / Mutations:** Zero `vercel deploy`, `vercel promote`, or `vercel env` mutations occurred. Production domain `NEXT_PUBLIC_SITE_URL` is intentionally left unset/uninvented.
- **Hosted Staging Availability:** Accurately classified as **BLOCKED** until a Free slot in `Neem_Karoli_Baba` (`2/2` occupied by legacy Seoul `yqxvprfutxmzjmixlqpm` and Production Mumbai `tbxnnhmkwtohcxlwhzza`) or an alternate org/Pro tier is provisioned.

---

## 10. Independent Findings & Risk Register

| Finding ID | Severity | File & Line | Evidence | Impact | Verification / Reproduction | Recommended Remediation | Approval Needed? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`F-01`** | **HIGH** | [`supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql); [`docs/STAGING_VALIDATION_PLAN.md:12-46`](file:///f:/maharaj-ji-ram-jyoti/docs/STAGING_VALIDATION_PLAN.md#L12-L46) | `Neem_Karoli_Baba` `2/2` Free slots used; migration `20261218201500` pending on Mumbai; live email confirmation & password reset inbox delivery + hosted staging DR remain untested (`Free` tier lacks PITR/Leaked Password Protection). | Blocks **Full Cloud Production** launch, cold auth recovery confidence, and parity between local CLI migrations and Mumbai DB. | Inspect `docs/STAGING_VALIDATION_PLAN.md` & `supabase/migrations/`. | Provision staging (retire Seoul/upgrade/new org), execute live Auth email & DR drill, then apply `20261218201500` on Mumbai. | **Yes** (Remote Supabase / Billing / SQL) |
| **`F-02`** | **HIGH** | [`.env.example:1-2`](file:///f:/maharaj-ji-ram-jyoti/.env.example#L1-L2); [`lib/site-url.js`](file:///f:/maharaj-ji-ram-jyoti/lib/site-url.js); [`docs/PHASE_17A_3_FINAL_RELEASE_AUDIT.md:44,58-59`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_3_FINAL_RELEASE_AUDIT.md#L44-L59) | `NEXT_PUBLIC_SITE_URL` is unconfigured; `52` local working-tree changes remain uncommitted on `supabase-mumbai-integration` while Vercel Production runs an earlier baseline. | Canonical URLs, `sitemap.xml` URLs, `robots.txt` sitemap link, OG URLs, and production Auth redirect allowlist remain inactive/incomplete until domain & branch release occur. | Check `.env.example` & `git status --short`. | Confirm production domain, configure `NEXT_PUBLIC_SITE_URL`, commit reviewed logical groups, and run approved Vercel deploy. | **Yes** (Git Commit / Domain / Vercel) |
| **`F-03`** | **MEDIUM** | [`lib/personal-backup.js:173-177,254-256`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L254-L256) | `importPersonalBackupContent` branches on `envelope.exportVersion !== undefined` before rejecting envelopes containing `envelope.format`, and `sanitizeRestoredPersonalBackup` coerces missing `value.jaap` to `EMPTY_JAAP_STATE` (`0`). | Injecting `"exportVersion": 1` into an encrypted `MRJ-PERSONAL-BACKUP-V1` file skips SHA-256/HMAC/AES-GCM checks and treats it as a valid `0`-Jaap restore (guarded on non-empty devices by overwrite confirm, but uncaught on empty devices). | Parse a valid `MRJ-PERSONAL-BACKUP-V1` JSON, add `"exportVersion": 1`, call `importPersonalBackupContent(json, '')` -> resolves instead of rejecting. | Reject payloads combining `format` with `exportVersion`, and validate `value.jaap` is a non-null plain object in `sanitizeRestoredPersonalBackup`. | **Yes** (Code Edit) |
| **`F-04`** | **MEDIUM** | [`next.config.ts:13`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts#L13); [`lib/csp.js:13-37`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js#L13-L37) | Header uses `Content-Security-Policy-Report-Only` with `script-src 'self' 'unsafe-inline'` and no `report-to`/`report-uri` collector. | Browser does not actively block injected inline scripts if an XSS vector were ever introduced (currently mitigated by zero HTML sinks). | Inspect response headers (`curl -I` / DevTools) and `lib/csp.js`. | Implement Next.js 16 `proxy.ts` per-request nonce + `strict-dynamic` + reporting endpoint, soak-test Report-Only, then promote to enforced `Content-Security-Policy`. | **Yes** (Code & Header Change) |
| **`F-05`** | **LOW** | [`components/phase-five-tools.tsx:163`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L163); [`components/ram-jyoti-app.tsx:248-254`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L248-L254) | When signed in (`session !== null`), `jaapState.totalJaap` reflects **cloud** totals rather than local guest `maharaj-ji-ram-jyoti-jaap-v1` storage. | Signed-in user with `0` local guest Jaap but `> 0` cloud Jaap sees overwrite confirmation even though local guest storage was empty; cloud data remains unaffected. | Inspect `phase-five-tools.tsx:156-171`. | Check parsed local Jaap storage key directly alongside `hasLocalSankalp || hasLocalWall` for overwrite prompt accuracy. | **Yes** (Code Edit) |
| **`F-06`** | **LOW** | [`tests/backup-crypto.test.mjs:203`](file:///f:/maharaj-ji-ram-jyoti/tests/backup-crypto.test.mjs#L203) | Unit test asserts `/restoreOverwriteConfirm/` via regex on TSX source rather than testing a pure overwrite-guard helper function. | Relied on interactive browser UAT (Phase 17A.6) rather than unit assertions to prove Dismiss/Accept/empty-device paths. | Read `tests/backup-crypto.test.mjs:199-206`. | Extract `shouldConfirmBackupOverwrite(...)` helper and add unit tests for Cancel/Accept/signed-in/empty cases. | **Yes** (Code/Test Edit) |
| **`F-07`** | **LOW** | [`docs/BACKUP_AND_RECOVERY.md:35`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md#L35); missing `docs/PHASE_17A_6_UAT_FINAL_RELEASE_GATE_REPORT.md` | Doc cites `scrypt (N=16384)` while [`lib/backup-crypto.js:13`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js#L13) runs `N=32768`; `MRJ-PERSONAL-BACKUP-V1` isn't listed in DR doc; 17A.6 UAT report wasn't persisted to `docs/`. | Minor documentation drift only (code actually uses stronger `N=32768`). | Compare `docs/BACKUP_AND_RECOVERY.md:35` vs `lib/backup-crypto.js:13`. | Update `docs/BACKUP_AND_RECOVERY.md` (`N=32768` + `MRJ-PERSONAL-BACKUP-V1`) in next approved doc pass. | **Yes** (Doc Edit) |
| **`F-08`** | **INFO** | `components/phase-eight-journal.tsx:31`, `phase-five-tools.tsx:44,74`, `phase-four-seva.tsx:38`, `phase-nine-audio.tsx:62`, `phase-seven-library.tsx:66`, `phase-six-admin.tsx:35` | `npm run lint` reports `7` `react-hooks/set-state-in-effect` warnings (`0` errors). | Intentional SSR hydration/`localStorage` date guards preventing React #418 mismatch; no runtime error observed. | Run `npm run lint`. | Refactor lazily with `useSyncExternalStore` if strict zero-warning lint gate is desired later. | Optional |
| **`F-09`** | **INFO** | [`lib/personal-backup.js:53-94`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L53-L94) | Browser WebCrypto uses immutable JS `string` passphrases before UTF-8 encoding (`Buffer.fill(0)` unavailable cleanly on JS strings). | Standard browser WebCrypto runtime constraint; mitigated by immediately clearing React state (`setBackupPassphrase('')`). | Inspect `lib/personal-backup.js`. | Document as accepted WebCrypto runtime constraint (`ACCEPTED RISK`). | No |

---

## 11. Final Release Gate

### A. Devotional Soft Launch Readiness (`NEXT_PUBLIC_SOFT_LAUNCH=true`)

| Dimension | Status | Rationale |
| :--- | :--- | :--- |
| **Application Quality, Build, Crypto Backup & Overwrite Protection** | **PASS** | `82/82` tests, `tsc --noEmit` (`0` errors), `eslint .` (`0` errors), `next build`, and Phase 17A.6 isolated browser UAT (export, cross-profile restore, 8 negative tamper checks, legacy `v1`, overwrite Dismiss/Accept, SW offline reload) all passed. |
| **Soft Launch Cloud Isolation & Bundle Secret Safety** | **PASS** | Zero Supabase client initializations, zero remote reads/writes, zero `/api/health` remote probes, CSP `connect-src 'self'`, and zero embedded secrets. |
| **Report-Only CSP (`script-src 'unsafe-inline'`) & `7` Lint Warnings** | **ACCEPTED RISK** | Explicitly documented non-enforcing Report-Only baseline (zero XSS sinks found) and non-blocking SSR hydration effect warnings. |
| **Remote Vercel Preview Interactive SSO Browser QA (`dpl_Cym41VHsdjyiBG8nFGFkztgTRjra`)** | **BLOCKED** | Preview deployment has Vercel Authentication gate enabled requiring interactive owner browser sign-in (`403` to unauthenticated automation). |
| **Canonical Domain (`NEXT_PUBLIC_SITE_URL`) & Committed Release Branch** | **BLOCKED** | Pending user decision on domain and explicit approval to commit working-tree files on `supabase-mumbai-integration`. |

**Gate A Verdict:** **PASS** for local/isolated Soft Launch code & UAT quality; promotion to a public Soft Launch Production domain remains **BLOCKED** on committing approved changes and configuring/approving Vercel deployment (or confirming Preview interactively behind Vercel SSO).

---

### B. Full Cloud Production Readiness (Supabase Enabled)

| Dimension | Status | Rationale |
| :--- | :--- | :--- |
| **Database Schema, RLS & Local Recovery Mechanics (`0001–20261218201500`)** | **PASS** | Verified locally against PostgreSQL 17.12 (`9/9` RLS tables, `11` policies, `13` `SECURITY DEFINER` RPCs with `search_path = public, pg_temp`, synthetic `pg_dump`/`pg_restore` parity). |
| **Supabase Free-Plan Limits (`No PITR`, `No Automated Snapshots`, `Leaked Password Protection Off`)** | **ACCEPTED RISK** *(Not Recommended Long-Term)* | Documented operational constraints requiring external AEAD backups or Supabase Pro upgrade prior to sustained public production traffic. |
| **Remote Migration Parity (`20261218201500_consolidate_guest_import_rpc.sql`)** | **BLOCKED** | Pending approved rollout on remote Mumbai (`tbxnnhmkwtohcxlwhzza`) after staging verification. |
| **Cloud Staging DR Drill & Live Email Auth (`mailer_autoconfirm = false`) QA** | **BLOCKED** | Both `Neem_Karoli_Baba` Free slots occupied; live signup email confirmation, password reset email delivery, expired token links, and remote restore drill remain unverified end-to-end. |
| **Real Mobile Hardware HTTPS PWA / Offline Sync Cutover QA** | **NOT TESTED** | Real iOS Safari / Android Chrome HTTPS Service Worker install and offline queue drain verification have not yet been executed on physical devices. |
| **Production Domain (`NEXT_PUBLIC_SITE_URL`), Enforced Nonce CSP & Git/Deployment Promotion** | **BLOCKED** | Confirmed domain not set; `52` uncommitted entries on `supabase-mumbai-integration`; production Vercel env vars unpromoted. |

**Gate B Verdict:** **BLOCKED** — Do **not** promote or deploy Full Cloud Production yet.

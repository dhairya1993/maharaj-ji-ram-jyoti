# PHASE 17A.7.2 — INDEPENDENT BACKUP REGRESSION RE-AUDIT REPORT
## Maharaj Ji Ram Jyoti (`v1.0.0-rc.1`)

**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration`  
**Current HEAD:** `688ba929c7461926d6e2bc64f67ab88911f7d53e` *(parent: `db554459cc2f0262904629c54840a7614e199bb7`)*  
**Audit Scope:** Strict read-only re-audit of Phase 17A.7.1 (`F-03`) remediation, backup compatibility, restore transaction safety, Soft Launch isolation, and updated release gates.

---

## 1. Executive Summary

An independent, read-only re-audit verified that finding **`F-03`** is **remediated** on branch `supabase-mumbai-integration` at committed HEAD `688ba929c7461926d6e2bc64f67ab88911f7d53e` without modifying any source code during this audit.

- **Format Routing & Security (`PASS`):** [`lib/personal-backup.js`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L285-L317) enforces strict **encrypted-first** detection (`MRJ-PERSONAL-BACKUP-V1` or any cryptographic marker key), rejects injected `exportVersion`, unsupported KDF/product/version fields, unknown envelope keys, missing `jaap` payloads, and mixed legacy/crypto markers before any overwrite prompt or storage write occurs.
- **Restore Transaction Safety & Passphrase Hygiene (`PASS`):** [`executePersonalBackupRestore`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L387-L430) executes `Parse -> Format Detection -> Integrity Check / Decrypt -> Payload Validation -> Overwrite Confirmation -> Storage Write` strictly in sequence, while [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L140-L174) clears `backupPassphrase` in `finally` across success, cancel, and error paths.
- **Verification Suite (`PASS`):** `node --test tests/backup-crypto.test.mjs` (`6/6`), `npm test` (`83/83`), `npm run typecheck` (`0` errors), `npm run lint` (`0` errors, `7` pre-existing warnings), and `npm run build` (`PASS`) all succeeded cleanly against commit `688ba92`.
- **Fresh vs. Historical Browser UAT:** Automated Node regression tests ran freshly on `688ba92`; Chrome DevTools MCP (`list_pages`) was not enabled in this session (`chrome-devtools-plugin_chrome-devtools`), so interactive DOM UAT from Phase 17A.6 remains **historical (pre-`688ba92` / pre-`F-03` fix)** and a quick browser click-through on `688ba92` is recommended before promotion. Cloud Production remains **BLOCKED** pending staging slot availability, remote Mumbai migration `20261218201500`, domain configuration, and live email/mobile QA.

---

## 2. Git Baseline & Integrity Verification

Verified via `git rev-parse`, `git log`, `git status --short`, `git diff --cached`, `git ls-tree`, and `git check-ignore -v`:

| Check | Observed Value | Audit Note |
| :--- | :--- | :--- |
| **Current Branch** | `supabase-mumbai-integration` | Matches expected branch |
| **Current HEAD** | `688ba929c7461926d6e2bc64f67ab88911f7d53e` | Committed by owner (`Harden auth, backup encryption, soft-launch isolation, and release readiness`, `54` files, parent `db554459cc2f0262904629c54840a7614e199bb7`) |
| **`git status --short` (before this report)** | **`0`** entries (`0` modified, `0` untracked, `0` staged) | Clean working tree prior to writing this audit report (`1` untracked report after) |
| **`.env.local` Status** | Exists (`True`), Ignored (`.gitignore:5`) | Excluded from commit `688ba92` and unprinted |
| **`.vercel/` Status** | Ignored (`.gitignore:12`) | Excluded from commit `688ba92` and untouched |
| **Tracked Env Files in HEAD** | `.env.example` only | Zero secret-bearing env files tracked |

---

## 3. Independent `F-03` Code Reasoning & Analysis

Inspected [`lib/personal-backup.js`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js), [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx), [`tests/backup-crypto.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/backup-crypto.test.mjs), and [`docs/PHASE_17A_7_1_BACKUP_PARSER_REMEDIATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_7_1_BACKUP_PARSER_REMEDIATION_REPORT.md):

1. **Encrypted Detection Precedes Legacy Routing ([`personal-backup.js:285-317`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L285-L317)):**
   `ENCRYPTED_ENVELOPE_MARKERS` checks `['format', 'version', 'kdf', 'salt', 'iv', 'ciphertext', 'hmac', 'sha256']`. Whenever `envelope.format === PERSONAL_BACKUP_FORMAT` **or** any marker exists, execution enters the encrypted branch exclusively.
2. **Injected `exportVersion` Blocked ([`personal-backup.js:293-295`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L293-L295)):**
   Even if `exportVersion: 1` (or `99`) is injected into an `MRJ-PERSONAL-BACKUP-V1` envelope with or without a valid passphrase, it cannot reach line `310` and throws `Ambiguous backup format: encrypted envelope must not contain exportVersion.`.
3. **Missing Format & Unknown/Extra Metadata Rejected ([`personal-backup.js:290-309`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L290-L309)):**
   Enforces `format === 'MRJ-PERSONAL-BACKUP-V1'`, `product === 'Maharaj Ji Ram Jyoti'`, `version === 1`, `kdf === 'PBKDF2-SHA256-HKDF'`, and checks all keys against `ALLOWED_ENCRYPTED_ENVELOPE_KEYS` (rejecting extra metadata such as `alg: 'none'`).
4. **Legacy `v1` Explicitly Constrained ([`personal-backup.js:186-207,310-316`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L186-L207)):**
   When no encrypted markers exist, `envelope.exportVersion === 1` routes to `sanitizeRestoredPersonalBackup`, which rejects any crypto marker key (`format`, `version`, `kdf`, `salt`, `iv`, `ciphertext`, `hmac`, `sha256`), requires `product === 'Maharaj Ji Ram Jyoti'`, requires a plain non-array `jaap` object with safe integer `totalJaap >= 0`, and strips `<`/`>`/control chars from Wall entries. Unknown payloads without `format` or `exportVersion` fail immediately at line `316`.
5. **Cryptographic Order & Auth Tags Preserved ([`personal-backup.js:319-369`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L319-L369)):**
   Validates `sha256` hex + decoded byte lengths (`salt=32`, `iv=12`, `hmac=32`, `ciphertext>=17`), verifies `SHA-256` digest in constant time, derives independent `PBKDF2-SHA256` (`310,000` iterations) + `HKDF-SHA256` subkeys (`encKey`, `hmacKey`), verifies Encrypt-then-MAC `HMAC-SHA256` in constant time **before** `AES-256-GCM` decryption with canonical AAD, safely catches `JSON.parse` errors on decrypted text, and runs `sanitizeRestoredPersonalBackup`.

---

## 4. Backup Compatibility & Integrity Checks (Synthetic Fixtures)

Verified directly by `node --test tests/backup-crypto.test.mjs` (`6/6` tests):

- **Valid `MRJ-PERSONAL-BACKUP-V1` Round-Trip:** Export -> encrypt (`PBKDF2-SHA256-HKDF`, non-plaintext payload) -> verify -> decrypt -> restore exact Jaap (`108` / `216`), Mala, Jyoti, Sankalp, and local Wall records.
- **Valid Legacy `exportVersion: 1` Import:** Restores `buildPersonalExport` payloads cleanly (`108` and `216`), omitting unknown unsafe keys and sanitizing Wall text.
- **Idempotency & Overwrite Control:** Cancel keeps existing counts (`108`/`1`/`1`, Sankalp `54`, Wall `"श्री राम"`) intact; Accept replaces counts (`216`/`2`/`2`, Sankalp `216`, Wall `"राम राम"`); repeating import stays `216` without double-counting.
- **Passphrase Clearing & Leak Prevention:** Verified zero passphrase text in thrown `Error.message` values across `18` failure vectors, and verified `finally { setBackupPassphrase(''); setBusy(false); }` in both `exportEncryptedData` and `restoreBackupFile` ([`phase-five-tools.tsx:140-143,171-174`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L140-L174)).

---

## 5. Restore Transaction Safety Trace

Traced [`executePersonalBackupRestore`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L387-L430) and [`restoreBackupFile`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L146-L175):

1. `file.text()` reads input; `importPersonalBackupContent(text, backupPassphrase)` runs **Parse -> Format Detection -> Integrity Verification (`SHA-256` & `HMAC-SHA256`) -> Decrypt (`AES-256-GCM`) -> Payload Validation (`sanitizeRestoredPersonalBackup`)**.
2. Any error throws immediately into `catch` + `finally` (clearing `backupPassphrase`), reaching **neither** `confirmOverwrite()` **nor** `storage.setItem()`.
3. Only after `restored` is fully validated does `executePersonalBackupRestore` inspect existing local `jaapKey` / `currentJaapTotal`, `sankalpKey`, and `wallKey` and call `confirmOverwrite()`.
4. Declining confirmation returns `{ status: 'cancelled', restored: null }` before any `storage.setItem()` call (`0` partial writes).
5. Accepting writes all three keys synchronously in `storage.setItem(...)` and dispatches `mrj-personal-data-restored`.

---

## 6. Soft Launch Isolation Verification

Inspected [`lib/soft-launch.js`](file:///f:/maharaj-ji-ram-jyoti/lib/soft-launch.js), [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L145-L225), [`lib/supabase-health.js`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js), [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx), and [`components/phase-six-admin.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-six-admin.tsx), plus passing suite [`tests/soft-launch.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/soft-launch.test.mjs):

- When `NEXT_PUBLIC_SOFT_LAUNCH=true`:
  - `isSoftLaunchMode()` overrides Supabase URL/key config.
  - `getSupabaseBrowserClient()` returns `null`; all auth/RPC helpers gate on it (`0` `createClient` calls, `0` Supabase network requests).
  - Global public reads (`fetchPublicGlobalJaapTotals`) and `/api/health` (`checkSupabaseHealth`) make `0` external `fetch` requests.
  - Cloud Sankalp writes, cloud Wall submissions, admin moderation (`PhaseSixAdmin`), login/signup/recovery, and Google OAuth remain disabled/hidden with clear devotional soft-launch notices.
  - Guest Jaap, 108 Mala, Digital Jyoti, local Sankalp, local Wall, and encrypted/legacy local backup remain fully functional.

---

## 7. Executed Verification Results (Commit `688ba92`)

| Check | Command | Phase 17A.7.2 Actual Output | 17A.7.1 Baseline | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Focused Backup Tests** | `node --test tests/backup-crypto.test.mjs` | **`6` passed, `0` failed, `0` skipped** (`2.49s`) | `6/6` | **PASS** |
| **Full Test Suite** | `npm test` | **`83` passed, `0` failed, `0` skipped** (`2.72s`) | `83/83` | **PASS** |
| **TypeScript** | `npm run typecheck` | **PASS** (`0` errors) | PASS (`0` errors) | **PASS** |
| **ESLint** | `npm run lint` | **PASS** (`0` errors, **`7` warnings**) | PASS (`0` errors, `7` warnings) | **PASS** |
| **Production Build** | `npm run build` | **PASS** (`/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml`) | PASS | **PASS** |

---

## 8. Fresh vs. Historical UAT Evidence

| UAT Scope | Evidence Status | Currency / What Remains to Repeat |
| :--- | :--- | :--- |
| **Adversarial `F-03` Parser & Restore Transaction Flow (`18` invalid cases + Cancel/Accept/Idempotency)** | **Fresh** (executed in Phase 17A.7.2 via `node --test tests/backup-crypto.test.mjs` on commit `688ba92`) | Current for HEAD `688ba92`. |
| **Interactive Chromium Soft Launch UAT (108 Jaap export, cross-profile restore, 8 negative checks, legacy v1 UI dialogs, SW offline reload)** | **Historical** (executed during **Phase 17A.6** prior to commit `688ba92` and delivered in-session; note no standalone `docs/PHASE_17A_6_UAT_FINAL_RELEASE_GATE_REPORT.md` file exists on disk) | **Repeat spot-check recommended:** Chrome DevTools MCP `list_pages` was unavailable/disabled in this session, so post-`688ba92` browser click verification of injected `exportVersion: 1` and `finally` error passphrase clearing in DOM `#backup-passphrase-input` has not yet been re-executed interactively. |
| **Remote Vercel Preview SSO UI Sign-Off (`dpl_Cym41VHsdjyiBG8nFGFkztgTRjra`)** | **BLOCKED / Historical** | Preview requires interactive Vercel SSO login and runs prior code until updated from `688ba92`. |
| **Live Email Auth (`mailer_autoconfirm = false`) & Real Mobile HTTPS PWA Cutover** | **NOT TESTED / BLOCKED** | Blocked pending cloud staging slot (`Neem_Karoli_Baba` `2/2` Free slots occupied) and confirmed production domain. |

---

## 9. Findings & Risk Register

| Severity | Finding ID | File & Line | Evidence | Impact | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **HIGH** | **`F-01` (Carried)** | [`supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql`](file:///f:/maharaj-ji-ram-jyoti/supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql); [`docs/STAGING_VALIDATION_PLAN.md:12-46`](file:///f:/maharaj-ji-ram-jyoti/docs/STAGING_VALIDATION_PLAN.md#L12-L46) | `2/2` Free Supabase slots used; `20261218201500` pending on remote Mumbai; live email confirmation/reset & cloud DR unverified. | Blocks **Full Cloud Production** launch. | Provision cloud staging, test email Auth + DR restore, then apply `20261218201500` to Mumbai. |
| **HIGH** | **`F-02` (Updated)** | [`.env.example:1-2`](file:///f:/maharaj-ji-ram-jyoti/.env.example#L1-L2); [`lib/site-url.js`](file:///f:/maharaj-ji-ram-jyoti/lib/site-url.js) | Source changes are now committed cleanly in `688ba92`, **but** `NEXT_PUBLIC_SITE_URL` remains unconfigured and `main` / Vercel Production have not been promoted. | Blocks canonical SEO (`sitemap.xml`, `robots.txt` sitemap link), production Auth redirects, and public release. | Confirm HTTPS domain, configure hosting env vars, and promote reviewed build upon approval. |
| **MEDIUM** | **`F-04` (Carried)** | [`next.config.ts:13`](file:///f:/maharaj-ji-ram-jyoti/next.config.ts#L13); [`lib/csp.js:13-37`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js#L13-L37) | CSP uses `Content-Security-Policy-Report-Only` with `script-src 'self' 'unsafe-inline'` and no violation collector (`0` XSS sinks found). | Non-enforcing browser policy until `proxy.ts` per-request nonce migration. | Implement `proxy.ts` nonce + `strict-dynamic` + reporting endpoint when approved. |
| **LOW** | **`F-05` (Carried)** | [`components/phase-five-tools.tsx:159`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L159); [`lib/personal-backup.js:399`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L399) | `currentJaapTotal` passes cloud `jaapState.totalJaap` when signed in instead of only local guest Jaap key. | Signed-in user with `0` local guest Jaap sees unnecessary overwrite prompt (no data risk). | Optionally read only local `jaapKey` when signed in if cleaner UX is desired. |
| **LOW** | **`F-07` (Carried)** | [`docs/BACKUP_AND_RECOVERY.md:35`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md#L35) | Doc lists `scrypt (N=16384)` while `lib/backup-crypto.js:13` runs `N=32768`; Phase 17A.6 wasn't saved as a standalone `.md` file. | Minor documentation drift only. | Align DR doc parameters with `N=32768` and `MRJ-PERSONAL-BACKUP-V1` when approved. |
| **INFO** | **`F-08`–`F-09`** | `components/phase-*.tsx`; [`lib/personal-backup.js:66-107`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L66-L107) | `7` intentional `react-hooks/set-state-in-effect` warnings; browser WebCrypto immutable JS string runtime limit (`setBackupPassphrase('')` clears UI state in `finally`). | Non-blocking; expected framework/runtime posture. | Accepted risk (`PASS`). |

*(Note: Prior Finding **`F-03`** is **CLOSED / REMEDIATED** cleanly in commit `688ba92`.)*

---

## 10. Final Release Gate

| Gate | Status | Justification |
| :--- | :--- | :--- |
| **A. Encrypted Backup Security** | **PASS** | `MRJ-PERSONAL-BACKUP-V1` (`PBKDF2-SHA256` + `HKDF` + `AES-256-GCM` AAD + pre-decrypt Encrypt-then-MAC `HMAC-SHA256` + `SHA-256`) and `F-03` encrypted-first parser hardening verified by `83/83` tests & static audit. |
| **B. Legacy Backup Compatibility** | **PASS** | Valid `exportVersion: 1` backups restore accurately and stay idempotent on repeat imports while invalid/ambiguous/jaap-less payloads fail closed. |
| **C. Restore Transaction Safety** | **PASS** | Cryptographic & structural validation always precede `confirmOverwrite()` and `storage.setItem()`; `0` partial writes; passphrases clear in `finally`. |
| **D. Soft Launch Isolation** | **PASS** | `NEXT_PUBLIC_SOFT_LAUNCH=true` eliminates Supabase init, network calls, auth, cloud writes, and admin moderation while keeping guest Jaap/Mala/Jyoti/backups active. |
| **E. Devotional Soft Launch Readiness** | **BLOCKED** *(Code `PASS` / Hosting & Interactive Spot-Check Pending)* | Code & build on `688ba92` are **PASS**; external promotion remains gated on pushing `688ba92`, deploying/approving Vercel Preview/Production for Soft Launch (`NEXT_PUBLIC_SOFT_LAUNCH=true`), confirming `NEXT_PUBLIC_SITE_URL` if a public domain is attached, and performing a quick interactive browser spot-check on `688ba92`. |
| **F. Full Cloud Production Readiness** | **BLOCKED** | Must not release Full Cloud Production until cloud staging email Auth (`mailer_autoconfirm = false`) & DR restore drills, remote Mumbai `20261218201500` migration parity, real mobile HTTPS PWA cutover QA, domain setup, and CSP enforcement plan are cleared. |

---

## 11. Recommended Next Phase

1. **Interactive Soft Launch Preview Verification (Commit `688ba92`):** Push approved commit `688ba92` (when authorized), deploy a Soft Launch Vercel Preview (`NEXT_PUBLIC_SOFT_LAUNCH=true`), and interactively spot-check `#privacy-controls` in Chromium/browser (including confirming `exportVersion: 1` injection rejection and `finally` clearing of `#backup-passphrase-input`).
2. **Cloud Staging & Production Preparation:** Free one Supabase project slot (or add staging org), validate migrations `0001–20261218201500` + live email confirmation/password reset + real-device PWA offline sync, apply `20261218201500` to Mumbai, set confirmed `NEXT_PUBLIC_SITE_URL`, and run final Production promotion gate.

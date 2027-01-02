# PHASE 17A.61 — STAGE R2.1: GOOGLE OAUTH GUEST TRANSFER UX POLISH REPORT

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Scope:** Local implementation, tests, quality gates, and verification only (no Supabase, Google Cloud, environment variable, database/RLS, Git push/merge, or Production changes)

---

## 1. Root Cause Identified & Changes Made

### Trace of Existing Behavior
1. Clicking **Continue with Google** in [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L696) invokes `await onBeforeAuthSwitch?.()` (`captureGuestTransferBeforeAuthSwitch()`), writing `PENDING_GUEST_TRANSFER_KEY` (`mrj-pending-guest-transfer-v1`) to `localStorage` right before leaving for `accounts.google.com`.
2. When Google returns via PKCE (`?code=...`) to `/`, `initialize()` in [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L359-L407) runs `consumeOAuthCallbackAsync()`, cleans URL params, and calls `activateAccount(...)`.
3. Previously, `initialize()` unconditionally passed `'session_restore'` to `activateAccount(currentSession, guestState, 'session_restore')` even for a fresh OAuth PKCE callback carrying a captured `PENDING_GUEST_TRANSFER_KEY`, forcing `resolveGuestTransferConflict()` into `'manual_only'` (hiding the Guest Transfer confirmation modal behind the inline manual banner).

### Changes Implemented
1. **[`lib/guest-import.js`](file:///f:/maharaj-ji-ram-jyoti/lib/guest-import.js#L257-L295):**
   - Added pure exported helper `resolveInitialActivationTrigger({ callbackInfo, callbackSession, currentSession, rawPendingTransfer })`.
   - Returns `'interactive_sign_in'` **only** when all invariants hold simultaneously:
     - `callbackSession` succeeded (`non-null`, proving fresh OAuth exchange rather than expired `?code=` fallback),
     - `currentSession` belongs to a non-anonymous user (`is_anonymous !== true`),
     - `callbackInfo` reflects an OAuth callback (`hasCode || hasAccessToken`) without `hasError`, `isRecoveryHint`, or `hasTokenHash`,
     - `rawPendingTransfer` validates cleanly via `sanitizePendingGuestTransfer()` with `sourceUserId !== currentSession.user.id`.
   - Otherwise returns `'session_restore'` (`manual_only`), guaranteeing passive reloads, cancelled sign-ins, expired codes, recovery links, and invalid/empty pending transfers never auto-open or silently import.
2. **[`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L383-L410):**
   - Wired `resolveInitialActivationTrigger(...)` in `initialize()` using safely parsed `PENDING_GUEST_TRANSFER_KEY`.
   - Preserves explicit user confirmation (`transferModalOpen` opens for `merge`, `keep_account`, or `later`; zero silent auto-imports).
   - Hardened the `catch` fallback inside `activateAccount()` (`lines 985-999`): if cloud account stats fail to load transiently during post-OAuth hydration, valid registered `pendingTransfer` / `pendingGuestImport` React state is populated with `transferModalOpen = false` while leaving `PENDING_GUEST_TRANSFER_KEY` and `STORAGE_KEY` intact in `localStorage`.
3. **[`tests/stage-r2-1-oauth-guest-transfer.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/stage-r2-1-oauth-guest-transfer.test.mjs):**
   - Added 5 unit and regression test cases covering valid PKCE OAuth callbacks (`prompt` & `conflict_prompt`), reload/session-restore isolation, cancellation/expired-code/recovery/anonymous/invalid-payload safety, duplicate transfer prevention (`imported`, `kept_account`, `dismissed`), recoverable error preservation, and email sign-in / sign-up parity.

---

## 2. Files Modified & Added

- **Modified:** `lib/guest-import.js`
- **Modified:** `components/ram-jyoti-app.tsx`
- **Added:** `tests/stage-r2-1-oauth-guest-transfer.test.mjs`
- **Added:** `docs/PHASE_17A_61_STAGE_R2_1_GUEST_TRANSFER_UX_REPORT.md`

---

## 3. Verification & Status Matrix

| Check / Requirement | Outcome | Observed Evidence |
| :--- | :--- | :--- |
| Targeted Auth & Transfer Suites (`stage-r2-1`, `guest-import`, `dual-mode-cloud-jaap`, `auth-contract`, `auth-feature-flags`) | **`PASS`** | `42` passed, `0` failed, `0` skipped (`1.42s`) |
| Complete Unit Test Suite (`npm test`) | **`PASS`** | `164` passed, `0` failed, `0` skipped (`3.93s`) |
| TypeScript Check (`npm run typecheck`) | **`PASS`** | `0` errors (`tsc --noEmit`) |
| ESLint (`npm run lint`) | **`PASS`** | `0` errors (`7` pre-existing `react-hooks/set-state-in-effect` warnings in untouched components) |
| Production Build (`npm run build`) | **`PASS`** | Compiled cleanly (`19.5s`, TypeScript `4.8s`), `7/7` static routes built |
| Google OAuth Callback Modal Auto-Open (`PENDING_GUEST_TRANSFER_KEY` + `?code=`) | **`PASS`** | Unit-tested via `resolveInitialActivationTrigger` + `resolveGuestTransferConflict` (`prompt` / `conflict_prompt`) and static wiring tests |
| No Silent Transfer / User Cancellation / Duplicate Prevention / Error Recovery | **`PASS`** | Covered in `stage-r2-1`, `guest-import`, and `dual-mode-cloud-jaap`; `PENDING_GUEST_TRANSFER_KEY` & `STORAGE_KEY` retained until `transferGuestJaapToAccount` succeeds |
| Email Auth Regression Parity | **`PASS`** | `AccountControl` + `ram-jyoti-app.tsx` `onBeforeAuthSwitch` + `'interactive_sign_in'` verified intact |
| Live Google OAuth End-to-End Flow in Production Browser | **`NOT TESTED`** | Excluded in Stage R2.1 (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=false`; live Google Cloud Branding + Audience `Publish app` + Supabase `Site URL` remain pending approval per Stage R2 audit) |

---

## 4. Remaining Risks & Next Prerequisites

- **Live Browser OAuth Verification Pending (`NOT TESTED` until Stage R2 prerequisites complete):** Behavior under unit tests and static build is verified; live browser E2E against Google OAuth (`?code=` return -> transfer modal -> Supabase RPC) must be exercised with a disposable non-owner QA account during the approved Stage R2 enablement phase.
- **No Premature Deployment / Config Changes:** Production (`main`), Vercel env vars (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=false`), Supabase Auth settings/DB/RLS, and Google Cloud Console remained completely untouched.

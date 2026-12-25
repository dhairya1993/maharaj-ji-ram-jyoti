# Phase 17A.46 — Authentication, Branding & 3D Mala Experience Fix Report

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration` (base commit `23d06620a757db3454f8e194b95c52be0564f674`, local working changes only — not committed or pushed)  
**Target Preview Branch Alias:** `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`  

---

## 1. Root-Cause Investigation Summary

1. **Preview Google OAuth Redirect Fallback to Old `main` Production Deployment (Primary Cause of Reported Post-Login Regressions):**
   - Mumbai Supabase (`tbxnnhmkwtohcxlwhzza`) **Site URL** is configured to the Vercel Production deployment URL (`https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/`), which still serves the older `main` deployment (`dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA`) predating `<BrandLogo>`, the redesigned 3D Human Hand Mala, and Phase 17A.35/43/46 changes.
   - Mumbai Supabase **Redirect URLs** allowlist the Preview branch alias (`https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**`), not per-commit immutable Preview URLs (e.g. `https://maharaj-ji-ram-jyoti-<hash>-dhairyaparekhofficial.vercel.app`).
   - Whenever Google OAuth was initiated from a non-allowlisted immutable Preview URL, Supabase rejected the `redirect_to` parameter and fell back to the `Site URL` (`main`), dropping the browser off on the older origin without the PKCE `code_verifier` (leaving the Account modal in Guest mode, lacking the new `<BrandLogo>`, and showing the older pre-3D Mala UI).

2. **Code-Level OAuth Callback & Session Hydration Races (`lib/supabase-browser.ts`, `components/ram-jyoti-app.tsx`, `components/account-control.tsx`):**
   - `consumeOAuthCallbackAsync()` previously called only `getSession()` without an in-flight deduplication lock or explicit `exchangeCodeForSession(authCode)` fallback under React StrictMode double-effects.
   - `initialize()` scrubbed URL query parameters cleanly only outside errors and routed every `callbackInfo.hasError` (including OAuth errors such as `?error=access_denied`) into `setRecoveryState('invalid')` (rendering `"This password reset link is invalid or has expired"`).
   - `subscribeToAuthEvents()` and `initialize()` could both trigger `activateAccount()` concurrently during initial hydration.
   - Signed-in user fallback inside `components/account-control.tsx` rendered `session.user.email` directly without a metadata fallback, and OAuth errors needed dedicated `authError` / `onClearAuthError` state separate from password recovery.

3. **Unintended `POST /auth/v1/signup -> HTTP 422` in Guest Mode (`lib/auth-recovery.js`, `lib/supabase-browser.ts`, `components/ram-jyoti-app.tsx`):**
   - With `external.anonymous_users = false` in Mumbai Supabase, `ensureGuestCloudSession()` and `chant()` attempted `signInAsGuestAnonymously()` whenever online and configured, causing HTTP `422` responses during guest Jaap taps.

4. **Mobile Header Logo Truncation & Narrow-Viewport Tightness (`components/brand-logo.tsx`, `app/globals.css`):**
   - `.site-header .brand` lacked global flex shrink / overflow constraints outside `@media(max-width:370px)`, and on `375px` mobile viewports `"MAHARAJ JI"` slightly exceeded available width between the emblem and header action controls (truncating to `"MAHAR..."` during initial QA until refined).

5. **3D Mala Fallback Resilience & Loading Clarity (`components/mala-3d-experience.tsx`, `app/globals.css`):**
   - `<Mala3dCanvas>` lacked an enclosing React Error Boundary fallback to cleanly fall back to `MalaLightweightFallback` if dynamic chunk loading or runtime WebGL rendering fails.
   - Dynamic loading state had no accessible status label (`"Preparing Ram Naam Mala…"`), and `getWebglSnapshot()` passed `failIfMajorPerformanceCaveat: true`.

---

## 2. Implemented Changes

- `lib/auth-recovery.js`:
  - Added `isAnonymousAuthFlagEnabled(flag = process.env.NEXT_PUBLIC_ENABLE_ANONYMOUS_AUTH)` defaulting to `false` unless explicitly `'true'`.
- `lib/supabase-browser.ts`:
  - Added `isAnonymousAuthEnabled()` gated by `isSoftLaunchMode()` and `isAnonymousAuthFlagEnabled`.
  - Upgraded `consumeOAuthCallbackAsync()` with single-flight `inFlightOAuthConsumePromise` locking, search/hash OAuth error extraction (`error_description` / `error`), `getSession()` hydration check, and explicit `exchangeCodeForSession(authCode)` fallback.
- `components/ram-jyoti-app.tsx`:
  - Gated `ensureGuestCloudSession()` and `chant()` anonymous cloud bootstrap on `isAnonymousAuthEnabled()` to eliminate `POST /auth/v1/signup` HTTP `422` requests when Anonymous Auth is disabled.
  - Added `authError` state and `hydratingAuthCountRef` StrictMode-safe concurrency guard so `initialize()` and `subscribeToAuthEvents()` do not double-run `activateAccount`.
  - Routed OAuth callback failures (`!callbackInfo.isRecoveryHint && !callbackInfo.hasTokenHash`) to `setAuthError(...)` rather than `setRecoveryState('invalid')`, and deferred `window.history.replaceState` until after `consumeOAuthCallbackAsync()` finishes.
- `components/account-control.tsx`:
  - Added `authError` and `onClearAuthError` props; opens the modal with the error banner in Sign-in mode (`!isRecoveryInvalid`), clears cleanly on trigger click / mode switch / close / Escape, and falls back gracefully if `session.user.email` is absent (`user_metadata.full_name` or `t.signed`).
- `components/brand-logo.tsx`:
  - Set `priority={variant === 'header'}` on the header emblem `<Image>`.
- `components/mala-3d-experience.tsx`:
  - Added `Mala3dErrorBoundary` around `<Mala3dCanvas>`, accessible loading status (`role="status"` `"Preparing Ram Naam Mala…"`), and removed `failIfMajorPerformanceCaveat: true` in `getWebglSnapshot()`.
- `app/globals.css`:
  - Styled `.mala-3d-loading` / `.mala-3d-loading-ring` and added global `.site-header .brand` flex-overflow protection plus refined `@media(max-width:640px)` and `@media(max-width:370px)` typography/spacing so `"MAHARAJ JI"` and `"RAM JYOTI"` render cleanly without truncation at `375px` and desktop.
- `tests/auth-contract.test.mjs` & `tests/phase-17a-46-auth-branding-3d.test.mjs`:
  - Updated AUTH-QA-02 regex in `tests/auth-contract.test.mjs` for separated recovery vs OAuth error handling and added 5 Phase 17A.46 contract/unit tests in `tests/phase-17a-46-auth-branding-3d.test.mjs`.

**Working Tree Diff Scope:** 8 modified tracked files (`198 insertions(+), 58 deletions(-)`), 1 new test file (`tests/phase-17a-46-auth-branding-3d.test.mjs`), and this report. Zero `.env*`, secret, migration, service worker (`maharaj-ji-ram-jyoti-shell-v5`), or remote config edits.

---

## 3. Verification Results

### A. Automated Checks (Run After Final Edit)
- `npm test` (`node --test tests/*.test.mjs`): **PASS** — **126 / 126** passed, **0** failed, **0** skipped.
- `npm run typecheck` (`tsc --noEmit`): **PASS** — **0** errors.
- `npm run lint` (`eslint .`): **PASS** — **0** errors (7 pre-existing `react-hooks/set-state-in-effect` warnings in unmodified Phase 4/6/7/9 components).
- `npm run build` (`next build`): **PASS** — clean production build (`Compiled successfully in 1547ms`, static + dynamic routes built).

### B. Local Production Server Browser QA (`http://localhost:3100`)
- **Guest Initial Load, Persistence & Zero HTTP 422 (`1280x800`):** **PASS**
  - Header `<BrandLogo>` visible (`MAHARAJ JI`, `RAM JYOTI`, tagline, `/_next/image?...maharaj-ji-emblem.webp` HTTP 200), zero horizontal overflow (`width: 1265`).
  - `#jaap` 3D Mala (`data-mala-mode="3d"`, `canvas.mala-3d-canvas`) rendered, bead clicks incremented `Current Bead: 11/108 -> 12/108 -> 13/108`, persisted across reload.
  - `/auth/v1/signup` request count: **0**; HTTP `>= 400` responses: **0**; Console errors: **0**.
- **Mobile Responsive Header & 375px Brand Fit (`375x812`):** **PASS** (after second CSS fix & rebuild)
  - Initial `375px` test caught `"MAHARAJ JI"` truncating to `"MAHAR..."`. After refining `@media(max-width:640px)` sizing and rebuilding, re-verification confirmed full `"MAHARAJ JI"` and `"RAM JYOTI"` text visible alongside the `32x32` emblem, Language selector, Account, Sound, and Menu buttons with zero truncation and zero overflow (`width: 360 <= 375`).
- **OAuth Error vs Password Recovery Routing:** **PASS**
  - `?error=access_denied&error_description=User+cancelled+sign-in` opened `[role="dialog"]` in Sign-in mode showing `"User cancelled sign-in"` (not recovery-expired copy) and cleaned URL to `/`.
  - `?error=access_denied&error_code=otp_expired&type=recovery&error_description=Email+link+is+invalid+or+has+expired` opened `[role="dialog"]` showing `"Email link is invalid or has expired"` and cleaned URL to `/`.
- **Lightweight Fallback Toggle & Back to 3D (`1280x800`):** **PASS**
  - Toggled `"Lightweight"` -> `data-mala-mode="lightweight"` with visible `.mala-svg-fallback`, incremented bead counter `13/108 -> 14/108`, and switched cleanly back to `"3d"` (`canvas.mala-3d-canvas`) with 0 errors.
- **Mocked `?code=` PKCE / Live Remote Google OAuth Login in Browser:** **BLOCKED / NOT TESTED**
  - Live Google OAuth against Preview was intentionally out of scope (no commit/push/deploy authorized, and `accounts.google.com` requires user interaction).
  - Mocked browser route interception (`page.route`) could not run because `webview_browser` does not support `page.route` and Playwright is not installed in the workspace.

---

## 4. Operational Guidance for Authorized Preview / Production Release

1. **Always test Preview Google OAuth on the allowlisted branch alias:**
   - Use `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` (not immutable per-deployment `<hash>` Preview URLs) so Supabase Redirect URL validation accepts the callback back to Preview instead of falling back to `Site URL` (`main`).
2. **Next Authorized Deployment Steps (when approved by owner):**
   - Commit and push the reviewed Phase 17A.46 changes to `supabase-mumbai-integration` -> redeploy Preview -> complete one interactive Google OAuth sign-in check on the stable Preview branch alias to verify authenticated Account modal (`Signed in`, email, `Sign out`), `<BrandLogo>`, and 3D Mala end-to-end on Vercel Preview.

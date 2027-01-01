# Phase 17A.47 — Auth, Branding & 3D Mala Preview Release Report

**Status:** `PASS`  
**Date:** 2026-12-25  
**Repository:** `F:\maharaj-ji-ram-jyoti` (`https://github.com/dhairya1993/maharaj-ji-ram-jyoti.git`)  
**Branch:** `supabase-mumbai-integration`  
**Starting Baseline SHA:** `23d06620a757db3454f8e194b95c52be0564f674`  
**New Commit SHA:** `f229cae811e3539c8e8bcd82a28bd9ba90ed2525`  
**Vercel Project:** `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`)  
**Stable Preview URL:** `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`  

---

## 1. Phase 1 — Pre-Release Audit (`PASS`)

- Verified active branch `supabase-mumbai-integration` aligned with baseline commit `23d06620a757db3454f8e194b95c52be0564f674` and `origin/main` unchanged at `15fafa0fbe040c65272024069e30b90960ccf16b`.
- Audited complete `git diff` across all 8 modified tracked files plus untracked `tests/phase-17a-46-auth-branding-3d.test.mjs` and `docs/PHASE_17A_46_AUTH_BRANDING_3D_MALA_FIX_REPORT.md`:
  - `lib/auth-recovery.js` — `isAnonymousAuthFlagEnabled` (`false` unless `'true'`).
  - `lib/supabase-browser.ts` — `isAnonymousAuthEnabled()` and single-flight PKCE `consumeOAuthCallbackAsync()` with `inFlightOAuthConsumePromise`, search/hash error extraction, `getSession()`, and explicit `exchangeCodeForSession(authCode)`.
  - `components/ram-jyoti-app.tsx` — `isAnonymousAuthEnabled()` gating on `ensureGuestCloudSession()` and `chant()` (stopping `POST /auth/v1/signup` HTTP `422`), `hydratingAuthCountRef` StrictMode concurrency guard, separated `authError` vs recovery error routing, deferred `window.history.replaceState` until after `consumeOAuthCallbackAsync()`.
  - `components/account-control.tsx` — `authError` / `onClearAuthError` Sign-in modal handling without switching into Forgot Password mode, `.auth-user` metadata/label fallback, and `t.signedFooter` preservation.
  - `components/brand-logo.tsx` — `priority={variant === 'header'}` on header emblem `<Image>`.
  - `components/mala-3d-experience.tsx` — `Mala3dErrorBoundary` fallback wrapper, `"Preparing Ram Naam Mala…"` status indicator, and safe WebGL detection (`failIfMajorPerformanceCaveat` removed).
  - `app/globals.css` — loading ring styles, `.site-header .brand` flex-overflow guard, and mobile `@media(max-width:640px)` / `@media(max-width:370px)` typography refinements.
  - `tests/auth-contract.test.mjs` & `tests/phase-17a-46-auth-branding-3d.test.mjs` — updated AUTH-QA-02 contract assertion and added 5 Phase 17A.46 regression tests.
  - `docs/PHASE_17A_46_AUTH_BRANDING_3D_MALA_FIX_REPORT.md` — preserved and included per authorization.
- Staged diff scan (`STAGED_SECRET_SCAN_CLEAN`) confirmed zero secrets, tokens, OAuth codes, `.env*`, service worker cache modifications, or unrelated files staged; all prior untracked phase reports (`PHASE_17A_31D` through `PHASE_17A_45`) remained preserved untouched.

---

## 2. Phase 2 — Security & Regression Verification (`PASS`)

- `npm test` (`node --test tests/*.test.mjs`): **PASS** — **126 / 126** tests passed, **0** failed, **0** skipped.
- `npm run typecheck` (`tsc --noEmit`): **PASS** — **0** errors.
- `npm run lint` (`eslint .`): **PASS** — **0** errors (`7` pre-existing `react-hooks/set-state-in-effect` warnings in unrelated Phase 4/6/7/9 components).
- `npm run build` (`next build` Next.js 16.5.1 Turbopack): **PASS** — clean production build across all `6/6` routes (`Compiled successfully in 9.5s`).

---

## 3. Phase 3 & Phase 4 — Git Commit & Remote Push Verification (`PASS`)

- **Commit SHA:** `f229cae811e3539c8e8bcd82a28bd9ba90ed2525`
- **Commit Message:** `fix: stabilize oauth session and restore branding and mala`
- **Diff Summary:** `10 files changed, 359 insertions(+), 58 deletions(-)`
- **Exact Committed Files (`10`):**
  1. `app/globals.css`
  2. `components/account-control.tsx`
  3. `components/brand-logo.tsx`
  4. `components/mala-3d-experience.tsx`
  5. `components/ram-jyoti-app.tsx`
  6. `docs/PHASE_17A_46_AUTH_BRANDING_3D_MALA_FIX_REPORT.md`
  7. `lib/auth-recovery.js`
  8. `lib/supabase-browser.ts`
  9. `tests/auth-contract.test.mjs`
  10. `tests/phase-17a-46-auth-branding-3d.test.mjs`
- **Remote Fast-Forward Push:** `git push origin HEAD:refs/heads/supabase-mumbai-integration` -> `23d0662..f229cae  HEAD -> supabase-mumbai-integration` (no force push).
- **Remote Ref Verification (`git ls-remote origin`):**
  - `refs/heads/supabase-mumbai-integration`: `f229cae811e3539c8e8bcd82a28bd9ba90ed2525`
  - `refs/heads/main`: `15fafa0fbe040c65272024069e30b90960ccf16b` (unchanged)

---

## 4. Phase 5 & Phase 6 — Vercel Preview & Post-Deployment Read-Only Checks (`PASS`)

### Vercel Preview Deployment Metadata
| Property | Verified Value |
| --- | --- |
| **Project** | `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`) |
| **Production Branch Setting** | `main` |
| **Deployment ID** | `dpl_5umZGN7sdyh8jQZoKQFE9FH2Ydy7` |
| **Target / Status** | `preview` / **`● Ready`** (`readyState: "READY"`, build duration `19s`) |
| **Git Commit SHA & Ref** | `f229cae811e3539c8e8bcd82a28bd9ba90ed2525` on `supabase-mumbai-integration` (`dhairya1993/maharaj-ji-ram-jyoti`) |
| **Immutable Preview URL** | `https://maharaj-ji-ram-jyoti-heoj54ldx-dhairyaparekhofficial.vercel.app` |
| **Stable Branch Alias** | `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` |
| **Deployment Protection** | `ssoProtection: { "deploymentType": "all_except_custom_domains" }` (preserved untouched) |

### Production Deployment Unchanged Confirmation
- Verified active Production deployment remains `dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA` (`target: "production"`, created `Sun Dec 13 2026`, `maharaj-ji-ram-jyoti.vercel.app` / `maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app` / `maharaj-ji-ram-jyoti-git-main-dhairyaparekhofficial.vercel.app`). Zero merges, promotions, or Production environment edits occurred.

### Supabase Mumbai Auth Settings Verification (`tbxnnhmkwtohcxlwhzza`)
Queried live read-only `GET https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/settings`:
- `external.google`: **`true`** (`PASS`)
- `external.anonymous_users`: **`false`** (`PASS`)
- `mailer_autoconfirm`: **`false`** (`PASS`)
- `external.email`: **`true`** (`PASS`)
- `disable_signup`: **`false`** (`PASS`)

---

## 5. Completion & Stop Compliance

- All authorized steps (Phase 1 audit, Phase 2 validation, Phase 3 commit, Phase 4 push, Phase 5 Preview deployment verification, and Phase 6 read-only checks) completed with **PASS**.
- Interactive Google OAuth login was NOT started per Phase 17A.47 instructions and should be executed as the next separate interactive step on `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`.

# Phase 17A.31B — Local-Only Auth UI & Git Hygiene Remediation Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration`  
**HEAD:** `921571fa420180162d7b5baabd4b8b0b19e4a954`  
**Date:** 2026-12-24  
**Scope:** Authorized local source code, `.env.example`, `.gitignore`, tests, and local validation only. Zero `git add`/staging, zero commits/pushes/merges, zero Vercel changes, zero Supabase changes, and zero secret disclosures.

---

## 1. Exact Files Changed & Added in Phase 17A.31B

### Modified Files (`6` touched in this phase)
1. [lib/auth-recovery.js](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js) — Added `isEmailAuthFlagEnabled(flag = process.env.NEXT_PUBLIC_ENABLE_EMAIL_AUTH)` returning `true` only when trimmed string matches exact `'true'` (defaults to `false` when unset, empty, `'false'`, or any non-`'true'` value).
2. [lib/supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) — Imported `isEmailAuthFlagEnabled` and exported `isEmailAuthEnabled()` (respects `isSoftLaunchMode()` and runs independently of `isGoogleOAuthEnabled()`).
3. [components/account-control.tsx](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx) — Wired `emailAuthEnabled = isEmailAuthEnabled()`:
   - Hides the Email+Password `<form>`, `OR` divider, `Create account` switch, and `Forgot password?` button unless `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=true`.
   - Preserves existing Google OAuth (`googleOAuthEnabled`) button + `onBeforeAuthSwitch` Guest transfer capture independently, and preserves all existing Email Auth + Password Recovery implementations intact behind the flag.
   - Prevents Turnstile script injection or `submit()` execution when `emailAuthEnabled === false`.
   - Updates `focusModalControl` fallback to focus `button.auth-google:not(:disabled)` when Email inputs are hidden, and shows a calm trilingual fallback notice (`t.emailDisabledNote`) if both Email Auth and Google OAuth are disabled while Supabase is configured.
4. [.env.example](file:///f:/maharaj-ji-ram-jyoti/.env.example) — Added `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false` with concise documentation (no secrets).
5. [.gitignore](file:///f:/maharaj-ji-ram-jyoti/.gitignore) — Preserved all existing ignore rules and appended defensive exclusions:
   - `*.mrjbkup`
   - `*.mrjbkup.sha256`
   - `*.dump`
   - `*.age`
   - `scratch/`

### New Files Added in Phase 17A.31B (`2`)
6. [tests/phase-17a-31b-auth-hygiene.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/phase-17a-31b-auth-hygiene.test.mjs) — `4` targeted tests verifying `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, Google OAuth independence, Guest Jaap + Guest-to-Google transfer options, and `.gitignore` coverage.
7. [docs/PHASE_17A_31B_LOCAL_REMEDIATION_REPORT.md](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_31B_LOCAL_REMEDIATION_REPORT.md) — This report.

---

## 2. Feature-Flag Implementation & Regression Check Details

- **Default Behavior (`NEXT_PUBLIC_ENABLE_EMAIL_AUTH` unset/empty/`'false'`):**
  - `isEmailAuthFlagEnabled(...)` evaluates to `false`.
  - Email Sign-In, Email Signup (`Create account`), `Forgot password?`, and `OR` divider remain hidden from users so public visitors never encounter built-in SMTP delivery failures (`email_address_not_authorized`).
  - Google OAuth (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`), Guest Jaap (`localStorage` + `108` Mala / Digital Jyoti), `onBeforeAuthSwitch` snapshot capture, and Guest-to-Google Transfer Conflict Modal (`merge` / `keep_account` / `later`) remain completely intact.
- **Explicit Enablement (`NEXT_PUBLIC_ENABLE_EMAIL_AUTH=true`):**
  - All existing Email+Password login, signup (`emailRedirectTo`), forgot password (`resetPasswordForEmail`), password toggles, validation, and recovery flows become active seamlessly with zero code deletion.
- **`.gitignore` Tracked-File Check:** Ran `git ls-files -i -c --exclude-standard` after updating `.gitignore` -> output **`NONE`** (zero existing tracked files affected, nothing untracked or deleted).

---

## 3. Validation Results (Post-Final Edit)

| Command | Scope | Result | Observed Details |
| :--- | :--- | :--- | :--- |
| `npm test` | `node --test tests/*.test.mjs` | **PASS (`114/114`)** | `114` passed, `0` failed, `0` cancelled, `0` skipped (~3.41s). Includes all `4` new Phase 17A.31B tests + all `110` prior tests. |
| `npm run typecheck` | `tsc --noEmit` | **PASS** | `0` TypeScript errors. |
| `npm run lint` | `eslint .` | **PASS** | `0` errors, **`7`** pre-existing `react-hooks/set-state-in-effect` warnings (`0` warnings in Phase 17A.31B modified files). |
| `npm run build` | `next build` (Next.js `16.5.1`) | **PASS** | Clean production build across `/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml`. |

---

## 4. Before & After Git State

### Before Phase 17A.31B
- **Branch / HEAD:** `supabase-mumbai-integration` at `921571fa420180162d7b5baabd4b8b0b19e4a954`
- **`git status --short`:** `16` modified tracked files (`527 insertions(+), 63 deletions(-)`) + `20` untracked files
- **`git diff --cached --stat`:** **`NONE`**

### After Phase 17A.31B Code Edits (Validated Before Creating This Report)
- **Branch / HEAD:** `supabase-mumbai-integration` at `921571fa420180162d7b5baabd4b8b0b19e4a954` *(unchanged)*
- **`git status --short`:** `17` modified tracked files (`+.gitignore`) + `21` untracked files (`+tests/phase-17a-31b-auth-hygiene.test.mjs`, then `+docs/PHASE_17A_31B_LOCAL_REMEDIATION_REPORT.md` = `22` untracked)
- **`git diff --stat`:** `17 files changed, 618 insertions(+), 119 deletions(-)`
- **`git diff --cached --stat`:** **`NONE`** *(strictly untouched — zero `git add` or staging executed)*
- **Tracked files matching `.gitignore` (`git ls-files -i -c --exclude-standard`):** **`NONE`**
- **Environment / Secret Check:** `.env.local` untouched and ignored by `.gitignore`; `.env.example` contains placeholders only; zero accidental Production env changes or secret additions.

---

## 5. Remaining Risks & Next Approval Required

- **Git Commit & Branch Push (`Stage B`) Still Pending:** Local changes are tested and clean on `supabase-mumbai-integration`, awaiting explicit Stage B authorization to stage cleanly (`Commit 1` core RC + migration `20261222181500` + tests, `Commit 2` docs) and push `origin/supabase-mumbai-integration` (without touching `main`).
- **Vercel Preview & Supabase Google OAuth (`Stages C–E`):** Vercel Preview (`1ya5f6zbd`) remains behind Vercel Login + Soft Launch, Mumbai `external.google` remains `false`, and Cloud E2E Preview QA awaits Stage B/C/D/E authorizations.

### Exact Approval Required Next (Stage B)
> *"I approve Stage B: commit the reviewed Phase 17A.31B release candidate changes (source, `.env.example`, `.gitignore`, migration `20261222181500`, tests, and docs) onto branch `supabase-mumbai-integration` and push to `origin/supabase-mumbai-integration` (do not touch `main`)."*

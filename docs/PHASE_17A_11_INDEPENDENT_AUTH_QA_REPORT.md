# PHASE 17A.11 — INDEPENDENT AUTHENTICATION QA & ACCESSIBILITY AUDIT REPORT
## Maharaj Ji Ram Jyoti (`v1.0.0-rc.1`)

**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration`  
**Base HEAD:** `688ba929c7461926d6e2bc64f67ab88911f7d53e` *(with Phase 17A.10 local uncommitted UX edits preserved untouched)*  
**Audit Scope:** Strict read-only code review, local browser-level Auth UX & responsive QA, Soft Launch (`NEXT_PUBLIC_SOFT_LAUNCH=true`) browser regression verification, and full build/test verification. Zero source edits performed during this phase.

---

## 1. Executive Summary

An independent review and real Chromium browser QA of the Phase 17A.10 authentication UX polish confirmed:

- **PASS on Core Controls, Form Submit, Validation, Toggle, Focus Trap & Soft-Launch Isolation:** Password visibility toggles default cleanly to `type="password"` with `Eye`/`EyeOff` and `aria-pressed`, never submit the form, reset on mode switches/close, and localize placeholders across `en`/`hi`/`gu`; native `<form onSubmit>` + Enter-key submit works across Login/Signup/Forgot modes; invalid inputs fail client validation with `role="status"` announcements and `0` Auth requests to `supabase.co`; `Tab`/`Shift+Tab` wraps cleanly inside `.auth-dialog`; `Escape` closes and restores focus to `.account-trigger`; viewports `320px`, `334px`, `375px`, and `1440px` show `0px` horizontal overflow; and `NEXT_PUBLIC_SOFT_LAUNCH=true` cleanly disables auth UI & makes `0` Supabase requests.
- **2 Real UX/Focus Defects Identified (`MEDIUM-01`, `MEDIUM-02` — Not Fixed During Audit):**
  1. Initial focus when opening the modal lands on `.auth-close` (first DOM match in comma-separated `querySelector('input..., button.auth-close')`) instead of `#auth-email`.
  2. When auto-opened from an expired recovery link (`?error=access_denied&error_code=otp_expired...`), clicking `"Back to sign in"` closes the modal instead of switching to `"Sign in"` mode because `open` is still `false` when `onClearRecovery()` clears `isRecoveryInvalid`.
- **BLOCKED Live Auth Flows:** Live Supabase `signInWithPassword`, `signUp` email confirmation, `resetPasswordForEmail` delivery, and authenticated `Set a new password` mismatch DOM flow (`isRecoveryReady` requires `session !== null`) remain **BLOCKED** pending isolated non-owner staging QA accounts.

**Overall Audit Verdict:** **`FAIL`** *(for immediate Full Cloud launch without fixing `MEDIUM-01`/`MEDIUM-02` UX defects and clearing live Auth QA)* / **`PASS`** on Soft-Launch isolation, security boundaries, zero console errors, responsive fit, and `84/84` automated checks.

---

## 2. Independent Code Review Findings ([`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js), [`app/globals.css`](file:///f:/maharaj-ji-ram-jyoti/app/globals.css), [`tests/auth-contract.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/auth-contract.test.mjs))

| Check / Finding ID | Severity | Status | Evidence & Details |
| :--- | :--- | :--- | :--- |
| **`AUTH-QA-01`** (Initial modal focus target) | **MEDIUM** | **FAIL** | [`components/account-control.tsx:245`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L245) uses `dialog.querySelector('input:not(:disabled), button.auth-submit:not(:disabled), button.auth-close')`. Because `.auth-close` precedes `#auth-email` in DOM order, `querySelector` selects `button.auth-close` instead of `#auth-email`. **Fix:** Query `'input:not(:disabled)'` first, falling back to `'button.auth-submit:not(:disabled)'`, then `'button.auth-close'`. |
| **`AUTH-QA-02`** (Invalid recovery `"Back to sign in"` closes modal) | **MEDIUM** | **FAIL** | [`components/account-control.tsx:204-205,228-230`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L204-L205): When opened via invalid callback URL, `open` is `false` while `isRecoveryInvalid` is `true`. Clicking `"Back to sign in"` calls `switchAuthMode('in')` -> `onClearRecovery?.()`, flipping `isOpen` to `false` instead of transitioning to the Sign In form. **Fix:** Call `setOpen(true)` inside `switchAuthMode` when `recoveryState !== 'none'`. |
| **`AUTH-QA-03`** (Duplicate submission guard) | **LOW** | **WARN** | [`components/account-control.tsx:283,326`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L283): `submit()` and `submitRecoveryPassword()` rely only on `<button disabled={busy}>` without an explicit early `if (busy) return;` guard inside the async handler. **Fix:** Add `if (busy) return;` at the top of both handlers. |
| **`AUTH-QA-04`** (Nested `<button>` inside `<label>` & `aria-invalid` specificity) | **LOW** | **WARN** | [`components/account-control.tsx:146-171,452`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L146-L171): `PasswordField` nests `<button type="button">` inside `<label htmlFor={id}>` (clean HTML places `label` strictly on the text wrapper) and marks `#auth-password` `aria-invalid` whenever `isErrorBanner && password.length < 8`, even when only an email validation error was shown. |
| **Password toggle & state cleanup** | — | **PASS** | `showPassword`, `showNewPassword`, `showConfirmPassword` default to `false` (`type="password"`), reset via `resetSensitiveFields()` on close, Escape, mode switch, login/signup completion, and password update. Zero `localStorage` or `console.*` references in `account-control.tsx`. |
| **Form submission & credential validation** | — | **PASS** | `<form className="auth-form" onSubmit={...} noValidate>` + `type="submit"` handles click & Enter submission cleanly; [`validateAuthCredentials`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js#L58-L69) and `validateRecoveryPassword` enforce email format and `>= 8` char passwords. |
| **Google OAuth & Soft-Launch guards** | — | **PASS** | `isGoogleOAuthEnabled()` returns `false` when `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH !== 'true'`; `isSoftLaunchMode()` hides all auth controls cleanly. |

---

## 3. Section 2 — Browser-Level QA (Normal Mode `http://localhost:3000`)

Executed in isolated Chromium via browser subagent against `http://localhost:3000` built in normal mode (synthetic invalid inputs only; `0` Auth requests sent to `supabase.co`; `0` console/page errors observed):

| Test Scenario | Status | Observed Browser Evidence |
| :--- | :--- | :--- |
| **Open & close login modal (`1440x900`)** | **PASS** | HTTP `200`, `0` console/page errors; `.account-trigger` opens `.auth-dialog` (`role="dialog"`, `aria-modal="true"`, `aria-labelledby="auth-title"`). |
| **Modal initial focus** | **FAIL** (`AUTH-QA-01`) | `document.activeElement` landed on `button.auth-close` instead of `#auth-email`. |
| **Localized placeholders (`en` / `hi` / `gu`)** | **PASS** | Verified `#auth-email` / `#auth-password` placeholders: `en` (`"you@example.com"` / `"At least 8 characters"`), `hi` (`"naam@example.com"` / `"कम से कम 8 अक्षर"`), `gu` (`"naam@example.com"` / `"ઓછામાં ઓછા 8 અક્ષરો"`). |
| **Show / hide password toggle** | **PASS** | Default `type="password"`, `aria-pressed="false"`; 1st click -> `type="text"`, `aria-pressed="true"`; 2nd click -> `type="password"`, `aria-pressed="false"`; `0` form submits / `0` auth requests. |
| **Button submit & Enter-key validation (`empty` / `bad-email` / `<8` chars)** | **PASS** | Button submit (empty email) -> `"Please enter your email address."`; `Enter` (`bad-email`) -> `"Please enter a valid email address."`; `Enter` (`short`) -> `"Password must be at least 8 characters."`; `0` requests to `supabase.co/auth`. |
| **Switch Login -> Create account -> Forgot password -> Back to sign in** | **PASS** | `#auth-title` updated correctly, `#auth-password` cleared (placeholder restored) and reset to `type="password"` (`aria-pressed="false"`), Forgot password hid `#auth-password`. |
| **Tab / Shift+Tab focus trap & Escape focus restoration** | **PASS** | Tab wrapped cleanly across modal controls back to `.auth-close`; `Shift+Tab` wrapped cleanly from `.auth-close` to last switch button; `Escape` closed modal and restored focus to `.account-trigger`. |
| **Invalid recovery URL banner & URL cleanup** | **PASS (Partial)** / **FAIL (`AUTH-QA-02`)** | Navigating to `/?error=access_denied&error_code=otp_expired&error_description=...` opened modal automatically with error banner and cleared `window.location.search` to `""`; however clicking `"Back to sign in"` closed the modal (`AUTH-QA-02`). |
| **Authenticated Password Recovery (`Set a new password` / mismatch)** | **BLOCKED** | Requires an active `PASSWORD_RECOVERY` `session` from Supabase; covered by `validateRecoveryPassword` unit tests (`auth-contract.test.mjs`). |
| **Live Email Login / Signup / Inbox Reset** | **BLOCKED** | Deferred per safety rules (`0` test accounts created; owner account untouched). |
| **Responsive fit (`320px`, `334px`, `375px`, `1440px` modal open)** | **PASS** | Modal `.auth-dialog` fit cleanly inside every viewport (`width: 269/283/324/430px`, `left=18`, `right <= viewportWidth`, `html/body/main` width `<= viewportWidth`). Verified visually in host screenshot [`final_step_24.png`](file:///C:/Users/Dhairya/.gemini/antigravity/brain/d77a2824-6c39-43bb-a1ba-f252730b0b77/browser_evidence/27f04bd1-8edd-4a22-b071-89fa118e1e64/final_step_24.png). |

*(Screenshot Evidence — `320px` Sign-In Modal):*

![320px Sign-In Modal](file:///C:/Users/Dhairya/.gemini/antigravity/brain/d77a2824-6c39-43bb-a1ba-f252730b0b77/browser_evidence/27f04bd1-8edd-4a22-b071-89fa118e1e64/final_step_24.png)

---

## 4. Section 3 — Soft-Launch Regression (`http://localhost:3001`, `NEXT_PUBLIC_SOFT_LAUNCH=true`)

Verified cleanly in isolated Chromium against `http://localhost:3001`:

| Check | Status | Observed Evidence |
| :--- | :--- | :--- |
| **Account Modal Isolation** | **PASS** | Opening `.account-trigger` showed `.auth-setup` Hindi soft-launch notice; `#auth-email`, `#auth-password`, `.auth-submit`, and Google OAuth had `count === 0`; `Escape` closed cleanly. |
| **Zero Supabase Initialization / Requests** | **PASS** | `21` total network requests across session, **`0`** requests to `supabase.co`, `0` console/page errors. |
| **Health Endpoint (`/api/health`)** | **PASS** | Returned `{"status":"ok","service":"maharaj-ji-ram-jyoti","application":"healthy","supabase":{"configured":false,"reachable":false,"authAvailable":false,"schemaReady":false,"schemaStatus":"not_configured"}}`. |
| **Local Devotional Features** | **PASS** | `.chant-button` incremented Jaap `0 -> 1`; Digital Jyoti, Expanded Bhakti Library (`9` mantras + search filter), and Personal Backup (`आपकी सेवा, आपका डेटा`) remained active. |

---

## 5. Section 4 & 5 — Accessibility, Security & Automated Validation

- **Security & Privacy Audit (`PASS`):** Zero `localStorage` usage (`eval`/sandbox note: verified statically across `account-control.tsx`), zero `console.*` password logging, default `type="password"` masking, non-submit `type="button"` toggle, non-enumerating Forgot Password notice, and sanitized Supabase errors via `toSafeUserError`.
- **Automated Verification Commands (Post-Audit Normal Mode):**
  - `npm test`: **PASS** (`84` passed, `0` failed, `0` skipped)
  - `npm run typecheck`: **PASS** (`0` errors)
  - `npm run lint`: **PASS** (`0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings)
  - `npm run build` (Next.js `16.5.1` Turbopack): **PASS** (`/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml`)

---

## 6. Remaining Blockers & Recommended Next Fix

1. **Fix `AUTH-QA-01` & `AUTH-QA-02` (Plus optional `AUTH-QA-03` / `AUTH-QA-04`) Locally:** Fix initial input focus priority (`dialog.querySelector('input:not(:disabled)')`) and preserve `open = true` when switching from invalid recovery view back to `"Sign in"`.
2. **Full Cloud Production Blockers (Unchanged):** Supabase staging slot & Mumbai migration `20261218201500` parity, live disposable-inbox Email Confirmation & Recovery (`Set a new password` mismatch/update) verification, Vercel `Production` env alignment (`NEXT_PUBLIC_SOFT_LAUNCH=false`, Mumbai `tbxnnhmkwtohcxlwhzza`, confirmed `NEXT_PUBLIC_SITE_URL`), real-device HTTPS PWA QA, and approved Git/Vercel promotion.

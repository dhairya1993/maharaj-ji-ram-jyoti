# Phase 17A.14 — Supabase Auth Configuration Verification Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch / HEAD:** `supabase-mumbai-integration` (`688ba929c7461926d6e2bc64f67ab88911f7d53e`)  
**Target Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`, `ACTIVE_HEALTHY`, org `hrfdeevkmndzlmdwkhte` / `tier_free`)  
**Canonical Production URL:** `https://maharaj-ji-ram-jyoti.vercel.app`  
**Audit Scope:** Strictly read-only (`0` Dashboard edits, `0` SMTP changes, `0` Auth users created/deleted/modified, `0` owner data accessed, `0` migrations/Vercel/Git mutations)

---

## Executive Summary & Read-Only Access Boundary

Read-only verification combined:
1. Live `GET https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/settings` (`Cache-Control: no-store`).
2. `supabase_mcp` read-only tools (`get_advisors`, `get_issues`, `get_organization`, `get_project`, `search_docs`).
3. Local environment key-presence check (`HAS_SUPABASE_ACCESS_TOKEN=False`; `NEXT_PUBLIC_SUPABASE_URL=https://tbxnnhmkwtohcxlwhzza.supabase.co`; `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` present in `.env.local` without printing secret values).
4. Static inspection of application Auth routes/callbacks ([`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts), [`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js), [`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx), [`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx), [`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js), and `app/` directory).

Because `SUPABASE_ACCESS_TOKEN` is absent (`False`), `supabase_mcp` exposes no Auth Dashboard config reader, and Chrome DevTools / authenticated Dashboard browser session is unavailable in this read-only run, Dashboard-only fields (`Site URL`, `Redirect URLs`, `password_min_length`, `CAPTCHA` toggle, and `SMTP` provider settings) are explicitly marked **NOT VERIFIED** rather than guessed.

---

## 1. Supabase Authentication → URL Configuration

| Check | Status | Observed Configuration & Evidence | Production Impact | Recommended Next Action |
| :--- | :--- | :--- | :--- | :--- |
| **Site URL** | **NOT VERIFIED** | Not returned by `/auth/v1/settings` or `supabase_mcp` (`HAS_SUPABASE_ACCESS_TOKEN=False`). App-side [`signUpWithEmail`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L179-L185) calls `client.auth.signUp({ email, password })` without `emailRedirectTo`, so Supabase relies directly on **Site URL**. | If **Site URL** remains the default `http://localhost:3000` (or any non-production origin), users clicking signup confirmation links in Production will redirect to localhost or an unintended host. | Inspect **Authentication → URL Configuration → Site URL** in Dashboard for `tbxnnhmkwtohcxlwhzza` and set it to `https://maharaj-ji-ram-jyoti.vercel.app` upon approval. |
| **Redirect URLs (Allowlist)** | **NOT VERIFIED** | `uri_allow_list` is not returned by `/auth/v1/settings` or `supabase_mcp`. [`requestPasswordReset`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L200-L207) passes `redirectTo: ${window.location.origin}${window.location.pathname}` (`https://maharaj-ji-ram-jyoti.vercel.app/`). | If `https://maharaj-ji-ram-jyoti.vercel.app/**` (or exact `/`) is not allowlisted under **Redirect URLs**, Supabase discards `redirectTo` and falls back to **Site URL**, breaking origin-specific recovery links (or Preview QA redirects). | Inspect **Authentication → URL Configuration → Redirect URLs** and add `https://maharaj-ji-ram-jyoti.vercel.app/**` (plus staging/local URLs only as authorized). |
| **Canonical URL & Recovery Callback Compatibility (App Code)** | **PASS** *(contingent on Dashboard URL config)* | `app/` contains `/`, `/offline`, `/api/health`, `/robots.txt`, `/sitemap.xml`, `/not-found`, error boundaries, and **no** `/auth/callback` or `/auth/confirm` route. Client uses `flowType: 'pkce'` + `detectSessionInUrl: true` ([`lib/supabase-browser.ts:158-164`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L158-L164)), [`parseAuthCallbackState`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js#L8-L33), `PASSWORD_RECOVERY` listener ([`ram-jyoti-app.tsx:109-120`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L109-L120)), and `window.history.replaceState` URL scrubbing. | Compatible with Supabase default `{{ .ConfirmationURL }}` email templates redirecting to `/`. Note: if email templates were ever switched to custom `{{ .SiteURL }}/auth/confirm?token_hash=...`, client code has no `/auth/confirm` or `verifyOtp()` handler. | Keep default `{{ .ConfirmationURL }}` templates (or verify templates in Dashboard) and keep `Site URL` aligned with `https://maharaj-ji-ram-jyoti.vercel.app`. |

---

## 2. Authentication → Providers

| Check | Status | Observed Configuration & Evidence | Production Impact | Recommended Next Action |
| :--- | :--- | :--- | :--- | :--- |
| **Email Provider Enabled** | **PASS** | Live `GET /auth/v1/settings`: `"external": { ..., "email": true }`, `"disable_signup": false`. | Email + password login and new account signup are active on `tbxnnhmkwtohcxlwhzza`. | None required (preserve setting). |
| **Email Confirmation Requirement** | **PASS** | Live `GET /auth/v1/settings`: `"mailer_autoconfirm": false`. | Unverified signups cannot obtain an active session; `signUpWithEmail` returns `confirmationRequired: true` and UI shows `t.confirm`. | Keep `mailer_autoconfirm = false` for production security; pair with viable public SMTP delivery before launch. |
| **Google OAuth Disabled State** | **PASS** | Live `GET /auth/v1/settings`: `"external": { ..., "google": false }`. App-side [`isGoogleOAuthEnabled()`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L150-L153) defaults to `false` unless `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === 'true'`. | Google OAuth button stays hidden in [`AccountControl`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L224) and provider requests cannot succeed accidentally. | Keep disabled unless Google OAuth client credentials and UI flag are intentionally enabled later. |
| **Other Providers (Phone / SAML / Passkeys / Anonymous)** | **PASS** | Live `GET /auth/v1/settings`: `"anonymous_users": false`, `"phone": false`, `"saml_enabled": false`, `"passkeys_enabled": false`. | Attack surface remains limited to Email + Password authentication. | Preserve disabled state. |

---

## 3. Authentication → Security

| Check | Status | Observed Configuration & Evidence | Production Impact | Recommended Next Action |
| :--- | :--- | :--- | :--- | :--- |
| **CAPTCHA Status** | **NOT VERIFIED** | Not exposed by `/auth/v1/settings` or `supabase_mcp`. App-side [`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts) passes **no** `captchaToken` to `signUp`, `signInWithPassword`, or `resetPasswordForEmail`, and [`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js#L24-L28) restricts `script-src`/`connect-src` without hCaptcha/Turnstile domains. | If CAPTCHA is enabled in Dashboard, all signups/logins/resets will fail in the UI. If disabled, public endpoints rely solely on Supabase Auth rate limits (and risk bot signup abuse on custom SMTP). | Inspect **Authentication → Bot and Abuse Protection (CAPTCHA)** in Dashboard; keep UI + CSP aligned (add Turnstile/hCaptcha UI + CSP directives before enabling CAPTCHA). |
| **Minimum Password Length & Password Policy** | **NOT VERIFIED** *(Client `>= 8`: **PASS**)* | Client enforces `minLength={8}` in [`account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx#L158) and `length < 8` in [`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js#L43-L68). Remote `password_min_length` and complexity rules are not exposed by `/auth/v1/settings` or `supabase_mcp`. | Client-only validation can be bypassed via direct HTTP calls to `/auth/v1/signup` or `/auth/v1/user` unless Supabase server policy also enforces `>= 8` characters. | Inspect **Authentication → Providers → Email / Password Settings** in Dashboard and confirm server minimum password length is `>= 8`. |
| **Leaked Password Protection (HIBP)** | **ACCEPTED RISK** | `supabase_mcp` `get_advisors` (`security`) & `get_issues`: **`auth_leaked_password_protection`** warning (`"Leaked password protection is currently disabled"`). Project org `hrfdeevkmndzlmdwkhte` is on **`tier_free`** (`get_organization`). | Compromised passwords known to HaveIBeenPwned.org are not blocked server-side; feature requires a **Supabase Pro** or higher plan. | Accept risk on `₹0` Free tier (already logged in Phase 17A.13), or upgrade org to Supabase Pro (`$25/mo`) if HIBP enforcement is required. |

---

## 4. Authentication → SMTP & Public Email Delivery

| Check | Status | Observed Configuration & Evidence | Production Impact | Recommended Next Action |
| :--- | :--- | :--- | :--- | :--- |
| **Current SMTP Provider** | **NOT VERIFIED** | `/auth/v1/settings` and `supabase_mcp` do not expose `smtp_host`, `smtp_admin_email`, or whether Custom SMTP is toggled on (`HAS_SUPABASE_ACCESS_TOKEN=False`). | Cannot confirm via read-only API whether `tbxnnhmkwtohcxlwhzza` still uses Supabase's built-in email service or a custom SMTP server. | Inspect **Authentication → Emails → SMTP Settings** in Supabase Dashboard. |
| **Public-Recipient Delivery Limitations** | **BLOCKED / FAIL (if built-in)** | Per official Supabase documentation ([Testing Auth Flows](https://supabase.com/docs/guides/auth/testing-auth-flows), [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)): Supabase's built-in email service **only delivers to organization team member emails** (`email_address_not_authorized` for public signups), enforces a strict project-wide hourly cap, and has no delivery SLA. | Any non-team devotee trying to register (`mailer_autoconfirm = false`) or reset a forgotten password (`resetPasswordForEmail`) will fail to receive emails on built-in SMTP. | Configure **Custom SMTP** (e.g., Resend, Brevo, AWS SES, ZeptoMail) or a **Send Email Auth Hook** with a verified sender identity before opening public cloud Auth. |
| **Signup Confirmation & Recovery Delivery Requirements** | **BLOCKED** | Active flow requires external delivery for both `signUp` confirmation links (`mailer_autoconfirm = false`) and `resetPasswordForEmail` links, plus SPF/DKIM/DMARC alignment and **link tracking disabled** on the SMTP provider (Supabase docs note link tracking corrupts single-use OTP/confirmation links). | Even with Custom SMTP enabled, link-tracking rewrites or enterprise email pre-scanners can consume single-use tokens prematurely, causing `recoveryInvalid` errors. | Disable click/link tracking in the chosen SMTP provider, configure DNS SPF/DKIM/DMARC on a verified sending domain, and adjust Auth email rate limits from the initial `30/hr` default as needed. |
| **Is Public Email Delivery Currently Viable?** | **NO (`NOT VERIFIED` / `BLOCKED`)** | Custom SMTP status is **NOT VERIFIED** in Dashboard, no verified custom sending domain is configured for `.vercel.app` (which cannot host custom MX/TXT records), and zero live disposable-inbox signup/recovery tests have run against `tbxnnhmkwtohcxlwhzza`. | **Public email Auth is NOT ready for production devotees today.** | Confirm SMTP status in Dashboard, decide sending-domain / Custom SMTP provider strategy, and execute disposable-inbox signup + recovery QA on Staging before Production go-live. |

---

## 5. Application Callbacks, Routes & Security Header Alignment

| Code / Route Component | Status | Observed Implementation | Auth Compatibility Assessment |
| :--- | :--- | :--- | :--- |
| **App Routes (`app/`)** | **PASS** | `app/` routes: `page.tsx`, `offline/page.tsx`, `api/health/route.ts`, `robots.ts`, `sitemap.ts`, `not-found.tsx`, `error.tsx`, `global-error.tsx`. | All Auth callbacks land cleanly on `/` (`https://maharaj-ji-ram-jyoti.vercel.app/`); private/callback params are never exposed to sitemap or SSR HTML. |
| **Browser Client PKCE & Session Setup** | **PASS** | [`lib/supabase-browser.ts:158-167`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts#L158-L167): `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`, `flowType: 'pkce'`. Supports both `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. | Properly exchanges `?code=` via PKCE in browser on load when `detectSessionInUrl: true` runs. Note PKCE `resetPasswordForEmail` requires opening the recovery link in the **same browser** where the reset was requested if Supabase sends `?code=`. |
| **Recovery Callback & URL Scrubbing** | **PASS** | [`components/ram-jyoti-app.tsx:109-170`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx#L109-L170) + [`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js): inspects `?error*`, `?code`, `#access_token`, `?type=recovery`, opens `Set a new password` (`recoveryState = 'ready'`) or invalid/expired recovery banner (`recoveryState = 'invalid'`), and cleans URL query/hash via `history.replaceState`. | Correctly prevents leaked tokens in browser history and avoids bypassing manual guest-Jaap import consent (`activateAccount(..., 'session_restore')`). |
| **CSP Report-Only Compatibility** | **PASS** *(when `NEXT_PUBLIC_SOFT_LAUNCH=false`)* | [`lib/csp.js:13-36`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js#L13-L36): when `NEXT_PUBLIC_SOFT_LAUNCH` is false, `connect-src` includes `'self' https://tbxnnhmkwtohcxlwhzza.supabase.co`. | Permits `/auth/v1/*` and `/rest/v1/*` requests cleanly. Would require Turnstile/hCaptcha host additions if CAPTCHA were later activated. |
| **Password Recovery Same-Origin / Pre-Scan Caveat** | **ACCEPTED RISK** | `signUpWithEmail` omits `emailRedirectTo`; `resetPasswordForEmail` sets `redirectTo` from `window.location.origin + pathname`. | Works once `Site URL` and `Redirect URLs` include `https://maharaj-ji-ram-jyoti.vercel.app`. Enterprise email security scanners that pre-fetch `{{ .ConfirmationURL }}` can still expire single-use links (Supabase-documented behavior; `recoveryInvalid` UI handles this gracefully by allowing retry). |

---

## 6. Consolidated Unresolved Auth Prerequisites Before Production

1. **NOT VERIFIED / BLOCKED — Dashboard URL Configuration:** Confirm and set `Site URL = https://maharaj-ji-ram-jyoti.vercel.app` and `Redirect URLs` (`https://maharaj-ji-ram-jyoti.vercel.app/**`) on `tbxnnhmkwtohcxlwhzza`.
2. **NOT VERIFIED / CRITICAL BLOCKER — Custom SMTP & Public Email Delivery:** Confirm SMTP settings in Dashboard; configure Custom SMTP (with SPF/DKIM/DMARC and link tracking disabled) or Send Email Auth Hook so non-team devotees do not hit `email_address_not_authorized`.
3. **NOT VERIFIED — Dashboard Security Policy:** Confirm `password_min_length >= 8` and CAPTCHA toggle status in Dashboard (must stay aligned with frontend + CSP).
4. **NOT TESTED — Live Inbox Auth QA:** Once SMTP and Redirect URLs are configured on Staging/Preview, test end-to-end with **disposable non-owner test inboxes**: signup confirmation, confirmed sign-in, password reset email delivery, password update, expired/reused link handling, and cleanup.
5. **ACCEPTED RISK — HIBP Leaked Password Protection:** Disabled on `tier_free` (`auth_leaked_password_protection`); remains unavailable without upgrading to Supabase Pro.

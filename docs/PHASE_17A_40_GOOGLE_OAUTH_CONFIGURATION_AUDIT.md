# PHASE 17A.40 — GOOGLE OAUTH CONFIGURATION READ-ONLY AUDIT

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`, `https://tbxnnhmkwtohcxlwhzza.supabase.co`)  
**Vercel Project:** `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`)  
**Preview Branch / Commit:** `supabase-mumbai-integration` at `6f7c776d3c0408771332d91d1bd4f1f4d7af6d54`  
**Audit Scope:** Strict **READ-ONLY** audit (`0` Supabase/Google/Vercel edits, `0` logins, `0` secret values printed).  
**Overall Audit Status:** **BLOCKED / FAIL (Provider Disabled)** with Dashboard-only Google Cloud & Redirect URL settings marked **NOT VERIFIED**.

---

## 1. Root Cause Summary

The Preview failure:

`400 validation_failed — Unsupported provider: provider is not enabled`

matches the live Mumbai Supabase Auth runtime configuration verbatim: live `GET https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/settings` returns `"external": { ..., "google": false }`, whereas Vercel Preview intentionally sets `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true` and `NEXT_PUBLIC_SOFT_LAUNCH=false`. As a result, clicking **"Continue with Google"** triggers `/auth/v1/authorize?provider=google` on a project where the Google provider is still turned off.

---

## 2. Step 1 — Supabase Auth Audit (`tbxnnhmkwtohcxlwhzza`)

| Check | Status | Observed Finding & Source |
| --- | --- | --- |
| **Google Provider (`external.google`)** | **FAIL** | Live `/auth/v1/settings` returns `"google": false`. Explains `400 validation_failed` directly. |
| **Email Confirmation (`mailer_autoconfirm`)** | **PASS** | Live `/auth/v1/settings` returns `"mailer_autoconfirm": false` (`external.email: true`, `disable_signup: false`). |
| **Anonymous Auth (`external.anonymous_users`)** | **PASS** | Live `/auth/v1/settings` returns `"external": { ..., "anonymous_users": false }`. |
| **Google Client ID Presence in Supabase** | **NOT VERIFIED** | Public `/auth/v1/settings` does not expose `external_google_client_id`, and `SUPABASE_ACCESS_TOKEN` is `ABSENT` (`supabase/config.toml` is not used). Requires Supabase Dashboard inspection under **Authentication → Providers → Google**. |
| **Google Client Secret Presence in Supabase** | **NOT VERIFIED** | Server-side secret only; not exposed by CLI/MCP/public endpoints. Requires Dashboard verification (value never logged). |
| **Site URL** | **NOT VERIFIED** | Not returned by `/auth/v1/settings` or `supabase_mcp`. Requires Dashboard check under **Authentication → URL Configuration**. |
| **Redirect URL Allowlist (`uri_allow_list`)** | **NOT VERIFIED** | Not returned by `/auth/v1/settings` or `supabase_mcp`. Requires Dashboard check under **Authentication → URL Configuration**. |

### Credential / Env Key Presence Check (Names Only)
- **Vercel Preview (`vercel env ls preview`, `6` variables):** `NEXT_PUBLIC_SOFT_LAUNCH`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, `NEXT_PUBLIC_ENFORCE_CSP`. Zero server/client secrets exposed in Preview.
- **Local `.env.local` Key Names Present:** `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `VERCEL_OIDC_TOKEN` (no Google Client Secret or `SUPABASE_SERVICE_ROLE_KEY`).

---

## 3. Step 2 — Google Cloud OAuth Audit

| Check | Status | Observed Finding |
| --- | --- | --- |
| **CLI / Console Access** | **NOT VERIFIED** | `gcloud` CLI is not installed (`GCLOUD_CLI_NOT_INSTALLED`) and Google Cloud Console browser/API access is unavailable in this read-only audit. |
| **OAuth Client Type** | **NOT VERIFIED** | Must be a **Web application** OAuth 2.0 Client ID in Google Cloud Console. |
| **Authorized Redirect URI** | **NOT VERIFIED** | Expected exact callback URI: `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`. |
| **Authorized JavaScript Origins** | **NOT VERIFIED** | Optional for Supabase server-handled OAuth code exchange (if set, typically `https://tbxnnhmkwtohcxlwhzza.supabase.co`). |
| **OAuth Consent Screen & Project Ownership** | **NOT VERIFIED** | Unverified whether consent screen is *Testing* (requiring test user emails) or *Published / In Production* (`openid`, `email`, `profile`), or which Google Cloud project owns the client. |

---

## 4. Step 3 — Application Implementation Findings

Inspected `lib/supabase-browser.ts`, `lib/auth-recovery.js`, `components/account-control.tsx`, `components/ram-jyoti-app.tsx`, `lib/csp.js`, and `app/` routes:

1. **Google OAuth Flag & Browser Client (`PASS`):**
   - `isGoogleOAuthEnabled()` (`lib/supabase-browser.ts:221-224`) returns `true` only when `!isSoftLaunchMode()` and `process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === 'true'`.
   - `getSupabaseBrowserClient()` (`lib/supabase-browser.ts:231-244`) enables `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`, and `flowType: 'pkce'`, compatible with both `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. **OAuth Initiation & `redirectTo` Construction (`PASS` with Origin Constraint):**
   - `beginGoogleSignIn()` (`lib/supabase-browser.ts:274-284`) resolves `redirectTo` via `getBrowserAuthRedirectUrl()` -> `resolveAuthRedirectUrl({ origin: window.location.origin, pathname: window.location.pathname, publicSiteUrl: resolveConfiguredSiteUrl() })` (`lib/auth-recovery.js:126-143`).
   - From Preview home (`/`), the client requests redirection back to the **same origin** where login started:
     - Immutable URL: `https://maharaj-ji-ram-jyoti-gldnq58to-dhairyaparekhofficial.vercel.app/`
     - Stable branch alias: `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/`
   - Because PKCE stores the code verifier in browser storage per origin, OAuth testing MUST stay on the allowlisted origin (`git-supabase-6eb79a-...`) rather than switching mid-flow between Preview aliases and immutable hash URLs.
3. **Callback Route / Landing Handling (`PASS` with Minor Error-Copy Caveat):**
   - `app/` contains `/`, `/offline`, `/robots.txt`, `/sitemap.xml`, `/api/health`, `/not-found`, and error boundaries — there is no dedicated `/auth/callback` route; Supabase redirects directly to `/`.
   - On return (`/?code=...`), `initialize()` (`components/ram-jyoti-app.tsx:315-380`) calls `parseAuthCallbackState()`, `consumeOAuthCallbackAsync()` (`getSession()` with `detectSessionInUrl: true`), cleans query/hash via `window.history.replaceState()`, and loads account data via `activateAccount()`.
   - **Minor Code Observation (Non-Blocking):** If Google OAuth returns an error query (`?error=access_denied...`) with no `error_description`, `ram-jyoti-app.tsx:336-340` sets `recoveryState = 'invalid'`, which displays `t.recoveryInvalid` (password-reset wording) inside `AccountControl` unless `errorDescription` is populated by Supabase/Google.
4. **Guest Jaap Transfer Preservation (`PASS`):**
   - `AccountControl` calls `await onBeforeAuthSwitch?.()` **before** `beginGoogleSignIn()` (`components/account-control.tsx:625`), invoking `captureGuestTransferBeforeAuthSwitch()` (`components/ram-jyoti-app.tsx:683-719`).
   - Guest Jaap (`STORAGE_KEY`) is packaged into `PENDING_GUEST_TRANSFER_KEY` (`local_guest`) before redirecting away to Google, and evaluated cleanly in `activateAccount()` upon return to trigger merge/keep consent without silent overwrite or data loss.
5. **CSP Compatibility (`PASS`):**
   - `lib/csp.js:44-74` allows `connect-src 'self' https://tbxnnhmkwtohcxlwhzza.supabase.co` and runs Report-Only (`NEXT_PUBLIC_ENFORCE_CSP=false`), permitting PKCE `/auth/v1/token` exchange without violations.

---

## 5. Step 4 — Exact Required Configuration Plan (Awaiting Approval)

1. **Google Cloud Console (Web OAuth 2.0 Client):**
   - Verify or create an OAuth 2.0 Client ID (**Application type: Web application**).
   - Add exact **Authorized redirect URI**: `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`.
   - Verify **OAuth consent screen** scopes (`openid`, `email`, `profile`) and either add approved QA test Gmail users (if *Testing*) or publish (*In Production*) before public launch.
2. **Supabase Mumbai Auth → Providers → Google (`tbxnnhmkwtohcxlwhzza`):**
   - Enable **Google** provider (`external.google = true`).
   - Paste the Google **Client ID** and **Client Secret** directly inside Supabase Dashboard (never in Vercel frontend env or repo).
   - Keep **Skip nonce checks** disabled for standard web OAuth; keep **`mailer_autoconfirm = false`**, **`external.anonymous_users = false`**, and existing Security settings intact.
3. **Supabase Auth → URL Configuration → Redirect URLs (Preview Staging Allowlist):**
   - Keep **Site URL** set to Production canonical URL: `https://maharaj-ji-ram-jyoti.vercel.app`.
   - Keep Production **Redirect URL**: `https://maharaj-ji-ram-jyoti.vercel.app/**`.
   - Temporarily add the stable Preview branch alias for OAuth QA:  
     `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**`  
     *(Remove this Preview wildcard after Stage E sign-off if restricting Redirect URLs strictly to Production.)*
4. **Vercel Preview Variables & Protection:**
   - Keep all `6` Preview env vars unchanged (`NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_SOFT_LAUNCH=false`, zero secrets, zero `SUPABASE_SERVICE_ROLE_KEY`).
   - Keep `ssoProtection` (`all_except_custom_domains`) enabled; run Preview OAuth QA on `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/` only after signing in to Vercel SSO in the same browser session (or using an authorized temporary bypass session) so `_vercel_jwt` survives the return redirect from Supabase.

---

## 6. Security Risks & Unresolved Blockers

1. **Primary Blocker — Google Provider Disabled (`external.google = false`):** Google sign-in cannot work on Preview or Production until Google Client ID/Secret are verified and Google is enabled in Supabase Dashboard.
2. **Dashboard / Google Cloud Blind Spots (`NOT VERIFIED`):** Existing Google Cloud client credentials, consent screen verification status, and Supabase `Site URL` / `Redirect URLs` allowlist cannot be audited without Management API / Dashboard access.
3. **Deployment Protection + OAuth Redirect Interaction:** If an unauthenticated QA user starts Google OAuth on a Vercel-protected Preview URL without `_vercel_jwt` (or starts on immutable `gldnq58to` when only `git-supabase-6eb79a` is allowlisted), the return redirect either hits Vercel Authentication (`401`/redirect) or falls back to `Site URL` (Production) and loses Preview PKCE `code_verifier` + `PENDING_GUEST_TRANSFER_KEY`.

---

## 7. Next Hold

Read-only audit complete. Awaiting explicit authorization before touching Supabase Auth providers, Redirect URLs, Google Cloud Console, or executing Google sign-in QA.

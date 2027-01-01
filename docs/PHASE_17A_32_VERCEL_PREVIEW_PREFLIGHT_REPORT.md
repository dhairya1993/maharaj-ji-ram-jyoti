# Phase 17A.32 — Vercel Preview Read-Only Preflight Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Vercel Project:** `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`, Org/Team `dhairyaparekhofficial` / `team_UgExkEWPMQgOKRRSP66AQYtF`)  
**Branch:** `supabase-mumbai-integration`  
**Latest Verified Commit:** `49a3628ad4577c81c8110ef80fc4184224bf6fc2` (`docs: add Phase 17A release and security reports`)  
**Selected Auth Architecture:** Hybrid Option B — Google OAuth + Local Guest Jaap  
**Date:** 2026-12-25  
**Execution Boundary:** Strictly **READ-ONLY** preflight. Zero Vercel env vars added/updated/deleted, zero Deployment Protection edits, zero CLI deployments triggered, zero Git mutations, zero Supabase edits, zero Production changes, and zero secret values revealed.

---

## 1. Vercel Project Identity, Git Integration & Production Branch

| Attribute | Verified Value |
| :--- | :--- |
| **Project Name / ID** | `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`) |
| **Organization / Team** | `dhairyaparekhofficial` (`team_UgExkEWPMQgOKRRSP66AQYtF`, Hobby plan) |
| **Framework / Node** | `nextjs` / Node.js `26.x` |
| **GitHub Integration** | Connected to `dhairya1993/maharaj-ji-ram-jyoti` (`github`, repo ID `1492975066`) |
| **Production Branch** | **`main`** *(confirmed unchanged; latest Production `5rxw4ph38` built `main` `15fafa0fbe040c65272024069e30b90960ccf16b`, 12 days ago)* |
| **Intended Preview Source Commit** | **`49a3628ad4577c81c8110ef80fc4184224bf6fc2`** (`supabase-mumbai-integration` HEAD & `origin/supabase-mumbai-integration` verified identical) |

---

## 2. Current Preview Deployment Inspection

Pushing `49a3628ad4577c81c8110ef80fc4184224bf6fc2` during Phase 17A.31D automatically triggered a GitHub App Preview build:
- **Latest Preview Deployment:** `https://maharaj-ji-ram-jyoti-3p2bxn8v7-dhairyaparekhofficial.vercel.app` (`id: dpl_5qHPoqFUYAVcN4vpLctPyRk1Eta4`, status `● Ready`, built `13s` / post-build `17s`)
- **Commit Built:** `49a3628ad4577c81c8110ef80fc4184224bf6fc2` (`ref: supabase-mumbai-integration`)
- **Stable Branch Preview Alias:** `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`
- **Important Build-Env Timing Note:** `3p2bxn8v7` was compiled *before* updating Preview env vars (`NEXT_PUBLIC_SOFT_LAUNCH` is still active as configured `6d ago`), so its client JS bundle remains isolated in Soft-Launch mode. **After** Preview environment variables are updated with user approval, a fresh Preview redeploy of `49a3628ad4577c81c8110ef80fc4184224bf6fc2` is required so Next.js bakes in the updated `NEXT_PUBLIC_*` values.

---

## 3. Environment Variable Inventory & Missing Preview Variables

### 3.1 Existing Vercel Env Vars (Names & Targets Only — Zero Secrets)
- **Target `Preview` (`1` variable only):**
  - `NEXT_PUBLIC_SOFT_LAUNCH` (`Config`, created `6d ago`)
- **Target `Production` (`18` variables, completely isolated):**
  - `POSTGRES_URL`, `POSTGRES_PRISMA_URL`, `POSTGRES_URL_NON_POOLING`, `POSTGRES_USER`, `POSTGRES_HOST`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE`, `POSTGRES_POOLER_HOST`, `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

> **Production Isolation Confirmed:** Configuring variables scoped strictly to `--environment preview` leaves all `18` `Production` variables, `main`, and `maharaj-ji-ram-jyoti.vercel.app` **100% untouched**.

### 3.2 Missing / Required Preview Variables for Hybrid Option B Cloud Staging

| Variable Name | Proposed Preview Value / Source | Scope | Why Required |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SOFT_LAUNCH` | `false` *(replace existing Preview value)* | **Preview only** | Disables Soft Launch isolation so Preview initializes the Mumbai Supabase client cleanly. |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://tbxnnhmkwtohcxlwhzza.supabase.co` *(matches `.env.local`)* | **Preview only** | Public Supabase Mumbai project origin for browser auth & RPCs. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public Supabase publishable key *(from `.env.local` / Mumbai API settings; non-secret)* | **Preview only** | Public client key used by `supabase-browser.ts` & `/api/health`. *(Or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`; `PUBLISHABLE_KEY` matches current Supabase standard.)* |
| `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` | `true` | **Preview only** | Enables **"Continue with Google"** in `AccountControl` for Hybrid Option B QA. |
| `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` | `false` *(explicit declaration)* | **Preview only** | Keeps unconfigured Email Signup / Forgot Password controls hidden cleanly under Option B. |
| `NEXT_PUBLIC_ENFORCE_CSP` | `false` *(explicit declaration)* | **Preview only** | Keeps `Content-Security-Policy-Report-Only` active during Staging QA console verification. |

**Deliberately Omitted from Preview:**
- `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWT_SECRET`, `POSTGRES_*`: Never needed in Preview for this app and never exposed.
- `NEXT_PUBLIC_SITE_URL`: Omit on Preview (`isPreviewDeployment()` ensures Preview uses `noindex`, `/robots.txt` `Disallow: /`, and empty `/sitemap.xml`).
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: Omit under Hybrid Option B (Turnstile is not required when Email Auth and Anonymous Auth remain disabled).

---

## 4. Deployment Protection & Safe Temporary Preview QA Access

### 4.1 Observed Protection Settings
- **`ssoProtection`:** `{ "deploymentType": "all_except_custom_domains" }` (Vercel Authentication active; verified live `GET https://maharaj-ji-ram-jyoti-3p2bxn8v7-dhairyaparekhofficial.vercel.app/` -> `HTTP=200 Title="Login – Vercel"`).
- **`passwordProtection`:** `null`
- **`hasAutomationBypass`:** **`true`** (Protection Bypass for Automation env secret is already provisioned on the project).

### 4.2 Safe Temporary Preview QA Access Recommendation
- **Keep `ssoProtection` (`all_except_custom_domains`) ENABLED** — do **not** disable Deployment Protection globally, so unauthorized public visitors cannot access staging URLs.
- **Two Safe QA Access Methods:**
  1. **Human Browser QA (`dhairyaparekh` Vercel account):** Sign in once to Vercel in the browser, then open `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`. Vercel sets the authenticated session cookie on the Preview domain so Google OAuth PKCE redirects return cleanly without hitting the Vercel login gate.
  2. **Automated / Isolated Browser QA:** Use Vercel's existing **Protection Bypass for Automation** with `x-vercel-set-bypass-cookie=samesitenone` (via header or one-time QA URL query without printing/persisting the secret) so the browser holds `_vercel_jwt` across OAuth redirects (`accounts.google.com` -> `supabase.co` -> Preview alias).

---

## 5. Google OAuth Callback & Redirect URL Requirements

1. **Google Cloud Console (Web OAuth 2.0 Client):**
   - **Authorized JavaScript origins:** Not required for Supabase server-handled OAuth code flow (optionally `https://tbxnnhmkwtohcxlwhzza.supabase.co`).
   - **Authorized redirect URI:** Must contain **`https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`**.
   - **Consent Screen Publishing Status:** Ensure **Testing (with explicit QA test Gmail addresses)** during Stage E Preview QA, OR **In Production** before public launch (`openid`, `email`, `profile` non-sensitive scopes).
2. **Supabase Mumbai Dashboard (`tbxnnhmkwtohcxlwhzza` -> Authentication -> URL Configuration):**
   - **Site URL:** `https://maharaj-ji-ram-jyoti.vercel.app`
   - **Additional Redirect URLs (Allowlist):**
     - Production: `https://maharaj-ji-ram-jyoti.vercel.app/**`
     - Temporary Staging Preview (stable branch alias): **`https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**`**
     - *(Always run Preview Google OAuth QA on the stable branch alias above so `window.location.origin + window.location.pathname` matches the Supabase allowlist & PKCE `code_verifier` cookie/storage cleanly.)*
   - **Auth Providers (`tbxnnhmkwtohcxlwhzza` -> Authentication -> Providers -> Google):** Enable `Google` provider with Google Client ID & Secret (`mailer_autoconfirm` stays `false`; `external.anonymous_users` stays `false`).

---

## 6. Exact Proposed Configuration Change List & Risks

### Exact Proposed Vercel CLI / Dashboard Actions (None Executed Yet)
1. **Update Preview Env Vars (`--environment preview` ONLY):**
   - Update `NEXT_PUBLIC_SOFT_LAUNCH` -> `false`
   - Add `NEXT_PUBLIC_SUPABASE_URL` -> `https://tbxnnhmkwtohcxlwhzza.supabase.co`
   - Add `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` -> public Mumbai publishable key
   - Add `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` -> `true`
   - Add `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` -> `false`
   - Add `NEXT_PUBLIC_ENFORCE_CSP` -> `false`
2. **Trigger Fresh Preview Rebuild of Commit `49a3628ad4577c81c8110ef80fc4184224bf6fc2`:**
   - Rebuild Preview (via Vercel CLI `vercel deploy` targeting Preview from clean HEAD `49a3628`, or Vercel Dashboard Redeploy on `supabase-mumbai-integration`) so updated `NEXT_PUBLIC_*` build-time vars take effect.
3. **Configure Supabase Mumbai Auth (Stage D, Separate Approval):**
   - Add `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**` to Redirect URLs + enable Google OAuth provider credentials.

### Key Risks & Mitigations
- **Risk 1 — Redirect URL / PKCE Origin Mismatch:** Opening the immutable hash URL (`3p2bxn8v7`) vs branch alias (`git-supabase-6eb79a`) when only the alias is allowlisted in Supabase redirects back to Site URL (`Production`). *Mitigation:* Allowlist and test strictly on `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`.
- **Risk 2 — Staging Polluting Owner/Production Data:** Preview shares Mumbai Supabase (`tbxnnhmkwtohcxlwhzza`). *Mitigation:* Never sign in with owner UUID `ee39763e-a89c-42ed-b323-0a65b9a7ad96`; keep `ssoProtection` enabled; use strictly disposable synthetic Google test account(s) deleted cleanly after Stage E.
- **Risk 3 — Leftover Preview Redirect URL:** Leaving Preview URL in Supabase allowlist long-term. *Mitigation:* Remove the Preview alias from Supabase Redirect URLs after Stage E sign-off.

---

## 7. Separate Approval Statements Required Before Execution

Please approve independently for **Stage C** and **Stage D**:

1. **Approval C1 — Preview Environment Variables:**  
   *"I approve setting Preview-only environment variables (`NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false`, `NEXT_PUBLIC_ENFORCE_CSP=false`) on Vercel project `maharaj-ji-ram-jyoti` without modifying any Production settings."*
2. **Approval C2 — Preview Rebuild:**  
   *"I approve triggering one Vercel Preview rebuild of `supabase-mumbai-integration` (`49a3628`) while keeping `ssoProtection` enabled and `main`/Production untouched."*
3. **Approval D1 — Google OAuth & Supabase Redirect URL Setup:**  
   *"I approve enabling Google OAuth (`external.google = true`) and temporarily allowlisting `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**` in Mumbai Supabase Authentication URL Configuration (without changing `mailer_autoconfirm` or `external.anonymous_users`)."*
4. **Approval E1 — Stage E Cloud Preview QA Access:**  
   *"I confirm QA access method (Vercel Team browser login OR Automation Bypass) and authorize Stage E Preview Cloud QA using disposable test account(s) only."*

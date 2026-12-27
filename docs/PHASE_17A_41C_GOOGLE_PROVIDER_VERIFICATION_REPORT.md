# PHASE 17A.41C — FINAL GOOGLE OAUTH VERIFICATION REPORT

**Overall Verification Status:** `FAIL` *(Credentials are saved, but `Enable Sign in with Google` is still `OFF` and `external.anonymous_users` flipped to `true` — strictly read-only audit; zero settings altered)*  
**Date:** 2026-12-25  
**Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`, org `Neem_Karoli_Baba`, `https://tbxnnhmkwtohcxlwhzza.supabase.co`)  
**Google Cloud Project:** `maharaj-ji-ram-jyoti` (`Maharaj Ji Ram Jyoti — Supabase Auth`)  

---

## 1. Check-by-Check Verification Table

| Step | Verification Check | Status | Observed Evidence |
| --- | --- | --- | --- |
| **1** | Verify the correct Supabase project | **PASS** | Confirmed project `tbxnnhmkwtohcxlwhzza` (`maharaj-ji-ram-jyoti-mumbai`) at `https://tbxnnhmkwtohcxlwhzza.supabase.co`. |
| **2 & 3** | Inspect Google provider & confirm ON | **FAIL** | In Dashboard (`Authentication → Sign In / Providers → Google`), **Enable Sign in with Google** toggle is **OFF** (`Disabled`). *(Note: `Allow users without an email` toggle inside the Google/Auth UI was turned **ON**.)* |
| **4** | Confirm Client ID configured (never retrieve/display Client Secret) | **PASS** | `Client IDs` field is **populated** (`hasValue: true`) and `Client Secret (for OAuth)` is **saved & masked** (`hasValue: true`); Reveal was not clicked and neither value was read or exposed. |
| **5a** | Live `/auth/v1/settings`: `external.google = true` | **FAIL** | Live endpoint returned `"google": false`. |
| **5b** | Live `/auth/v1/settings`: `mailer_autoconfirm = false` | **PASS** | Live endpoint returned `"mailer_autoconfirm": false`. |
| **5c** | Live `/auth/v1/settings`: `external.anonymous_users = false` | **FAIL** | Live endpoint returned `"anonymous_users": true` *(changed from previous `false` baseline; violates Hybrid Option B preservation rule)*. |
| **5d** | Live `/auth/v1/settings`: `external.email = true` | **PASS** | Live endpoint returned `"email": true`. |
| **5e** | Live `/auth/v1/settings`: `disable_signup = false` | **PASS** | Live endpoint returned `"disable_signup": false`. |
| **6** | Preview redirect URL remains allowlisted | **PASS** | `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**` confirmed present under `URL Configuration → Redirect URLs`. |
| **7** | Existing Production redirect entries preserved | **PASS** | `Site URL` (`https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/`) and all 4 prior entries (`Total URLs: 5`) remain unchanged. |
| **8** | No credentials or secrets written to logs/reports | **PASS** | Zero Client IDs, Client Secrets, access tokens, or passwords appear in logs or reports. |

---

## 2. Strict Isolation Confirmation

- **Settings Modified During Verification:** `0` (strictly read-only).
- **Google Cloud / Vercel / Database / Migrations / Git / Login:** Untouched; no actual Google login was performed.

---

## 3. Exact Action Needed Before Google OAuth Testing (`Phase 17A.42`)

Credentials (`Client IDs` & `Client Secret`) are already safely stored! Only two toggles in **Supabase Dashboard (`tbxnnhmkwtohcxlwhzza`)** need correction before Google OAuth works safely:

1. Under **Authentication → Sign In / Providers** (`User Signups` / `Google`):
   - **Turn OFF** **Allow anonymous sign-ins** / **Allow users without an email** so live `/auth/v1/settings` returns `"anonymous_users": false` again.
   - **Turn ON** **Enable Sign in with Google** (under `Authentication → Sign In / Providers → Google`) and click **Save** so live `/auth/v1/settings` returns `"google": true`.
2. Re-run read-only verification (`external.google = true` and `external.anonymous_users = false`) before starting Phase 17A.42.

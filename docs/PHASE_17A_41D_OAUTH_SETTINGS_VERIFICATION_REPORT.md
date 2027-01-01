# PHASE 17A.41D — FINAL OAUTH SETTINGS VERIFICATION REPORT

**Overall Verification Status:** `FAIL` *(Google OAuth is enabled and credentials are saved, **`PASS`**, while **Anonymous Sign-ins** remains enabled **`external.anonymous_users = true`** under User Signups — **`FAIL`**)*  
**Date:** 2026-12-25  
**Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`, org `Neem_Karoli_Baba`, `https://tbxnnhmkwtohcxlwhzza.supabase.co`)  
**Verification Mode:** Strictly **READ-ONLY** (`0` Save actions clicked, `0` Dashboard edits, `0` Google Cloud/Vercel/Git/DB edits, `0` login tests).

---

## 1. Step 1 — Live `/auth/v1/settings` Verification

Observed exact live JSON values from `GET https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/settings`:

| Setting Key | Expected | Actual Live Value | Status |
| --- | --- | --- | --- |
| `external.google` | `true` | `true` | **PASS** |
| `external.anonymous_users` | `false` | `true` | **FAIL** |
| `mailer_autoconfirm` | `false` | `false` | **PASS** |
| `external.email` | `true` | `true` | **PASS** |
| `disable_signup` | `false` | `false` | **PASS** |

---

## 2. Step 2 — Dashboard Inspection (`Authentication → Sign In / Providers`)

| Check | Status | Observed Dashboard State |
| --- | --- | --- |
| **Google Provider Enabled** | **PASS** | `Google` shows **Enabled** (`Enable Sign in with Google = ON / true`). |
| **Client ID Populated** | **PASS** | `Client IDs` field is populated (`non-empty: true`, value redacted). |
| **Client Secret Populated** | **PASS** | `Client Secret (for OAuth)` field is populated & masked (`non-empty: true`; Reveal not clicked, value not read/logged). |
| **Google Toggle — `Allow users without an email`** | *Note* | Observed **ON** (`true`) inside the Google provider panel (`Skip nonce checks = OFF`). |
| **User Signups — `Allow anonymous sign-ins`** | **FAIL** | Distinct toggle under **Authentication → Sign In / Providers → User Signups** (`Allow anonymous sign-ins`) is **ON (`true`)**, causing live `/auth/v1/settings` to expose `"anonymous_users": true`. |

---

## 3. Step 3 — Redirect URL & Site URL Verification (`Authentication → URL Configuration`)

| Check | Status | Observed Value |
| --- | --- | --- |
| **Preview Stable Alias Allowlisted** | **PASS** | `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**` present in Redirect URLs. |
| **Existing Production Entries & Site URL Preserved** | **PASS** | `Site URL` unchanged at `https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/` and all 4 prior entries (`...dhairyaparekhofficial.vercel.app/`, `/**`, `maharaj-*-ji-ram-jyoti-dhairyaparekhofficial.vercel.app`, `/**`; `Total URLs: 5`) remain intact. |

---

## 4. Step 4 — Security Preservation Summary

| Security Rule | Status | Notes |
| --- | --- | --- |
| Email confirmation remains enabled (`mailer_autoconfirm = false` / Dashboard `Confirm email = ON`) | **PASS** | Confirmed both in Dashboard and live `/auth/v1/settings`. |
| Anonymous Auth remains disabled (`external.anonymous_users = false`) | **FAIL** | Live `/auth/v1/settings` returns `true` and Dashboard **User Signups → Allow anonymous sign-ins** is **ON**. |
| Email provider remains enabled (`external.email = true`) | **PASS** | Confirmed live. |
| Signup remains enabled (`disable_signup = false` / Dashboard `Allow new users to sign up = ON`) | **PASS** | Confirmed both in Dashboard and live `/auth/v1/settings`. |
| No secrets in screenshots, logs, terminal, or report | **PASS** | Final screenshot captured safely on `/auth/url-configuration`; zero secrets read or printed. |

---

## 5. Next Recommended Step

Do **not** proceed to Phase 17A.42 Google login QA until Anonymous Sign-ins is turned back **OFF**:

1. In Supabase Dashboard (`tbxnnhmkwtohcxlwhzza`) → **Authentication → Sign In / Providers → User Signups**, toggle **Allow anonymous sign-ins** **OFF** and click **Save** *(also optionally turn **Allow users without an email** OFF in the Google provider panel since Google provides user emails).*
2. Verify via read-only `GET /auth/v1/settings` that both `external.google = true` and `external.anonymous_users = false`, then authorize Phase 17A.42.

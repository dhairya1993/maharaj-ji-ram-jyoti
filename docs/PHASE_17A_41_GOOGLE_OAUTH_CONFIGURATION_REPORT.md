# PHASE 17A.41 — AUTHORIZED GOOGLE OAUTH CONFIGURATION REPORT

**Final Status:** `PARTIAL` *(Steps 1 & 4 `PASS`; Steps 2 & 3 `BLOCKED` awaiting Google Cloud project / OAuth Client choice & credential entry)*  
**Date:** 2026-12-25  
**Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`, org `Neem_Karoli_Baba`, `https://tbxnnhmkwtohcxlwhzza.supabase.co`)  
**Vercel Project:** `maharaj-ji-ram-jyoti` (`supabase-mumbai-integration`)  

---

## 1. Step-by-Step Outcome Summary

| Step | Task | Status | Verified Result & Notes |
| --- | --- | --- | --- |
| **Step 1** | Authenticated Sessions & Project Verification | **PASS** | Verified signed-in Supabase Dashboard session (`maharaj-ji-ram-jyoti-mumbai`, ref `tbxnnhmkwtohcxlwhzza`) and Google Cloud Console session (`d.parekh93@gmail.com`). |
| **Step 2** | Google Cloud OAuth Web Client & Callback URI (`https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`) | **BLOCKED** | No Google Cloud project or Web OAuth 2.0 Client belonging to **Maharaj Ji Ram Jyoti** was found under the signed-in account (`portfolio-b9182` only held a legacy 2017 auto-created client; sibling projects listed were `AndD`, `Default Gemini Project`, `My First Project` variants, `MyTitodi`, `Myowsem`, `Titodi`, and `VivaPlanet`). Stopped cleanly rather than altering an unrelated project or creating an unauthorized OAuth client. |
| **Step 3** | Supabase Google Provider Configuration & Enablement (`tbxnnhmkwtohcxlwhzza`) | **BLOCKED** | Inspected `Authentication → Sign In / Providers → Google`: `Enable Sign in with Google` is **OFF**, `Client IDs` is **empty**, and `Client Secret (for OAuth)` is **empty** (`Callback URL` shown as `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`). Stopped cleanly without enabling an incomplete provider. |
| **Step 4** | Supabase Redirect URL Allowlist (`tbxnnhmkwtohcxlwhzza`) | **PASS** | Added `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**` via **Authentication → URL Configuration → Redirect URLs** (`Total URLs: 5`, `"Successfully added 1 URL"` toast confirmed in screenshot evidence). Preserved `Site URL` and all 4 existing entries untouched. |
| **Step 5** | Post-Configuration Auth & Isolation Verification | **PASS** *(for preserved baseline)* | Live `GET https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/settings` verified `mailer_autoconfirm = false`, `external.anonymous_users = false`, `external.email = true`, `disable_signup = false`, and `external.google = false` (safely still off). Zero Vercel, SQL, migration, database, or user changes made. |

---

## 2. Before / After Status (`tbxnnhmkwtohcxlwhzza`)

| Setting | Before | After | Compliance |
| --- | --- | --- | --- |
| **Supabase Site URL** | `https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/` | `https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/` | Preserved unchanged |
| **Supabase Redirect URLs** | `4` entries (`...dhairyaparekhofficial.vercel.app/`, `/**`, and `maharaj-*-ji-ram-jyoti-dhairyaparekhofficial...`) | `5` entries (all `4` preserved + **`https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app/**`**) | Preview alias allowlisted |
| **`external.google`** | `false` | `false` *(blocked cleanly)* | Kept off until credentials entered |
| **`mailer_autoconfirm`** | `false` | `false` | Preserved |
| **`external.anonymous_users`** | `false` | `false` | Preserved |
| **`external.email`** | `true` | `true` | Preserved |
| **`disable_signup`** | `false` | `false` | Preserved |

> **Important Redirect URL Observation:** Existing Redirect URLs on `tbxnnhmkwtohcxlwhzza` allowlist `https://maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/**` (and `maharaj-*-ji-ram-jyoti-dhairyaparekhofficial.vercel.app/**`), while `https://maharaj-ji-ram-jyoti.vercel.app/**` (without `-dhairyaparekhofficial`) was **not** among those existing 4 entries. Before future Production rollout on `https://maharaj-ji-ram-jyoti.vercel.app`, consider adding `https://maharaj-ji-ram-jyoti.vercel.app/**` with separate approval.

---

## 3. Infrastructure Isolation Confirmation

- **Production Deployment / Vercel Env:** Unchanged (`18` Production vars, `6` Preview vars, `ssoProtection` untouched).
- **Database / Migrations / Auth Users:** Unchanged (zero SQL executed, zero users created or touched, no login performed).
- **Credentials Security:** Zero Google Client IDs, Client Secrets, access tokens, passwords, or session cookies recorded in terminal outputs, logs, or this report.

---

## 4. Decision Required to Unblock Steps 2 & 3

To finish **Phase 17A.41** cleanly:

1. **Choose where the Google Cloud OAuth 2.0 Web Client belongs** (tell us which existing Google Cloud project/Google account holds it, OR authorize creating a new `Maharaj Ji Ram Jyoti` Google Cloud project + OAuth Web Client with callback URI `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`).
2. Once the Web OAuth Client exists, enter its **Client ID** and **Client Secret** directly into the Supabase Dashboard **Google** provider fields (`https://supabase.com/dashboard/project/tbxnnhmkwtohcxlwhzza/auth/providers`) — never paste the secret in chat — or authorize saving non-secret fields after you paste the secret in the browser pane.

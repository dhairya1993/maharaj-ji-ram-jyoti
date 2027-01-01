# PHASE 17A.41B — DEDICATED GOOGLE CLOUD PROJECT & OAUTH CLIENT REPORT

**Final Status:** `PASS`  
**Date:** 2026-12-25  
**Authenticated Google Account:** `d.parekh93@gmail.com`  
**Target Supabase Project:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1` Mumbai, `https://tbxnnhmkwtohcxlwhzza.supabase.co`)  

---

## 1. Google Cloud Project Details

| Field | Verified Value |
| --- | --- |
| **Project Name** | `Maharaj Ji Ram Jyoti` |
| **Project ID** | `maharaj-ji-ram-jyoti` *(Project Number: `677849525292`)* |
| **Location / Organization** | `No organisation` *(isolated; existing Google Cloud projects left untouched)* |
| **Billing Status** | **Not enabled** (`"This project has no billing account. This project is not linked to a billing account."`; ₹0, zero paid services or unrelated APIs enabled) |

---

## 2. OAuth Consent Screen & Scopes

| Setting | Verified Configuration |
| --- | --- |
| **Application Name** | `Maharaj Ji Ram Jyoti` |
| **User Type** | `External` |
| **Publishing Status** | `Testing` *(intentional: only explicit test users can sign in until published for public launch)* |
| **User Support & Developer Contact Email** | `d.parekh93@gmail.com` |
| **Authorized Test Users** | `d.parekh93@gmail.com` only (`1 / 100`) |
| **Configured Scopes** | Basic non-sensitive identity scopes only: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` (`0` sensitive scopes, `0` restricted scopes) |

> **Testing Mode Limitation:** Because the OAuth consent screen remains in **Testing** mode, other Google accounts outside the test-user list (`d.parekh93@gmail.com`) will be unable to sign in until the app consent screen is intentionally published later.

---

## 3. OAuth 2.0 Web Client Verification

| Field | Verified Result |
| --- | --- |
| **OAuth Client Creation Status** | **Created** (`1` Web Application OAuth Client; existing clients/projects untouched) |
| **Application Type** | `Web application` |
| **Client Name** | `Maharaj Ji Ram Jyoti — Supabase Auth` |
| **Authorized JavaScript Origins** | None configured (`0` entries) |
| **Authorized Redirect URI** | `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback` *(sole entry, verified saved)* |
| **Credential Security** | Creation confirmation dialog dismissed without copying, logging, or capturing the Client Secret; both Client ID and Client Secret are omitted from this report. |

---

## 4. Preservation & Isolation Verification

- **Supabase Auth Settings (`tbxnnhmkwtohcxlwhzza` `/auth/v1/settings`):** Verified unchanged (`external.google = false`, `mailer_autoconfirm = false`, `external.anonymous_users = false`, `external.email = true`, `disable_signup = false`).
- **Vercel / Git / Database / Production:** Zero modifications performed; no Google login attempted.

---

## 5. Next Action Required from User (Secure Credential Entry)

Do **not** paste the Client Secret into chat or terminal commands:

1. In Google Cloud Console (**Auth Platform → Clients** for `maharaj-ji-ram-jyoti`), open **Maharaj Ji Ram Jyoti — Supabase Auth**.
2. Copy the **Client ID** and **Client Secret** directly in your browser and paste them into **Supabase Dashboard → `tbxnnhmkwtohcxlwhzza` → Authentication → Sign In / Providers → Google** (`Client IDs` and `Client Secret (for OAuth)`), then toggle **Enable Sign in with Google** and **Save** — or enter them directly in the browser pane and ask us to verify `external.google = true` afterward.

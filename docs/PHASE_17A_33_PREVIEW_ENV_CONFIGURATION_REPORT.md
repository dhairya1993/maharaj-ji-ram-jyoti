# Phase 17A.33 — Vercel Preview Environment Variables Configuration Report (`C1`)

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Vercel Project:** `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`, Org `dhairyaparekhofficial`)  
**Git Branch:** `supabase-mumbai-integration`  
**Intended Commit:** `49a3628ad4577c81c8110ef80fc4184224bf6fc2`  
**Supabase Target:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`, Mumbai)  
**Date:** 2026-12-25  
**Final Status:** **`PASS`**  

> **Scope Boundary Confirmed:** Strictly Vercel **Preview (`--environment preview`)** environment variables only. Zero deployments triggered (`C2` awaits separate approval), zero Git changes, zero Supabase SQL/Auth edits, zero Deployment Protection edits, and zero secret values logged or disclosed.

---

## 1. Preflight Verification

- **Vercel Project Identity (`.vercel/project.json`):** `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`) — verified exact match.
- **Git Branch & Commit (`HEAD`):** `supabase-mumbai-integration` at `49a3628ad4577c81c8110ef80fc4184224bf6fc2` (`https://github.com/dhairya1993/maharaj-ji-ram-jyoti.git`) — verified exact match.
- **Mumbai Public Client Key Verification:** Confirmed in-memory against `.env.local` (`NEXT_PUBLIC_SUPABASE_URL` matches `https://tbxnnhmkwtohcxlwhzza.supabase.co`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is non-secret `sb_publishable_*`, and authenticated HTTP `200` against `https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/settings` without printing or logging the key).

---

## 2. Preview Environment Variables Configured (Names & Scope Only)

| Variable Name | Action Taken | Target Scope | Type | Prior State |
| :--- | :--- | :---: | :---: | :--- |
| `NEXT_PUBLIC_SOFT_LAUNCH` | **Updated** (`false`) | `Preview` only | `Config` | Already existed (`6d ago`) |
| `NEXT_PUBLIC_SUPABASE_URL` | **Added** (`https://tbxnnhmkwtohcxlwhzza.supabase.co`) | `Preview` only | `Config` | Absent in Preview (`1` existed in Production) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Added** *(public Mumbai key; value omitted)* | `Preview` only | `Config` | Absent in Preview (`1` existed in Production) |
| `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` | **Added** (`true`) | `Preview` only | `Config` | Absent across all targets |
| `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` | **Added** (`false`) | `Preview` only | `Config` | Absent across all targets |
| `NEXT_PUBLIC_ENFORCE_CSP` | **Added** (`false`) | `Preview` only | `Config` | Absent across all targets |

- **Total Preview Variables After Step 3:** **`6`** (`NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH`, `NEXT_PUBLIC_ENFORCE_CSP`, `NEXT_PUBLIC_SOFT_LAUNCH`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`).

---

## 3. Production & Development Isolation Verification

- **`Production` Environment Variables (`PROD_COUNT=18`):** All `18` existing variables remain untouched (`created 12d ago`): `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `POSTGRES_DATABASE`, `POSTGRES_HOST`, `POSTGRES_PASSWORD`, `POSTGRES_POOLER_HOST`, `POSTGRES_PRISMA_URL`, `POSTGRES_URL`, `POSTGRES_URL_NON_POOLING`, `POSTGRES_USER`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_PROJECT_REF`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`.
- **`Development` Environment Variables (`DEV_COUNT=0`):** Zero variables added or modified.
- **Deployment Protection & Production Branch:** Confirmed `ssoProtection = { "deploymentType": "all_except_custom_domains" }`, `passwordProtection = null`, and `productionBranch = "main"` — completely unchanged.

---

## 4. Blocked / Pending Items Outside Scope (`C1` Complete)

- **Preview Rebuild (`C2` — Pending Separate Approval):** Existing deployment `3p2bxn8v7` (`13s` build at push time) still carries the old `NEXT_PUBLIC_SOFT_LAUNCH` build-time bundle until a fresh Preview rebuild is approved (`C2`).
- **Supabase Google OAuth & Redirect URLs (`D1` — Pending Separate Approval):** `external.google` remains `false` on Mumbai until `D1` is approved.

**Next Action:** Await explicit user authorization for **C2 (Preview Rebuild of `49a3628`)** before deploying Preview.

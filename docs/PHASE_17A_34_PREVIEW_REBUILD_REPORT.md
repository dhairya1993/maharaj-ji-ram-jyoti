# Phase 17A.34 — C2: Vercel Preview Rebuild Report

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Vercel Project:** `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`, Org `dhairyaparekhofficial`)  
**Repository:** `dhairya1993/maharaj-ji-ram-jyoti`  
**Target Branch:** `supabase-mumbai-integration`  
**Exact Commit Rebuilt:** `49a3628ad4577c81c8110ef80fc4184224bf6fc2` (`docs: add Phase 17A release and security reports`)  
**Date:** 2026-12-25  
**Final Status:** **`PASS`**  

> **Scope Boundary Confirmed:** Exactly one fresh Preview rebuild triggered directly from Git commit `49a3628ad4577c81c8110ef80fc4184224bf6fc2`. Zero Production/Development edits, zero Supabase Auth/SQL/migration changes, zero Deployment Protection edits, zero Git mutations, zero source edits, and zero secret values disclosed.

---

## 1. Preflight Evidence

- **Vercel Project Identity:** `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`), linked to GitHub `dhairya1993/maharaj-ji-ram-jyoti`, `productionBranch: "main"`.
- **Branch & Commit Alignment:** Local `HEAD` and `origin/refs/heads/supabase-mumbai-integration` both matched `49a3628ad4577c81c8110ef80fc4184224bf6fc2`.
- **Preview Env Vars Verified (`PREV_ENV_COUNT=6`):** `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH`, `NEXT_PUBLIC_ENFORCE_CSP`, `NEXT_PUBLIC_SOFT_LAUNCH`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL` (values hidden).
- **Redeploy Source:** Targeted prior Git-backed Preview deployment `dpl_5qHPoqFUYAVcN4vpLctPyRk1Eta4` (`3p2bxn8v7`, commit `49a3628`) via `npx vercel redeploy dpl_5qHPoqFUYAVcN4vpLctPyRk1Eta4 --environment preview --non-interactive` so Vercel cloned `github.com/dhairya1993/maharaj-ji-ram-jyoti` directly at commit `49a3628` without uploading untracked local files.

---

## 2. Fresh Preview Deployment Details & Build Logs

| Field | Verified Value |
| :--- | :--- |
| **Deployment ID** | `dpl_ESUHkCpZwmDMJWZr8yu61ks9K4x6` |
| **Immutable Deployment URL** | `https://maharaj-ji-ram-jyoti-2eh07ear4-dhairyaparekhofficial.vercel.app` |
| **Stable Branch Preview Alias** | `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` |
| **Target Environment** | `preview` |
| **Git Branch / Ref** | `supabase-mumbai-integration` |
| **Exact Commit SHA** | `49a3628ad4577c81c8110ef80fc4184224bf6fc2` |
| **Status / Substate** | `● Ready` (`READY` / `STAGED`) |
| **Created Timestamp** | `Fri Dec 25 2026 00:15:34 GMT+0530` |
| **Build Duration** | `22s` (uncached fresh build: `Skipping build cache, deployment was triggered without cache`) |

### Observed Build Output (`vercel inspect ... --logs`)
- Cloned `github.com/dhairya1993/maharaj-ji-ram-jyoti` (`Branch: supabase-mumbai-integration`, `Commit: 49a3628`).
- Installed `398` dependencies cleanly; detected **Next.js `16.5.1`** (Turbopack).
- `next build`: Compiled in `5.0s`, TypeScript finished in `4.5s`, generated `6/6` static/dynamic routes (`/` Static, `/_not-found` Static, `/api/health` Dynamic, `/offline` Static, `/robots.txt` Static, `/sitemap.xml` Static).
- Build completed in `/vercel/output` (`19s`), deployment completed (`● Ready`), **0 build errors**.

---

## 3. Production & Protection Isolation Verification

- **Production Deployment:** Remains untouched at `dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA` (`maharaj-ji-ram-jyoti-5rxw4ph38-dhairyaparekhofficial.vercel.app`, `main` commit `15fafa0fbe040c65272024069e30b90960ccf16b`, `12d` ago).
- **Environment Counts After Rebuild:** `PROD_ENV_COUNT=18` (untouched), `PREV_ENV_COUNT=6` (Preview only), `DEV_COUNT=0` (untouched).
- **Deployment Protection & Production Branch:** Confirmed `ssoProtection = { "deploymentType": "all_except_custom_domains" }`, `passwordProtection = null`, and `productionBranch = "main"` — completely unchanged.

---

## 4. Next Step (Awaiting Separate Authorization)

Stopped after Preview rebuild verification (`C2` complete). Do not start OAuth Dashboard edits (`D1`) or Stage E Cloud Preview QA until separately authorized.

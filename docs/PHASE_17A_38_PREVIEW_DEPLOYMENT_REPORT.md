# PHASE 17A.38 — FRESH VERCEL PREVIEW DEPLOYMENT REPORT

**Result:** `PASS`  
**Date:** 2026-12-25  
**Repository:** `F:\maharaj-ji-ram-jyoti` (`github.com/dhairya1993/maharaj-ji-ram-jyoti`)  
**Vercel Project:** `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`, Org `dhairyaparekhofficial`)  
**Target Branch:** `supabase-mumbai-integration`  
**Exact Target Commit:** `6f7c776d3c0408771332d91d1bd4f1f4d7af6d54` (`docs: add 3d mala and final security audit reports`)  

---

## 1. Preflight & Duplicate-Trigger Prevention

- Verified linked Vercel project `maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`) connects to `dhairya1993/maharaj-ji-ram-jyoti` with `productionBranch: "main"`.
- Verified `origin/refs/heads/supabase-mumbai-integration` equals `6f7c776d3c0408771332d91d1bd4f1f4d7af6d54`.
- Checked existing deployments (`vercel ls maharaj-ji-ram-jyoti`) before triggering any manual build and observed that GitHub integration had already built `6f7c776d3c0408771332d91d1bd4f1f4d7af6d54` cleanly (`2m` prior). Per Step 2 instructions (*"Avoid duplicate deployment triggers. If a deployment is already building for this exact commit, monitor that deployment instead of creating another"*), verified that exact deployment instead of creating a duplicate build.
- Confirmed `6` Preview environment variables remain configured (`NEXT_PUBLIC_ENFORCE_CSP`, `NEXT_PUBLIC_ENABLE_EMAIL_AUTH`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SOFT_LAUNCH`) without disclosing values.

---

## 2. Preview Deployment Details & Build Verification

| Property | Verified Value |
| --- | --- |
| **Deployment ID** | `dpl_GZkFe2uCn9UmXXSN1bbtXCFXtZ5e` |
| **Immutable Preview URL** | `https://maharaj-ji-ram-jyoti-gldnq58to-dhairyaparekhofficial.vercel.app` |
| **Stable Branch Alias** | `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app` |
| **Target / Environment** | Preview (`target: null`, `readySubstate: "STAGED"`) |
| **Git Branch / Ref** | `supabase-mumbai-integration` |
| **Exact Commit SHA** | `6f7c776d3c0408771332d91d1bd4f1f4d7af6d54` |
| **Terminal Build Status** | `● Ready` (`READY`) |
| **Build Duration** | `19s` (`createdAt: 1798189858737` -> `ready: 1798189878470`) |

### Observed Build Log Summary (`vercel inspect ... --logs`)
- Cloned `github.com/dhairya1993/maharaj-ji-ram-jyoti (Branch: supabase-mumbai-integration, Commit: 6f7c776)`.
- Restored prior Preview cache (`ESUHkCpZwmDMJWZr8yu61ks9K4x6`), installed `8` new dependency packages (`three`, `@types/three`, and transitive types/subpackages) in `2s`.
- Detected Next.js `16.5.1` (Turbopack), ran `next build`, compiled in `4.1s`, finished TypeScript in `6.8s`, generated `6/6` routes (`/` Static, `/_not-found` Static, `/api/health` Dynamic, `/offline` Static, `/robots.txt` Static, `/sitemap.xml` Static), and completed output in `15s`.
- **Errors:** `0` fatal errors, `0` missing environment variable errors.
- **Warnings:** Non-fatal npm CLI notice `npm warn Unknown env config "cache-dir".` (no code or build warnings).

---

## 3. Production & Security Isolation Verification

| Check | Verified Unchanged Value |
| --- | --- |
| **Production Branch** | `main` |
| **Production Deployment ID** | `dpl_et1ttjRsoadY7tVj7C4DEBuUf3RA` (`13d` ago) |
| **Production Deployment URL** | `https://maharaj-ji-ram-jyoti-5rxw4ph38-dhairyaparekhofficial.vercel.app` |
| **Production Commit SHA** | `15fafa0fbe040c65272024069e30b90960ccf16b` (`refs/heads/main` unchanged) |
| **Production Aliases** | `maharaj-ji-ram-jyoti.vercel.app`, `maharaj-ji-ram-jyoti-dhairyaparekhofficial.vercel.app`, `maharaj-ji-ram-jyoti-git-main-dhairyaparekhofficial.vercel.app` |
| **Production Env Vars** | `18` variables configured and untouched |
| **Deployment Protection** | `ssoProtection: { "deploymentType": "all_except_custom_domains" }` enabled and untouched |
| **Supabase / Auth / Redirect URLs** | Untouched (zero changes performed) |

---

## 4. Next Action Hold

Stopped cleanly after Preview build verification. Ready for separate explicit authorization before Google OAuth / Supabase Redirect URL configuration or live Preview QA.

# PHASE 17A.8 — PREVIEW RELEASE PREPARATION & INTERACTIVE QA PREFLIGHT REPORT
## Maharaj Ji Ram Jyoti (`v1.0.0-rc.1`)

**Repository:** `F:\maharaj-ji-ram-jyoti` (`https://github.com/dhairya1993/maharaj-ji-ram-jyoti.git`)  
**Branch:** `supabase-mumbai-integration` (tracking `origin/supabase-mumbai-integration`)  
**Verified HEAD:** `688ba929c7461926d6e2bc64f67ab88911f7d53e` *(parent: `db554459cc2f0262904629c54840a7614e199bb7`)*  
**Execution Mode:** Strict read-only preparation and audit (`0` source/config/migration/env/Vercel/Supabase mutations).  
**Final Preview Gate Decision:** **`READY FOR PREVIEW DEPLOYMENT`** *(Note: Vercel Git integration already built `dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8` at `https://maharaj-ji-ram-jyoti-jq8qrmsbr-dhairyaparekhofficial.vercel.app` from commit `688ba92` in Soft Launch mode; ready for interactive SSO-authenticated Preview QA. Project is **NOT** Production Ready.)*

---

## 1. Executive Summary

All automated code, backup cryptography, `F-03` format-routing, soft-launch isolation, TypeScript, ESLint, and Next.js `16.5.1` build checks passed cleanly on committed HEAD `688ba929c7461926d6e2bc64f67ab88911f7d53e`.

Inspection of Vercel Preview state confirmed:
- The previously authorized Preview deployment `dpl_Cym41VHsdjyiBG8nFGFkztgTRjra` (`24h` ago) remains `● Ready`.
- Pushing commit `688ba92` to `origin/supabase-mumbai-integration` already triggered a newer Vercel Preview deployment **`dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`** (`https://maharaj-ji-ram-jyoti-jq8qrmsbr-dhairyaparekhofficial.vercel.app`, branch alias `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`, created `Sat Dec 19 2026 19:51:10 GMT+0530`, status **`● Ready`**).
- Authenticated `vercel curl` probes against `dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8` confirmed `NEXT_PUBLIC_SOFT_LAUNCH=true` is active (`/api/health` returns `configured: false`, `schemaStatus: "not_configured"`), and CSP `Content-Security-Policy-Report-Only` limits `connect-src` strictly to `'self'`.
- Both Preview URLs enforce Vercel Deployment Protection (`302` redirect to `vercel.com/sso-api`), so interactive Preview browser QA remains **BLOCKED** pending manual owner login in Vercel.

---

## 2. Git Baseline & Repository Status

Verified directly via `git rev-parse`, `git log`, `git branch -vv`, `git remote -v`, `git status --short`, and `git check-ignore -v`:

| Property | Observed Value | Verification Status |
| :--- | :--- | :--- |
| **Current Branch** | `supabase-mumbai-integration` -> `origin/supabase-mumbai-integration` | **PASS** |
| **Current HEAD** | `688ba929c7461926d6e2bc64f67ab88911f7d53e` (`Harden auth, backup encryption, soft-launch isolation, and release readiness`) | **PASS** |
| **Parent Commit** | `db554459cc2f0262904629c54840a7614e199bb7` | **PASS** |
| **Staged Changes / Modified Tracked Files** | `0` staged, `0` modified tracked | **PASS** |
| **Untracked Files (prior to this report)** | `1` (`docs/PHASE_17A_7_2_INDEPENDENT_BACKUP_REAUDIT_REPORT.md`) | **PASS** |
| **Untracked Files (after this report)** | `2` (`+docs/PHASE_17A_8_PREVIEW_PREFLIGHT_REPORT.md`) | **PASS** |
| **Ignored Sensitive Files** | `.env.local` (Exists `True`, `.gitignore:5`), `.vercel` (Exists `True`, `.gitignore:12`) | **PASS** |

### Release Documentation Cross-Check Findings
- [`docs/PHASE_17A_7_2_INDEPENDENT_BACKUP_REAUDIT_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_7_2_INDEPENDENT_BACKUP_REAUDIT_REPORT.md): Accurate against HEAD `688ba92` (`83/83` tests, `0` lint errors, `7` warnings).
- [`docs/PHASE_17A_7_1_BACKUP_PARSER_REMEDIATION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_7_1_BACKUP_PARSER_REMEDIATION_REPORT.md): Accurate remediation details; Section 10 references pre-commit baseline `db554459` (`54` dirty entries), which has since been committed as `688ba92`.
- `docs/PHASE_17A_6_UAT_FINAL_RELEASE_GATE_REPORT.md`: **Does not exist on disk** (`False`); Phase 17A.6 UAT outcomes were reported in-session prior to commit `688ba92`.
- [`docs/BACKUP_AND_RECOVERY.md`](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md#L35): Minor drift noted earlier (`scrypt N=16384` text vs actual `N=32768` in [`lib/backup-crypto.js:13`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js#L13)).

---

## 3. Automated Validation Results (Commit `688ba92`)

Executed cleanly without modifying application files:

| Check | Command | Actual Output | Status |
| :--- | :--- | :--- | :--- |
| **Backup Security Tests** | `node --test tests/backup-crypto.test.mjs` | `6` passed, `0` failed, `0` skipped (`2.49s`) | **PASS** |
| **Full Automated Suite** | `npm test` | `83` passed, `0` failed, `0` skipped (`2.72s`) | **PASS** |
| **TypeScript Typecheck** | `npm run typecheck` | `0` errors (`tsc --noEmit`) | **PASS** |
| **ESLint** | `npm run lint` | `0` errors, `7` pre-existing `react-hooks/set-state-in-effect` warnings | **PASS** |
| **Production Build** | `npm run build` | Compiled & generated `/`, `/_not-found`, `/api/health`, `/offline`, `/robots.txt`, `/sitemap.xml` | **PASS** |

---

## 4. Soft-Launch Isolation Findings (`NEXT_PUBLIC_SOFT_LAUNCH=true`)

Distinguishing **Verified Behavior** *(executed via automated unit tests + live `vercel curl` probes on `dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`)* vs. **Code Inspection**:

| Control | Evidence Level | Finding |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SOFT_LAUNCH=true` precedence | **Verified (`tests/soft-launch.test.mjs` + live Preview `/api/health`)** | Overrides Supabase config cleanly (`configured: false`, `schemaStatus: "not_configured"`). |
| No Supabase client init / zero requests | **Verified (`tests/soft-launch.test.mjs` + live Preview headers/health)** | `getSupabaseBrowserClient()` returns `null`; CSP `connect-src 'self'`; zero `fetch` calls. |
| Auth, Google OAuth, Signup & Recovery disabled | **Verified (`tests/soft-launch.test.mjs` + Code Inspection)** | All client helpers gate on `getSupabaseBrowserClient()`; `AccountControl` renders `softLaunchSetup`; Google OAuth remains hidden/flagged off (`lib/supabase-browser.ts:150-153`). |
| Cloud Jaap, Guest Import, Mala Reset, Offline Queue Flush disabled | **Verified (`tests/soft-launch.test.mjs` + Code Inspection)** | `recordCloudJaap`, `importGuestSnapshot`, `resetCloudCurrentMala`, `loadCloudJaapStats` gate on `getSupabaseBrowserClient()`, and `ram-jyoti-app.tsx:144` bypasses session initialization (`session` stays `null`). |
| Global stats, Cloud Sankalp, Ram Wall, Admin Moderation & Delete disabled | **Verified (`tests/soft-launch.test.mjs` + Code Inspection)** | `fetchGlobalJaapTotals` returns `not_configured`; `PhaseFiveTools:71` pauses cloud RPCs and shows soft-launch notices; `PhaseSixAdmin:49` disables `Check pending entries`. |
| CSP `connect-src 'self'` restriction | **Verified (`vercel curl -I /` + `lib/csp.js:17-28`)** | Live Preview header confirms `connect-src 'self'` without Supabase origin. |
| Local devotional features remain operational | **Verified (`tests/soft-launch.test.mjs`, `jaap.test.mjs` + Code Inspection; Interactive DOM click on `688ba92` `NOT TESTED`)** | Guest Jaap, 108 Mala, Digital Jyoti, Daily Seva, Bhakti Library, Journal, Mantra Audio, Darshan Gallery, Hanuman Bhakti, local backup/restore, and `/offline` SW routes are preserved intact. |

---

## 5. Backup Security Regression Findings

Verified via [`tests/backup-crypto.test.mjs`](file:///f:/maharaj-ji-ram-jyoti/tests/backup-crypto.test.mjs) (`6/6` PASS on commit `688ba92`) and code audit of [`lib/personal-backup.js`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js) & [`components/phase-five-tools.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx):

- **Encrypted-First Detection:** `MRJ-PERSONAL-BACKUP-V1` and all cryptographic marker keys (`format`, `version`, `kdf`, `salt`, `iv`, `ciphertext`, `hmac`, `sha256`) strictly precede legacy `exportVersion` routing (`personal-backup.js:285-317`).
- **Bypass & Ambiguity Rejection:** Injected `exportVersion: 1` (with or without passphrase), wrong `product`/`version`/`kdf`, missing `format`, unknown extra keys, and mixed legacy/crypto payloads are rejected (`0` bypasses across `18` adversarial vectors).
- **Legacy `v1` & Required `jaap`:** Valid `exportVersion: 1` backups restore cleanly and remain idempotent; missing/array/non-integer `jaap` payloads fail closed.
- **Transaction Safety & Zero Leakage:** [`executePersonalBackupRestore`](file:///f:/maharaj-ji-ram-jyoti/lib/personal-backup.js#L387-L430) preserves exact `Parse -> Decrypt/Integrity Verify -> Validate -> Confirm Overwrite -> Storage Write` ordering (`0` overwrite prompts on rejected imports; `0` state mutations on error or Cancel), and [`components/phase-five-tools.tsx:141,172`](file:///f:/maharaj-ji-ram-jyoti/components/phase-five-tools.tsx#L141) clears `backupPassphrase` inside `finally`.

---

## 6. Vercel Preview Configuration Preflight

Inspected via [`.vercel/project.json`](file:///f:/maharaj-ji-ram-jyoti/.vercel/project.json), `vercel ls`, `vercel inspect`, `vercel env ls`, `vercel curl`, and unauthenticated `curl`:

| Check | Status | Observed Evidence |
| :--- | :--- | :--- |
| **Local Project Linkage** | **PASS** | Linked to `dhairyaparekhofficial/maharaj-ji-ram-jyoti` (`prj_4ykKwQHFCKCwBUTEBiUH0Qxk8ycN`, `team_UgExkEWPMQgOKRRSP66AQYtF`). |
| **Previous Preview (`dpl_Cym41VHsdjyiBG8nFGFkztgTRjra`)** | **PASS (Superseded)** | `https://maharaj-ji-ram-jyoti-4dx2na9qc-dhairyaparekhofficial.vercel.app` (`● Ready`, created `24h` ago, pre-`688ba92`). |
| **Latest Auto-Built Preview (`dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`)** | **PASS** | Built from commit `688ba92` (`Sat Dec 19 2026 19:51:10 GMT+0530`, `● Ready`) at `https://maharaj-ji-ram-jyoti-jq8qrmsbr-dhairyaparekhofficial.vercel.app` (alias `https://maharaj-ji-ram-jyoti-git-supabase-6eb79a-dhairyaparekhofficial.vercel.app`). |
| **Preview Environment Isolation** | **PASS** | `vercel env ls` confirms **only `NEXT_PUBLIC_SOFT_LAUNCH`** is configured for `Preview` (all `NEXT_PUBLIC_SUPABASE_*` & secret vars remain scoped to `Production` only). |
| **Live Preview Soft-Launch Probe (`vercel curl`)** | **PASS** | `/api/health` returned `supabase.configured: false, schemaStatus: "not_configured"`; `GET /` HTTP `200` returned `X-Robots-Tag: noindex`, `Content-Security-Policy-Report-Only` with `connect-src 'self'`, `X-Frame-Options: DENY`, `HSTS`. |
| **Deployment Protection (Vercel SSO)** | **BLOCKED (Expected)** | Unauthenticated `curl` returns HTTP `302` redirect to `vercel.com/sso-api` — interactive browser verification requires owner Vercel login. |

---

## 7. Domain & SEO Readiness

Inspected [`.env.local`](file:///f:/maharaj-ji-ram-jyoti/.env.local) *(key presence only)*, [`lib/site-url.js`](file:///f:/maharaj-ji-ram-jyoti/lib/site-url.js), [`lib/seo.js`](file:///f:/maharaj-ji-ram-jyoti/lib/seo.js), [`app/layout.tsx`](file:///f:/maharaj-ji-ram-jyoti/app/layout.tsx), [`app/robots.ts`](file:///f:/maharaj-ji-ram-jyoti/app/robots.ts), [`app/sitemap.ts`](file:///f:/maharaj-ji-ram-jyoti/app/sitemap.ts), [`public/manifest.webmanifest`](file:///f:/maharaj-ji-ram-jyoti/public/manifest.webmanifest), and [`public/sw.js`](file:///f:/maharaj-ji-ram-jyoti/public/sw.js):

| SEO / PWA Item | Status | Observed State |
| :--- | :--- | :--- |
| **`NEXT_PUBLIC_SITE_URL`** | **BLOCKED** | `<empty>` in `.env.local` and unset on Vercel Preview (intentionally uninvented). |
| **`metadataBase` & `<link rel="canonical">`** | **BLOCKED** | Conditionally omitted while `getPublicSiteUrl()` is `null` (`app/layout.tsx:16,22`). |
| **`/sitemap.xml` URLs** | **BLOCKED** | Returns `[]` until `NEXT_PUBLIC_SITE_URL` is set (`app/sitemap.ts:5-6`). |
| **`/robots.txt` Sitemap Directive** | **BLOCKED** *(Rules `PASS`)* | `allow: '/'`, `disallow: ['/api/', '/offline']` active; `sitemap:` line omitted until `NEXT_PUBLIC_SITE_URL` is set (`app/robots.ts:7-8`); Preview correctly sends `X-Robots-Tag: noindex`. |
| **Open Graph URL/Images, Twitter Images & JSON-LD `url`** | **BLOCKED** *(Core OG/JSON-LD `PASS`)* | Title, description, `WebSite` JSON-LD schema, and locales (`hi_IN`, `en_IN`, `gu_IN`) render safely; domain-qualified URLs/images stay omitted until domain confirmation. |
| **PWA Manifest & Service Worker URLs** | **PASS** | Uses root-relative URLs (`/`, `/offline`, `/manifest.webmanifest`, `/icon-192.png`, `/icon-512.png`, `/favicon.svg`, `/apple-icon.png`) — works cleanly across Preview & custom origins. |

---

## 8. Interactive QA Checklist (Prepared for Preview `dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`)

All interactive browser checks below are marked **`BLOCKED` / `NOT TESTED`** against the live Vercel Preview (`dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`) because Vercel SSO prevents unauthenticated automated browser access. Execute after signing into Vercel in an incognito/isolated browser profile at `https://maharaj-ji-ram-jyoti-jq8qrmsbr-dhairyaparekhofficial.vercel.app`:

### A. Core Experience
- [ ] **Homepage loads (`HTTP 200`, zero blank screens):** `BLOCKED` (Vercel SSO) / `NOT TESTED` interactively on `dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8` *(SSR HTTP `200` confirmed via `vercel curl`)*.
- [ ] **Neem Karoli Baba dedication & Maharaj Ji portrait visible (`श्री नीम करोली बाबा महाराज जी` / `एक विश्व, एक संकल्प, एक नाम — श्री राम`):** `NOT TESTED` interactively on `dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`.
- [ ] **Navigation & section links (`#jaap`, `#maharaj`, `#darshan-gallery`, `#hanuman-bhakti`, `#sankalp`, `#bhakti-library-expanded`, `#mantra-audio`) work:** `NOT TESTED` on Preview.

### B. Jaap
- [ ] **Jaap counter increments (`1` tap = `+1`):** `NOT TESTED` on Preview *(Unit & local pre-`688ba92` UAT `PASS`)*.
- [ ] **Mala completes at `108` (`totalMala: 1`, `currentMalaCount: 0`):** `NOT TESTED` on Preview.
- [ ] **Digital Jyoti modal illuminates after completion (`totalJyoti: 1`):** `NOT TESTED` on Preview.
- [ ] **Local persistence survives full browser reload:** `NOT TESTED` on Preview.

### C. Backup and Restore (Verify Post-`F-03` Fix on `688ba92`)
- [ ] **Encrypted backup download (`MRJ-PERSONAL-BACKUP-V1`, non-plaintext JSON, passphrase cleared after download):** `NOT TESTED` interactively on `dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`.
- [ ] **Valid encrypted backup restores cleanly in clean profile:** `NOT TESTED` on Preview.
- [ ] **Wrong passphrase rejected cleanly AND `#backup-passphrase-input` clears on error (`finally`):** `NOT TESTED` on Preview.
- [ ] **Tampered backup + encrypted envelope with injected `exportVersion: 1` rejected without overwrite prompt or data loss:** `NOT TESTED` on Preview.
- [ ] **Cancel overwrite confirmation (`window.confirm`) preserves all existing local data (`108` stays `108`):** `NOT TESTED` on Preview.

### D. Devotional Features
- [ ] **Bhakti Library search, bookmark toggle & saved-only filter:** `NOT TESTED` on Preview.
- [ ] **Darshan Gallery lightbox open/close:** `NOT TESTED` on Preview.
- [ ] **Hanuman Bhakti section (`श्री हनुमते नमः` image & devotional readings):** `NOT TESTED` on Preview.
- [ ] **Daily Seva inspiration card & share/copy button:** `NOT TESTED` on Preview.
- [ ] **Bhakti Journal daily completion toggle, reflection save & streak counter:** `NOT TESTED` on Preview.
- [ ] **Mantra Audio & Japa Pacer controls (`Play`, `Stop`, `Restart`, repeat count):** `NOT TESTED` on Preview.

### E. Account & Cloud Isolation
- [ ] **Account modal shows soft-launch notice with no login/signup/recovery/Google OAuth buttons:** `NOT TESTED` on Preview.
- [ ] **Cloud Sankalp, Community Ram Wall, Global Stats & Seva Moderation display soft-launch paused notices / disabled buttons:** `NOT TESTED` on Preview.
- [ ] **DevTools Network tab confirms `0` requests to `*.supabase.co`:** `NOT TESTED` on Preview.

### F. Responsive & PWA
- [ ] **`320px`, `375px`, `768px`, `1024px`, `1440px` viewports render with `0px` horizontal overflow (`documentElement.scrollWidth <= innerWidth`):** `NOT TESTED` on Preview.
- [ ] **Service Worker (`maharaj-ji-ram-jyoti-shell-v5`) registers cleanly over HTTPS:** `NOT TESTED` on Preview.
- [ ] **Offline reload (`/` loads cached state) & `/offline` trilingual fallback page render properly:** `NOT TESTED` on Preview.
- [ ] **Zero React hydration (#418) or console JS errors:** `NOT TESTED` on Preview.

---

## 9. Security & Operational Risks

| Risk / Finding | Classification | Summary |
| :--- | :--- | :--- |
| **Vercel Preview SSO Gate (`302` to `vercel.com/sso-api`)** | **BLOCKED** *(Interactive QA)* | Protects pre-release Preview from unauthenticated public indexing (`X-Robots-Tag: noindex` also set), requiring owner sign-in for Section 8 QA. |
| **Canonical Domain (`NEXT_PUBLIC_SITE_URL`) Unset** | **BLOCKED** *(SEO / Production)* | Prevents canonical URL, `sitemap.xml`, and Auth redirect finalization until confirmed domain is supplied. |
| **CSP `Report-Only` With `'unsafe-inline'`** | **ACCEPTED RISK** *(Non-Enforcing)* | Zero XSS sinks (`0` `dangerouslySetInnerHTML`/`innerHTML`); nonce `proxy.ts` migration remains deferred for full release. |
| **Remaining `7` ESLint `set-state-in-effect` Warnings** | **ACCEPTED RISK** | Pre-existing SSR hydration / reset hooks; `0` functional errors. |
| **Production Environment & Cloud DB Unvalidated** | **BLOCKED** *(Full Production)* | Cloud staging slot unavailable (`2/2` Free tier), remote Mumbai migration `20261218201500` pending, email inbox & mobile hardware PWA QA not yet executed. |

---

## 10. Exact Blockers

1. **Before Public Preview Sign-Off:** Interactive owner browser verification (behind Vercel SSO) against `https://maharaj-ji-ram-jyoti-jq8qrmsbr-dhairyaparekhofficial.vercel.app` (`dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`) covering Section 8 Checklist (`A`–`F`).
2. **Before Any Public Domain / Production Soft Launch:** Confirmed domain in `NEXT_PUBLIC_SITE_URL`, user approval to deploy/promote Production in Vercel (`NEXT_PUBLIC_SOFT_LAUNCH=true` if soft-launching first), and clean commit/push of remaining audit docs if desired.
3. **Before Full Cloud Production Launch:** Provision isolated Supabase staging, verify migrations `0001–20261218201500` + live email confirmation/recovery (`mailer_autoconfirm = false`) + encrypted DR drill, apply `20261218201500` to Mumbai (`tbxnnhmkwtohcxlwhzza`), and complete real-device HTTPS PWA offline QA.

---

## 11. Final Release Gate

| Release Dimension | Status |
| :--- | :--- |
| **Git & Source Code Readiness (Commit `688ba92`)** | **PASS** |
| **Automated Tests, Typecheck, Lint & Build** | **PASS** |
| **Soft-Launch Isolation (`NEXT_PUBLIC_SOFT_LAUNCH=true`)** | **PASS** |
| **Backup Security & `F-03` Fix Integrity** | **PASS** |
| **Vercel Preview Env & Live Soft-Launch Health (`dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`)** | **PASS** |
| **Interactive Browser QA on Preview (`dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8`)** | **BLOCKED** *(Vercel SSO)* |
| **Domain-Dependent Canonical SEO (`NEXT_PUBLIC_SITE_URL`)** | **BLOCKED** *(No Domain Set)* |
| **Full Cloud Production Launch** | **BLOCKED** *(NOT Production Ready)* |

### Overall Preview Preflight Decision

**`READY FOR PREVIEW DEPLOYMENT`**

*(Specifically: Committed HEAD `688ba929c7461926d6e2bc64f67ab88911f7d53e` meets every technical prerequisite for an isolated Soft Launch Vercel Preview, and Vercel Git integration has already created `dpl_G47tCAnfkqDfHk3Lgb6nDJTZY3Z8` at `https://maharaj-ji-ram-jyoti-jq8qrmsbr-dhairyaparekhofficial.vercel.app` from that commit — no redundant manual redeploy is needed unless you commit new documentation or request a fresh build. Do **not** promote to Production until explicit approval and remaining blockers are resolved.)*

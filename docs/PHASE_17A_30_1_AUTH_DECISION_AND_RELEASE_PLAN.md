# Phase 17A.30.1 — Authentication Decision & Safe Staged Release Plan

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Branch:** `supabase-mumbai-integration` (`921571fa420180162d7b5baabd4b8b0b19e4a954` + preserved Phase 17A.17–17A.30 workspace updates)  
**Target Supabase Project:** `tbxnnhmkwtohcxlwhzza` (`ap-south-1`, Mumbai, Free Plan)  
**Canonical / Production URL:** `https://maharaj-ji-ram-jyoti.vercel.app`  
**Source Baseline:** [PHASE_17A_30_RELEASE_CANDIDATE_REPORT.md](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_30_RELEASE_CANDIDATE_REPORT.md) (Section 3) & [PHASE_17A_15_ZERO_COST_EMAIL_DELIVERY_FEASIBILITY_REPORT.md](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_15_ZERO_COST_EMAIL_DELIVERY_FEASIBILITY_REPORT.md)  
**Date:** 2026-12-24  
**Execution Boundary:** Strictly planning and documentation only. Zero files overwritten/deleted, zero Git resets/commits/pushes/merges, zero Vercel changes/deployments, zero Supabase SQL writes/Auth changes, and zero secrets accessed or disclosed.

---

## 1. Comprehensive Review of Authentication Options (A / B / C / D)

Current live Mumbai `/auth/v1/settings`: `external.email = true`, `disable_signup = false`, `mailer_autoconfirm = false`, `external.anonymous_users = false`, `external.google = false`, `phone = false`. Supabase built-in SMTP restricts email delivery to organization team members only (`email_address_not_authorized`).

### 1.1 Exact Option Names from Phase 17A.30 Section 3
- **Option A:** `Option A: Guest-Only Temporary Public Launch (localStorage + Global read-only view)`
- **Option B:** `Option B: Google OAuth (external.google = true, NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true)`
- **Option C:** `Option C: Email/Password + Custom SMTP (Brevo / Resend + Custom Domain)`
- **Option D:** `Option D: Anonymous Auth + Cloudflare Turnstile (external.anonymous_users = true)`

### 1.2 Ten-Criteria Evaluation Matrix

| Criterion | Option A: Guest-Only Temporary Public Launch | Option B: Google OAuth | Option C: Email/Password + Custom SMTP | Option D: Anonymous Auth + Cloudflare Turnstile |
| :--- | :--- | :--- | :--- | :--- |
| **1. Initial & Recurring Cost (INR)** | **`₹0` initial / `₹0/mo` recurring.** | **`₹0` initial / `₹0/mo` recurring** (Google Cloud OAuth consent/client & Supabase provider are free; supports `*.vercel.app`). | **`~₹500–₹1,000/yr` domain registration** + **`₹0/mo`** (Brevo `300/day` or Resend `100/day`). **Cannot be ₹0** on `*.vercel.app` because SPF/DKIM/DMARC DNS records require domain ownership. | **`₹0` initial / `₹0/mo` recurring** (Supabase Free Anonymous Sign-ins + Cloudflare Turnstile Free tier). |
| **2. Email Signup & Password Recovery** | **Blocked / Not supported publicly.** Public email confirmation and Forgot Password emails fail on built-in SMTP (`email_address_not_authorized`). | **Email signup/reset remain blocked publicly** unless paired with Option C. Google Sign-In delegates credential verification & password recovery to the user's Google Account. | **Full native support.** Confirmation (`mailer_autoconfirm = false`), `emailRedirectTo`, and Forgot Password recovery work for all email providers. | **Not supported standalone.** Anonymous accounts have no email/password; linking an email later still requires Option B or Option C. |
| **3. Guest Jaap Without Mandatory Visible Login** | **Yes (`localStorage`).** Immediate 1-tap chanting with `108` Mala = `1` Jyoti, IST 7-day history, offline persistence, and `MRJBKUP1` backup/restore. | **Yes (`localStorage`).** Guest chanting works immediately without sign-in; Google Sign-In remains strictly optional for cloud features. | **Yes (`localStorage`).** Guest chanting remains open and optional; Email account upgrades work via transfer modal. | **Partial / Architecture Uncertainty:** Code skips silent background `signInAsGuestAnonymously()` when Turnstile is active (`ram-jyoti-app.tsx`), because Turnstile requires interactive widget completion; turning on anonymous auth without Turnstile weakens abuse defense. |
| **4. Anonymous Supabase Auth Requirements** | None (`external.anonymous_users = false`). | None (`external.anonymous_users = false` recommended unless Option D is carefully added later). | None (`external.anonymous_users = false`). | Must enable **Anonymous Sign-ins** (`external.anonymous_users = true`) in Supabase Auth Providers and pair with Turnstile + periodic cleanup of abandoned anonymous `auth.users` rows. |
| **5. Google OAuth Requirements** | None (`external.google = false`). | Create Google Cloud OAuth 2.0 Web Client (`https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`), switch OAuth Consent Screen to **External / Production** (non-sensitive scopes `openid`/`email`/`profile`), add Client ID + Secret in Supabase Dashboard, set `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true` in Vercel. | None (`external.google = false`). | Only needed if paired with Option B to allow guests to permanently convert their anonymous UUID to a registered cross-device account. |
| **6. Cloudflare Turnstile Requirements** | None. | Optional (useful only if non-Google email forms stay interactive; unnecessary for Google's own OAuth sign-in screen). | **Strongly recommended (`₹0`)** to protect Brevo/Resend `100–300/day` email quotas against automated signup/reset abuse. | **Mandatory for security.** Free Plan caps (`50,000` MAUs, `500 MB` DB) are exposed to bot flooding if `external.anonymous_users = true` without CAPTCHA enforcement. |
| **7. Security & Abuse Prevention** | Minimal surface: zero unauthenticated DB writes; public RPCs return aggregate totals / moderated entries only. | High: Google verifies email ownership before issuing JWTs; avoids password-reuse & HIBP risks on Supabase Free Plan; preserves `mailer_autoconfirm = false`. | Strong once paired with SPF/DKIM/DMARC + Turnstile; HIBP leaked password protection remains unavailable on Supabase Free Plan (`ACCEPTED RISK`, 8-char minimum enforced). | **Unsafe without interactive CAPTCHA.** Even with Turnstile, Supabase Free DB limits risk bloat from high anonymous churn; requires careful UX and monitoring. |
| **8. Cross-Device Account Recovery** | **None.** Device-only `localStorage` + manual encrypted file (`MRJBKUP1`) export/import. | **Full Cloud Recovery.** Signing in with Google on any device restores Cloud Jaap, `108` Mala/Jyoti, Cloud Sankalp, Ram Wall submissions, and transfer history. | **Full Cloud Recovery** via Email + Password login and self-service Forgot Password recovery link. | **None while anonymous.** Clearing browser site data loses anonymous session UUID permanently unless linked earlier to Option B or Option C. |
| **9. UX for Indian & International Visitors** | 1-tap instant devotion (`en`/`hi`/`gu`), zero onboarding friction, but Cloud Sankalp / Ram Wall submissions stay locked behind unavailable signup. | **Very strong in India & globally** (near-universal Google Account presence on Android/Chrome), 1-tap login with zero password/OTP wait; users without Google cannot sign in unless Option C exists. | Universal across any email provider (`Gmail`, `iCloud`, `Outlook`, corporate), though confirmation emails add multi-step friction and risk spam-folder delays. | Smooth seamless continuity when unchallenged, **but adding mandatory Turnstile challenges before anonymous Jaap adds friction** on mobile 1-tap devotion. |
| **10. Operational Complexity & Launch Risks** | Lowest complexity. **Launch risk:** Visitors see Sign-in/Cloud Sankalp/Ram Wall prompts they cannot register for publicly. | Low complexity (`₹0`). **Launch risk / uncertainty:** If Email Signup / Forgot Password controls remain shown in `AccountControl` while built-in SMTP rejects public emails, users hitting Email Signup will experience failed confirmation emails unless those controls are cleanly gated off (`Option C` off) or switched clearly to Google-only UI. | High complexity (custom domain purchase, DNS TXT setup, Brevo/Resend sender review, daily email quota monitoring). **Risk:** `100–300/day` quota saturation during festival spikes. | Medium-high complexity (Turnstile + anonymous UX conflict, abandoned row bloat). **Risk:** Hitting `50,000` MAU / `500 MB` limits or silent failure loop (latter already mitigated locally by `anonBootstrapDisabledRef`). |

> **Uncertainty Note:** For **Option B (Google OAuth)**, Google Cloud OAuth Consent Screen publishing can require a brief verification check if custom branding logo or homepage domain mismatch triggers review (`https://maharaj-ji-ram-jyoti.vercel.app` privacy/home links and non-sensitive `email`/`profile`/`openid` scopes usually pass immediately, though exact Google Console review timing is external to this repo). For **Option D**, Supabase applies Turnstile globally when enabled in Auth Attack Protection, which prevents silent background `signInAnonymously()` without a visible CAPTCHA prompt unless the client UI explicitly captures a Turnstile token first.

---

## 2. Recommended Authentication Strategy & Rationale

### Recommended Architecture: **Hybrid `Option B (Google OAuth)` + `localStorage` Guest Jaap (Zero-DB-Risk Guest Mode)**

Evaluating all six stated priorities strictly:
1. **`₹0` recurring cost wherever feasible:** Achieved completely (`₹0` initial, `₹0/mo` recurring across Vercel Hobby + Supabase Free + Google OAuth).
2. **Secure Guest Jaap:** Preserved safely via local-device `localStorage` (`108` Mala = `1` Digital Jyoti, IST daily tracking, offline persistence, `MRJBKUP1` encrypted backup/restore) with **zero risk of anonymous `auth.users` bot flooding** (`external.anonymous_users` stays `false`).
3. **Registered user account recovery:** Full cross-device recovery for Cloud Jaap, Cloud Sankalp, Ram Naam Wall, and Guest-to-Registered merge (`transfer_guest_jaap_to_account`), backed by Google Account security and recovery.
4. **No unnecessary paid domain or SMTP dependency:** Eliminates the `~₹500–₹1,000/yr` custom domain and external Brevo/Resend SMTP requirement unless/until Email+Password public registration is funded later.
5. **Preserve existing website features:** Preserves Guest Jaap, Global Totals, Darshan, Hanuman Bhakti, Bhakti Library, Journal, Mantra Audio, Encrypted Backups, Cloud Sankalp, Moderated Ram Wall, Admin Moderation (`app_metadata.role`), and Guest-to-Account Transfer. *(Already deployed team/owner accounts continue working; existing Email+Password + Recovery code stays intact in the repo behind feature configuration for future Option C upgrade.)*
6. **Avoid weakening security to achieve launch:** `mailer_autoconfirm` remains strictly `false`, RLS and `SECURITY DEFINER` protections stay `100%` intact, and unguarded anonymous auth is not turned on.

### Honest Trade-Offs & Features That Cannot Work Under This Recommendation

| Capability / Limitation Under Pure `₹0` Hybrid Option B | Impact & Required Local Mitigation Before Public Launch |
| :--- | :--- |
| **1. Public Email+Password Self-Signup & Forgot Password Emails Cannot Deliver (`Option C` off)** | Supabase built-in SMTP rejects non-team recipients. **Important Pre-Launch UX Action:** Before launching publicly with Google-only Auth, add a clean local env flag (e.g., `NEXT_PUBLIC_ENABLE_EMAIL_AUTH=false` when SMTP isn't configured) in `AccountControl` so visitors see **Continue with Google** without broken Email Signup / Forgot Password failures, while keeping existing Email+Password + Recovery code preserved for future `Option C` activation. |
| **2. Guest Jaap Does Not Sync Anonymously Across Sessions (`Option D` deferred)** | Unauthenticated visitors' Jaap counts stay stored in device `localStorage` (not in Supabase `auth.users`) until they sign in with Google and use the conflict-safe `transfer_guest_jaap_to_account` prompt. Clearing browser storage clears local guest counts unless backed up via `MRJBKUP1` JSON export. |
| **3. Non-Google Account Visitors** | Visitors without a Google Account retain full access to local Guest Jaap, Darshan, Hanuman Bhakti, Library, Journal, Audio, and public Global Totals/Wall viewing, but cannot create a cloud-synced registered profile without Google Sign-In (until `Option C` domain+SMTP is added). |

*(Note: If universal non-Google Email+Password registration at launch is preferred over `₹0`, choose **Option C + Custom Domain (`~₹500–₹1,000/yr`) + Cloudflare Turnstile (`₹0`)** — all client/recovery/Turnstile support is already built in `lib/supabase-browser.ts` & `components/account-control.tsx`.)*

---

## 3. Staged Safe Release Plan (`Stage A` – `Stage F`)

No stage below has been executed yet; each transition requires explicit user review and approval.

### Stage A — Final Local Git Review & Secret Scan (Read-Only Local Prep)
- **Scope:** Inspect full `git status --short` (`16 M`, `18 ??`), full `git diff`, `.gitignore` rules, `.env.example`, `docs/`, `supabase/migrations/`, and verify zero tokens/passwords/URIs exist in tracked/untracked candidate files (keeping `.env.local` untracked). Re-verify `npm test` (`110/110`), `typecheck`, `lint`, and `build`. Also confirm whether `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` UI flag should be added before Stage B if pure Option B is chosen.
- **Prerequisites:** Phase 17A.30.1 review complete; user confirms chosen Auth option (Option B vs Option C) and commit cleanup preference (keep or omit `docs/PHASE_17A_*` reports from commit).
- **Risks:** Accidental inclusion of `.env.local` or local temporary artifacts if wildcard staging is used blindly (`git add -A` avoided in favor of explicit path staging).
- **Rollback:** Zero permanent state mutated; working tree untouched.
- **Exact Approval Required:** *"Approve Stage A secret/diff verification (and optional Option B email-form UI flag edit if chosen)."*

### Stage B — Explicitly Approved Git Commit & Branch Push (`supabase-mumbai-integration` Only)
- **Scope:** Stage reviewed release files cleanly by explicit path into logical commits on branch `supabase-mumbai-integration` and `git push origin supabase-mumbai-integration`. Never touch `main`.
- **Prerequisites:** Clean Stage A scan + passing `npm test`, `typecheck`, `lint`, `build`.
- **Risks:** Pushing unintended local files or noisy commit history; mitigated by presenting exact staged file list prior to `git commit`.
- **Rollback:** Local/remote branch revert via `git revert <commit>` (no destructive `reset --hard` or force push).
- **Exact Approval Required:** *"Approve committing reviewed files on branch `supabase-mumbai-integration` and pushing to `origin/supabase-mumbai-integration` (do not touch `main`)."*

### Stage C — Explicitly Approved Vercel Preview Configuration & Preview Deploy
- **Scope:** Configure Vercel **Preview** environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SOFT_LAUNCH=false`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true` [if Option B], `NEXT_PUBLIC_TURNSTILE_SITE_KEY` [if used], `NEXT_PUBLIC_ENFORCE_CSP=false`), leaving `POSTGRES_*` & `SUPABASE_SERVICE_ROLE_KEY` out of Preview client vars and leaving **Production `main`** untouched. Deploy latest `supabase-mumbai-integration` to Vercel Preview.
- **Prerequisites:** Stage B push succeeded; Mumbai `12` migrations & `/api/health` compatible; QA access method chosen (Vercel team session or **Protection Bypass for Automation** secret rather than disabling Preview Protection globally).
- **Risks:** Exposing unverified Preview publicly if Deployment Protection is removed carelessly; mitigate by keeping Protection enabled + using Protection Bypass / Vercel login for QA + verifying `noindex` (`isPreviewDeployment() === true`, `/robots.txt` `Disallow: /`).
- **Rollback:** Restore Preview `NEXT_PUBLIC_SOFT_LAUNCH=true` and redeploy `1ya5f6zbd` / prior Preview deployment.
- **Exact Approval Required:** *"Approve updating Vercel Preview environment variables (`NEXT_PUBLIC_SOFT_LAUNCH=false`, public Supabase URL/key, Auth flags) and deploying a Preview build from `supabase-mumbai-integration`."*

### Stage D — Auth Provider & Turnstile Configuration (Separate Approval Only)
- **Scope:** Configure Supabase Mumbai Authentication Dashboard settings strictly matching the user's approved choice:
  - **If Option B:** Create Google Cloud OAuth Web Client (`https://tbxnnhmkwtohcxlwhzza.supabase.co/auth/v1/callback`), enable Google Provider in Supabase Auth, verify **URL Configuration** (`Site URL`: `https://maharaj-ji-ram-jyoti.vercel.app`, **Redirect URLs**: allowlist exact Production + approved Preview URLs). Keep `mailer_autoconfirm = false` and `external.anonymous_users = false`.
  - **If Option C (later / if domain bought):** Configure verified domain + Brevo/Resend Custom SMTP + Cloudflare Turnstile site/secret keys (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`).
- **Prerequisites:** Stage C Preview URL known for Redirect URL allowlisting; explicit written approval of Option B (or C).
- **Risks:** Misconfigured Redirect URLs blocking PKCE login callback; overly broad wildcard redirects (`https://*.vercel.app` unsafe vs explicit Preview/Prod patterns).
- **Rollback:** Disable `external.google` / Turnstile / custom SMTP immediately in Supabase Auth Dashboard without touching database tables or existing user data.
- **Exact Approval Required:** *"Approve enabling [Google OAuth / Custom SMTP / Turnstile] in Supabase Auth (`tbxnnhmkwtohcxlwhzza`) and setting URL allowlists for Production + Staging Preview."*

### Stage E — Disposable-Account Cloud QA on Preview (Phase 17A.31, Explicit Approval Only)
- **Scope:** Execute end-to-end live browser QA against Vercel Preview using **strictly disposable synthetic test accounts** (never owner UUID `ee39763e-a89c-42ed-b323-0a65b9a7ad96`):
  - Guest Jaap (`localStorage`, `108` Mala = `1` Diya, offline continuity, no auth errors/spam).
  - Registered Login & Logout (PKCE flow, session reload persistence).
  - Cloud Jaap Batch Sync, Cross-Device Reload, `reset_current_mala`, Offline Queue & Reconnect Sync.
  - Guest-to-Registered Transfer modal (`Combine both`, `Keep account`, `Decide later`) verifying zero duplicate counts or silent overwrites.
  - Cloud 40-day Sankalp, Moderated Community Ram Wall (pending isolation + approved visibility), Admin authorization (`42501` negative check on non-admin), `MRJBKUP1` encrypted backup/restore.
  - Mobile (`320px`/`375px`) & Desktop responsiveness, `/offline`, Error Boundaries, Preview `robots.txt` (`Disallow: /`), and browser console verification of zero `Content-Security-Policy-Report-Only` violations.
  - Cleanly cascade-delete disposable QA accounts after separate QA cleanup verification; confirm owner baseline untouched.
- **Prerequisites:** Stages B, C, and D completed and verified.
- **Risks:** Leaving disposable QA records/rows in Mumbai database or accidentally impacting owner totals; mitigated by recording exact QA UUIDs, using non-owner accounts only, and verifying zero leftover rows in all 10 tables after QA.
- **Rollback:** Delete disposable QA test users via Supabase Auth Users Admin UI/API cleanly (cascades across `public` tables) + revoke Preview bypass secret.
- **Exact Approval Required:** *"Approve running Stage E Preview Cloud QA with disposable synthetic test accounts and deleting those synthetic test accounts upon QA completion."*

### Stage F — Production Release Readiness Review & Release Gate
- **Scope:** Review Stage E QA report (`PHASE_17A_31`), take a fresh encrypted Mumbai pre-release backup (`MRJBKUP1`), verify `NEXT_PUBLIC_SITE_URL=https://maharaj-ji-ram-jyoti.vercel.app` (+ chosen `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` / Turnstile vars) in Vercel Production, then request separate final authorization to fast-forward/merge `supabase-mumbai-integration` -> `main` and promote to `https://maharaj-ji-ram-jyoti.vercel.app`. After verifying zero live Production CSP Report-Only errors, optionally enable `NEXT_PUBLIC_ENFORCE_CSP=true`.
- **Prerequisites:** 100% Stage E Preview QA pass, clean pre-release `MRJBKUP1` backup checksum verified, zero lingering QA data.
- **Risks:** Deploying broken SEO/headers or mismatched Auth Redirect URLs to live visitors; mitigated by Preview QA + immediate `/api/health`, `/robots.txt`, `/sitemap.xml`, and smoke verification post-deploy.
- **Rollback:** Instant Vercel Production **Rollback** to deployment `5rxw4ph38` (`maharaj-ji-ram-jyoti-5rxw4ph38-dhairyaparekhofficial.vercel.app`) + `git revert` on `main`.
- **Exact Approval Required:** *"Approve Stage F Production release: pre-release backup, Production Vercel env updates, merging `supabase-mumbai-integration` -> `main`, and Production deployment."*

---

## 4. Summary of Remaining Blockers

1. **Auth Strategy Selection Pending:** User choice required between **Hybrid Option B (Google OAuth + `localStorage` Guest Jaap, `₹0`)** vs **Option C (Email/Password + Custom Domain SMTP, `~₹500–₹1,000/yr`)** — plus decision on gating broken public email-signup/reset UI controls when Option C is absent.
2. **Git Release Commit Pending:** `supabase-mumbai-integration` contains `33` uncommitted entries awaiting explicit approval to stage and push.
3. **Preview Cloud Staging Blocked:** Vercel Preview `1ya5f6zbd` is behind Vercel Login (`Login – Vercel`) and pinned to `NEXT_PUBLIC_SOFT_LAUNCH=true` without Supabase public env vars.
4. **Remote Auth Dashboard Configuration Pending:** `external.google = false`, built-in SMTP rejects public emails, `external.anonymous_users = false`, and Supabase Redirect URLs for Staging Preview + Production need verification once Option B or C is approved.
5. **Production Stale Code & Missing `NEXT_PUBLIC_SITE_URL`:** Live Production `5rxw4ph38` runs Dec 13 `main` (`729f094`) and lacks `NEXT_PUBLIC_SITE_URL`.

---

## 5. Exact Approval Statements Needed Before Proceeding

Copy, edit, and reply with the exact approvals you wish to grant next:

- **Auth Choice:**
  - *"I select **Hybrid Option B (Google OAuth + `localStorage` Guest Jaap, ₹0)** — please add clean optional `NEXT_PUBLIC_ENABLE_EMAIL_AUTH` UI gating locally so public users do not hit unconfigured SMTP failures, while preserving Email+Password code for future use."*
  - *(OR: "I choose **Option C** and will register a custom domain + SMTP + Turnstile.")*
- **Stage A & B Approval (Git):**
  - *"I approve Stage A verification and Stage B committing reviewed files on `supabase-mumbai-integration` and pushing to `origin/supabase-mumbai-integration` (do not touch `main`)."*
- **Stage C Approval (Vercel Preview):**
  - *"I approve configuring Vercel Preview environment variables (`NEXT_PUBLIC_SOFT_LAUNCH=false`, Supabase URL/publishable key, chosen Auth flag) and deploying a Preview build."*
- **Stage D & E Approval (Auth & Cloud QA — can be granted after Stage C or alongside):**
  - *"I approve configuring [Google OAuth / URLs] on Mumbai Supabase (`tbxnnhmkwtohcxlwhzza`) and running Stage E Preview Cloud QA with disposable synthetic test accounts (never touching the owner account)."*

*(Note: Stage F Production merge to `main` and Production deployment remain **unapproved** and will require separate explicit authorization after reviewing Stage E QA results.)*

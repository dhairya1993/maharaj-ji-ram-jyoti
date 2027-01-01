# Phase 17A.15 — Zero-Cost Email Delivery Feasibility & Auth Architecture Review

**Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)  
**Repository Branch / HEAD:** `supabase-mumbai-integration` (`688ba929c7461926d6e2bc64f67ab88911f7d53e`)  
**Target Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`, org `tier_free`)  
**Canonical App URL:** `https://maharaj-ji-ram-jyoti.vercel.app`  
**Target Recurring Budget:** `₹0`  
**Research Access Date:** `2026-12-19`  
**Audit Scope:** Strictly read-only research and local code inspection (`0` source edits, `0` Supabase/SMTP/Hook/Auth/Vercel/Git changes)

---

## Executive Decision: **NO-GO** for Pure ₹0 (`*.vercel.app`-Only) Public Email Auth / **CONDITIONAL GO** with Custom Domain (`~₹500–₹1,000/yr` + `₹0/mo` Email Tier)

- **Strict `₹0` Total Spend (No Custom Domain, `*.vercel.app` Only) — `NO-GO`:** Supabase's built-in mailer refuses non-team public emails (`email_address_not_authorized`), and **every reliable permanent-free transactional email provider** (Brevo, Mailjet, Mailtrap, Resend, SMTP2GO) requires verifying a custom sending domain (`SPF`/`DKIM`/`DMARC`), which `*.vercel.app` subdomains cannot host. Using personal Gmail SMTP (`smtp.gmail.com`) carries severe burst/suspension risk and violates production deliverability standards.
- **₹0/Month Operating Infrastructure With One Minimal Annual Domain (`~₹500–₹1,000/yr` ≈ `₹42–₹85/mo`) — `CONDITIONAL GO`:** Registering one project domain (e.g., `.in` or `.org`/`.com` via Cloudflare Registrar at wholesale cost) unlocks **Brevo Free (`₹0/mo`, 300/day)** or **Resend Free (`₹0/mo`, 100/day, 3,000/mo)** via Custom SMTP or a Free-plan **Send Email Auth Hook**, compatible with the existing codebase once Dashboard URLs, CAPTCHA/rate-limit safeguards, and disposable-inbox QA are completed.

---

## 1. Supabase Native (Built-In) SMTP Analysis — `FAIL` for Public Users

Verified against official Supabase documentation accessed `2026-12-19`:
- [Testing Auth Flows](https://supabase.com/docs/guides/auth/testing-auth-flows)
- [Send emails with custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
- [Production Checklist](https://supabase.com/docs/guides/deployment/going-into-prod)

| Limitation | Verified Fact | Impact on Maharaj Ji Ram Jyoti |
| :--- | :--- | :--- |
| **Team-Only Recipient Lock** | Built-in SMTP sends **only to pre-authorized email addresses of organization team members**. All other email addresses fail with `email_address_not_authorized`. | **Total blocker (`FAIL`)** for public devotees using Signup Confirmation (`mailer_autoconfirm = false`) or Forgot Password (`resetPasswordForEmail`). |
| **Strict Hourly Rate Limit** | Capped at Supabase's project-wide built-in hourly limit (`auth.rate_limits.email.inbuilt_smtp_per_hour`, documented as **2 emails/hour** across the project while email confirmation is active), returning HTTP `429` (`over_email_send_rate_limit`). | Even for team-only testing, concurrent signups or password resets immediately exhaust the hourly quota. |
| **No SLA / Best-Effort Only** | Explicitly documented as best-effort for prototyping/demos only, with no delivery or uptime SLA. | Unsuitable for public religious/devotional community traffic. |

---

## 2. Free Transactional Email Provider Evaluation (Accessed `2026-12-19`)

| Provider | Free Quota | Daily / Hourly Cap | Domain Verification | Sender Identity Rules | SMTP & Hook Support | Credit Card / Trial Expiry | Devotional / Non-Commercial Terms | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Brevo** (`brevo.com`) | **~9,000/mo** (permanent free, 100k contacts) | **300 emails/day** (no rollover; applies to SMTP) | **Required** (SPF, DKIM, DMARC DNS records) | **Blocks `@gmail.com` / `@yahoo.com`** for production DMARC compliance (may rewrite/block) | **Yes** — Free SMTP Relay + REST API (works with Send Email Hook); includes "Sent with Brevo" footer on marketing/free | No credit card; permanent free tier | Permitted for non-commercial/religious orgs under opt-in & anti-spam AUP | **PASS (with custom domain)** / **BLOCKED on `.vercel.app` only** |
| **Mailjet** (`mailjet.com`) | **6,000/mo** (permanent free, 1k contacts) | **200 emails/day** (excess queued up to 3 days, then dropped) | Strongly required (`SPF` + `DKIM`) for inbox delivery | Free webmail (`@gmail.com`) explicitly discouraged/unsupported for SPF/DKIM alignment | **Yes** — Free SMTP Relay + Send API; includes Mailjet footer on free | No credit card; permanent free tier | Permitted under standard anti-spam AUP | **PASS (with custom domain)** / **BLOCKED on `.vercel.app` only** |
| **Mailtrap** (`mailtrap.io`) | **4,000/mo** (shared sent+inbound, 1 domain, 3-day logs) | **150 emails/day** (excess rejected) | **Required** (1 verified sending domain: SPF, DKIM, DMARC) | Custom domain required | **Yes** — SMTP Relay + HTTP API + dedicated Transactional stream | No credit card; permanent free tier | Standard transactional AUP | **PASS (with custom domain)** / **BLOCKED on `.vercel.app` only** |
| **Resend** (`resend.com`) | **3,000/mo** (3 verified domains) | **100 emails/day** (`429 daily_quota_exceeded` at UTC midnight reset) | **Required** (`SPF`/`DKIM` DNS). Default `onboarding@resend.dev` sends **ONLY to your own account email** (`403` otherwise) | Custom domain required for public recipients | **Yes** — `smtp.resend.com` (`465`/`587`) + official Supabase Send Email Hook guide (`resend@4`) | No credit card; permanent free tier | Standard anti-spam / transactional AUP | **PASS (with custom domain)** / **BLOCKED on `.vercel.app` only** |
| **SMTP2GO** (`smtp2go.com`) | **1,000/mo** (permanent free, 5-day logs) | **200 emails/day** (`25/hr` cap if domain unverified) | Domain verification removes `25/hr` cap | **Blocks free email signups (`@gmail.com`, `@yahoo.com`)**; custom/personal domain required | **Yes** — SMTP + API | No credit card; permanent free tier | Standard anti-spam AUP | **PASS (with custom domain)** / **BLOCKED on `.vercel.app` only** |
| **Zoho ZeptoMail** (`zoho.com/zeptomail`) | **10,000 emails one-time trial credit** (expires/paid `$2.50`/10k after) | Subject to manual account validation review | **Required** (`SPF`, `DKIM`, `DMARC`) | Transactional only, custom domain required | **Yes** — SMTP + REST API | **No permanent free tier** after first credit | Strictly transactional (fits signup/reset) | **FAIL** for ongoing `₹0` (no permanent free tier) |
| **Twilio SendGrid** (`sendgrid.com`) | **No permanent free tier** (retired) | **60-day trial** (`100/day`), then **$19.95/mo+** | Domain / sender verification required | Custom domain recommended | **Yes** — SMTP + API | Trial expires after 60 days; pauses sending | Commercial pricing required after trial | **FAIL** for `₹0` (free plan retired) |
| **Personal Gmail SMTP** (`smtp.gmail.com`) | App-password relay via personal Google Account (`₹0`) | **500/rolling 24h** (`2,000/day` paid Workspace) | Cannot publish custom domain SPF/DKIM/DMARC | Exposes personal `@gmail.com` address | SMTP (`587`/`465`) | Free account + 2FA required | **Not recommended by Supabase**; burst traffic risks Google account suspension (`535` blocks) | **ACCEPTED RISK / NOT RECOMMENDED** for public production |

### Core Infrastructure Bottleneck
- `https://maharaj-ji-ram-jyoti.vercel.app` uses a shared `.vercel.app` subdomain (**free `₹0`**), where developers **cannot** add custom `MX`, `SPF`, `DKIM`, or `DMARC` TXT records for third-party mailers.
- Therefore, **no `₹0`-domain configuration works cleanly with Brevo, Resend, Mailtrap, Mailjet, or SMTP2GO**. Domain registration in India costs approximately:
  - **`.in`:** `~₹500–₹900 INR/year` (e.g., Spaceship/Hostinger/BigRock, mapped to free Cloudflare DNS).
  - **`.com` / `.org`:** Wholesale via **Cloudflare Registrar** at **`~$9.15–$11.17 USD/year`** (**`~₹800–₹1,000 INR/year`** with free WHOIS privacy & free DNS `TXT`/`MX` management).

---

## 3. Supabase Send Email Auth Hook Evaluation

Verified against official Supabase documentation accessed `2026-12-19`:
- [Auth Hooks](https://supabase.com/docs/guides/auth/auth-hooks)
- [Send Email Hook](https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook)
- [Custom Auth Emails with React Email and Resend](https://supabase.com/docs/guides/functions/examples/auth-send-email-hook-react-email-resend)

| Attribute | Verified Specification & Assessment |
| :--- | :--- |
| **Free Plan Support** | **PASS — Available on Supabase `Free` and `Pro` Plans** (`Before User Created`, `Custom Access Token`, `Send SMS`, and `Send Email` are Free-tier eligible; MFA/Password Attempt hooks require Teams/Enterprise). |
| **Supported Hook Types** | **HTTP Endpoint** (Supabase Edge Function with `--no-verify-jwt` or external HTTPS endpoint) or **Postgres Function** (`pg-functions://postgres/<schema>/<fn>`). Because Postgres lacks native external API keys without Vault/async workers, **HTTP Edge Function** is the standard pattern for transactional APIs. |
| **Request Format** | `POST` uncompressed JSON payload (**`20 KB` max**) with `user` object and `email_data` (`token`, `token_hash`, `redirect_to`, `email_action_type` including `signup`/`recovery`/`magiclink`/`email_change`, `site_url`, `token_new`, `token_hash_new`). |
| **Security & Secret Management** | Verified via **Standard Webhooks** (`webhook-id`, `webhook-timestamp`, `webhook-signature` headers + symmetric `SEND_EMAIL_HOOK_SECRET` in `v1,whsec_<base64>` format, supporting `|`-separated key rotation) stored via `supabase secrets set` alongside provider API key (e.g., `RESEND_API_KEY` or `BREVO_API_KEY`). |
| **Response & Timeout Format** | Expects HTTP `200`, `202`, or `204` (`Content-Type: application/json`). Total execution + retry budget is **5 seconds** (up to 3 retries on `429`/`503` with non-empty `retry-after`). |
| **Does It Eliminate Domain Needs?** | **NO (`BLOCKED` without custom domain)** — Resend/Brevo HTTP APIs enforce the exact same verified sender-domain rules as SMTP. However, once a custom domain exists, the Send Email Hook unlocks **trilingual (`hi`/`gu`/`en`) branded Maharaj Ji Ram Jyoti confirmation & recovery emails** using `user.user_metadata` and multi-provider fallback! |

---

## 4. Alternative Authentication Architecture Comparison

| Option | Security | Recovery | Abuse Prevention | UX | Operational Cost & Complexity | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Email + Password + Confirmation via Custom SMTP (or Send Email Hook)** | **HIGH (`PASS`)** — Proves email ownership (`mailer_autoconfirm = false`), preserves PKCE & existing password policies. | **HIGH (`PASS`)** — Reliable `resetPasswordForEmail` + PKCE recovery callback. | **MEDIUM-HIGH** — Prevents unverified account squatting; pair with rate limits (`30/hr+`) and optional Turnstile CAPTCHA. | Familiar Login / Signup / Forgot Password flows already polished in [`AccountControl`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx). | **₹0/mo** mailer (Brevo 300/day or Resend 100/day) + **`~₹500–₹1,000/yr`** custom domain. | **RECOMMENDED TARGET ARCHITECTURE** |
| **2. Email OTP / Passwordless Magic Link** | **HIGH** — Email ownership verified every sign-in. | Self-recovering via email inbox. | Still vulnerable to **email bombing / SMTP quota exhaustion** (`60s` per-user cooldown helps, but every login consumes daily email quota!). | Passwordless, though frequent re-logins drain daily 100–300 email free quotas quickly. | **Still requires Custom SMTP / Send Email Hook + custom domain**, plus UI & `verifyOtp` re-implementation. | **NOT RECOMMENDED** on tight daily free-tier email quotas |
| **3. Password Signup Without Email Confirmation (`mailer_autoconfirm = true`)** | **FAIL (CRITICAL RISK)** — Anyone can sign up using another person's email address (`spoofing/account lockout`). | **BROKEN / INSECURE** — Password resets would still require outbound email, or unconfirmed users risk permanent lockout / hijack. | **FAIL** — Bots can mass-create unverified accounts consuming `50,000 MAU` and `500 MB` Postgres limits. | Instant signup, high downstream trust risk. | `₹0`, but explicitly advised against by Supabase Production Checklist. | **REJECTED (`FAIL`)** |
| **4. Supabase `signInAnonymously()` + Account Linking** | **MEDIUM-LOW** — Creates real `auth.users` rows (`authenticated` role with `is_anonymous` claim); requires rewriting all `11` RLS policies & `10` RPCs to restrict anonymous users (`is_anonymous is false`). | **POOR** — Clearing browser storage loses anonymous account permanently; email linking (`updateUser({ email })`) **still triggers confirmation email** (requires Custom SMTP!). | **HIGH RISK without CAPTCHA** — Supabase docs warn attackers can flood `auth.users` (`500 MB` limit), requiring Turnstile/hCaptcha + periodic `DELETE FROM auth.users` cleanup cron. | Unnecessary when the app **already provides true offline-capable `localStorage` Guest Mode** (`₹0` DB load) + explicit `import_guest_jaap_snapshot()`. | Higher schema complexity, CAPTCHA dependency, DB bloat, and still requires Custom SMTP at link time. | **REJECTED (`FAIL` vs existing localStorage Guest Mode)** |

---

## 5. Compatibility Review of Existing Application Codebase

Inspected all 5 required files verbatim (`0` modifications performed):

1. **[`lib/supabase-browser.ts`](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts):**
   - **Current state:** Uses `@supabase/supabase-js` with `flowType: 'pkce'`, `detectSessionInUrl: true`, `persistSession: true`, `autoRefreshToken: true`.
   - **Findings:**
     - `signUpWithEmail` (`line 182`) calls `client.auth.signUp({ email, password })` without `options.emailRedirectTo`, so confirmation relies on Dashboard **Site URL**. Adding optional `emailRedirectTo: ${window.location.origin}${window.location.pathname}` later would make Preview/Staging confirmations origin-safe, though setting **Site URL** to `https://maharaj-ji-ram-jyoti.vercel.app` also covers Production cleanly.
     - `requestPasswordReset` (`lines 203-205`) passes `redirectTo: ${window.location.origin}${window.location.pathname}`. Compatible with Custom SMTP and Send Email Hook `{{ .ConfirmationURL }}` links.
     - `captchaToken` is **not** passed to `signUp`, `signInWithPassword`, or `resetPasswordForEmail` — **requires code update only if CAPTCHA is enabled** in Supabase Dashboard.
     - **Rate-limit note:** Ensure `NEXT_PUBLIC_SOFT_LAUNCH=false` on full-cloud Production; no changes required for Custom SMTP or Send Email Hook compatibility.

2. **[`lib/auth-recovery.js`](file:///f:/maharaj-ji-ram-jyoti/lib/auth-recovery.js):**
   - **Current state:** `parseAuthCallbackState` detects `error`, `error_code`, `error_description`, `code`, `access_token`, `token_hash`, and `type=recovery`. `validateRecoveryPassword` and `validateAuthCredentials` enforce `>= 8` chars and email format.
   - **Findings:** Fully compatible (`PASS`). One minor architectural note: `hasTokenHash` detects `?token_hash=`, while the app has no `verifyOtp` / `/auth/confirm` route, so email templates (SMTP or Send Email Hook) **must** keep Supabase's standard `${SUPABASE_URL}/auth/v1/verify?token=${token_hash}&type=${email_action_type}&redirect_to=${redirect_to}` (`{{ .ConfirmationURL }}`) format rather than direct `token_hash` links.

3. **[`components/account-control.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/account-control.tsx):**
   - **Current state:** Clean accessible `<form>` submission, Enter-key handling, `PasswordField` visibility toggles, focus trap, localized `t.confirm` & `t.forgotSent` banners, `isRecoveryReady` / `isRecoveryInvalid` flows, and [`lib/error-safety.js`](file:///f:/maharaj-ji-ram-jyoti/lib/error-safety.js) `toSafeUserError` sanitization.
   - **Findings:** Fully compatible with Custom SMTP and Send Email Auth Hook (`PASS`). Note for `429` (`over_email_send_rate_limit`): `toSafeUserError` passes safe `< 220` char auth errors cleanly; optional future UX improvement would map `over_email_send_rate_limit` to a friendly trilingual `hi`/`gu`/`en` rate-limit message and add Cloudflare Turnstile widget if CAPTCHA is enabled.

4. **[`components/ram-jyoti-app.tsx`](file:///f:/maharaj-ji-ram-jyoti/components/ram-jyoti-app.tsx):**
   - **Current state:** Subscribes to `PASSWORD_RECOVERY` auth events, runs `parseAuthCallbackState` + `consumeOAuthCallbackAsync`, strips callback params with `window.history.replaceState`, and preserves manual guest-Jaap import consent (`activateAccount(..., 'session_restore')`).
   - **Findings:** Fully compatible (`PASS`); no changes needed for Custom SMTP or Send Email Hook.

5. **[`lib/csp.js`](file:///f:/maharaj-ji-ram-jyoti/lib/csp.js):**
   - **Current state:** `buildReportOnlyCsp` sets `connect-src 'self' <supabaseOrigin>` when `NEXT_PUBLIC_SOFT_LAUNCH` is false, `script-src 'self' 'unsafe-inline'`, `form-action 'self'`.
   - **Findings:** **PASS** for both Custom SMTP and Send Email Auth Hook (both run server-side inside Supabase Auth / Edge Functions, requiring zero new browser CSP directives). If **Cloudflare Turnstile** or **hCaptcha** is later enabled to protect email quotas from bots, `script-src`, `frame-src`, and `connect-src` in `lib/csp.js` must be updated.

---

## 6. Security Risks, Mitigations & Estimated INR Costs

| Risk | Classification | Mitigation |
| :--- | :--- | :--- |
| **Free-tier email quota exhaustion / bot signup flood** (`100–300/day` limit on Resend/Brevo) | **ACCEPTED RISK** *(mitigable)* | Enable Cloudflare Turnstile (`₹0`) in Supabase Auth + UI + `lib/csp.js`, retain Supabase `60s` per-address resend cooldown, and monitor `over_email_send_rate_limit` in Auth Logs. |
| **Link tracking / enterprise scanner consuming single-use OTP links** | **ACCEPTED RISK** | Disable click/open link tracking in SMTP provider settings; UI `recoveryInvalid` flow lets user request a fresh link cleanly. |
| **Leaked password protection (HIBP) disabled on Free tier** | **ACCEPTED RISK** | Enforce `>= 8` char passwords both client-side and in Supabase Dashboard (`₹0`); upgrade to Supabase Pro (`~₹2,100/mo`) later if HIBP is mandatory. |
| **7-day Supabase Free inactivity pause** | **ACCEPTED RISK** | Normal public site/health traffic keeps Mumbai active; upgrade to Pro if 24/7 SLA is required later. |

### Estimated Costs in INR

| Architecture Component | Monthly Cost (INR) | Annual / One-Time Cost (INR) | Notes |
| :--- | :---: | :---: | :--- |
| **Vercel Hobby** (`maharaj-ji-ram-jyoti.vercel.app` or custom domain) | `₹0` | `₹0` | Non-commercial devotional usage fits Hobby tier. |
| **Supabase Free** (`tbxnnhmkwtohcxlwhzza`, Auth + DB + Edge Function Hook) | `₹0` | `₹0` | `500 MB` DB, `50,000 MAU`, `5+5 GB` egress, Auth Hooks included. |
| **Custom Transactional Email** (**Brevo Free** `300/day` or **Resend Free** `100/day`) | `₹0` | `₹0` | No credit card required; permanent free tier. |
| **Cloudflare DNS + Turnstile CAPTCHA** | `₹0` | `₹0` | Free DNS (`SPF`/`DKIM`/`DMARC`) + bot protection. |
| **Custom Sending Domain** (`.in` budget registrar OR `.org`/`.com` Cloudflare wholesale) | *(approx. ₹42–₹85/mo amortized)* | **`₹500 – ₹1,000 / yr`** | **Only non-zero requirement** needed to satisfy SPF/DKIM/DMARC for Brevo/Resend/Mailjet/Mailtrap/SMTP2GO. |
| **Total (With Custom Domain)** | **`₹0 / mo` recurring infra** | **`~₹500 – ₹1,000 / yr` domain** | Lowest truly reliable production configuration. |

---

## 7. Exact Recommended Architecture & Next Steps

1. **Recommended Architecture:** Keep existing **Email + Password + Email Confirmation (`mailer_autoconfirm = false`)** paired with **localStorage Guest Mode** (no `signInAnonymously()`), backed by **Brevo Free (`300/day` SMTP Relay)** *(or **Resend Free + Send Email Auth Hook** if trilingual `hi`/`gu`/`en` auth emails are desired)* on a **verified custom domain**.
2. **Owner Decision Required First:**
   - **Path A (`CONDITIONAL GO` — Recommended):** Approve registering one devotional domain (e.g., `.in` or `.org` at `~₹500–₹1,000/yr`), pointing DNS to Cloudflare (`₹0`), verifying `SPF`/`DKIM`/`DMARC` in Brevo or Resend (`₹0/mo`), configuring Custom SMTP (or Send Email Hook) + URL Configuration in Supabase Dashboard, and testing disposable-inbox Signup Confirmation + Password Recovery on Staging/Preview.
   - **Path B (Strict `₹0` Total Budget — `NO-GO` for Public Email Auth):** Keep **Soft Launch (`NEXT_PUBLIC_SOFT_LAUNCH=true`) / local-first Guest Mode** for public visitors (zero signup friction, `₹0` total cost) until domain sponsorship is approved, rather than disabling email confirmation (`mailer_autoconfirm = true`) or exposing a personal Gmail account to DMARC/suspension risks.

---

### Referenced Official Documentation (Accessed `2026-12-19`)
- Supabase — Testing Auth Flows: `https://supabase.com/docs/guides/auth/testing-auth-flows`
- Supabase — Send emails with custom SMTP: `https://supabase.com/docs/guides/auth/auth-smtp`
- Supabase — Auth Hooks: `https://supabase.com/docs/guides/auth/auth-hooks`
- Supabase — Send Email Hook: `https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook`
- Supabase — Custom Auth Emails with React Email and Resend: `https://supabase.com/docs/guides/functions/examples/auth-send-email-hook-react-email-resend`
- Supabase — Anonymous Sign-Ins: `https://supabase.com/docs/guides/auth/auth-anonymous`
- Supabase — Enable CAPTCHA Protection: `https://supabase.com/docs/guides/auth/auth-captcha`
- Supabase — Production Checklist: `https://supabase.com/docs/guides/deployment/going-into-prod`
- Provider Pricing & Verification Docs (retrieved `2026-12-19`): `https://www.brevo.com`, `https://resend.com`, `https://www.mailjet.com`, `https://mailtrap.io`, `https://www.smtp2go.com`, `https://www.zoho.com/zeptomail`, `https://sendgrid.com`, `https://www.cloudflare.com`

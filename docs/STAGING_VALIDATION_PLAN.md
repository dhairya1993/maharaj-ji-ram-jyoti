# Maharaj Ji Ram Jyoti — Staging Infrastructure & Recovery Validation Plan

> **Production Safety Boundary:** Production Mumbai Supabase project `tbxnnhmkwtohcxlwhzza` (`ap-south-1`) and owner account records must **never** be modified, used for QA, or reset during staging validation.

---

## 1. Staging Infrastructure Assessment

### Recommendation
**Yes — a dedicated isolated Supabase staging project is required** for pre-production Email/Auth, migration dry-runs, and disaster-recovery restore drills without risking production data or Auth configuration.

### Current Organization Capacity Check (`Neem_Karoli_Baba`)
Read-only project inspection confirms **2 of 2 active Free-plan slots are currently occupied**:
1. `yqxvprfutxmzjmixlqpm` (`maharaj-ji-ram-jyoti`, `ap-northeast-2` Seoul — `ACTIVE_HEALTHY`)
2. `tbxnnhmkwtohcxlwhzza` (`maharaj-ji-ram-jyoti-mumbai`, `ap-south-1` Mumbai — `ACTIVE_HEALTHY`, Production)

Before creating a dedicated Mumbai staging project (`maharaj-ji-ram-jyoti-staging`, region **`ap-south-1`** to match production latency and Postgres `17.x`):
- Either pause/retire the legacy unused Seoul project (`yqxvprfutxmzjmixlqpm`) after confirming zero data dependency, **or** use a separate Free Supabase organization, **or** run Supabase CLI local Docker staging (`supabase start`) for offline schema/restore drills.

### Environment & Auth Separation
- Keep separate staging `.env.staging.local` / preview hosting variables pointing **only** to staging URL & anon/publishable key (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=false`).
- Never copy production credentials or `SUPABASE_SERVICE_ROLE_KEY` into staging browser variables or Git.
- In staging Supabase **Authentication → URL Configuration**: set staging origin as **Site URL** and allowlist `${STAGING_ORIGIN}/**`; verify Email confirmation ON (`mailer_autoconfirm = false`), minimum password length `>= 8`, and Google OAuth disabled unless explicitly enabled & configured.
- Configure custom SMTP on staging if high-volume email confirmation tests exceed Supabase built-in default rate limits.
- Storage: Currently `0` buckets are used; if avatars/uploads are ever added later, provision matching buckets + RLS policies in staging first.

---

## 2. Staging Migration Execution Order & Verification

### Lexicographical Ordering Resolution (Phase 17)
The historical timestamp-prefixed fix **`20261214181054_fix_guest_import_jsonb_key_count.sql`** sorts **after** `0009_fix_guest_import_date_regex.sql` alphabetically (`'0' < '2'`). Without altering existing history, **forward-only migration `20261218201500_consolidate_guest_import_rpc.sql`** (`20261218201500 > 20261214183456`) runs last under CLI lexicographical sorting and guarantees BOTH `jsonb_object_keys()` and `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` remain active on clean installs:

1. `0001_jaap_foundation.sql` *(remote `20261212144942` — creates `pgcrypto`, 6 tables, `record_one_jaap`, `get_global_jaap_totals`)*
2. `0002_global_community_and_guest_import.sql` *(remote `20261212145015` — creates `guest_jaap_imports`, `handle_new_ram_jyoti_user` + trigger `on_auth_user_created_ram_jyoti` on `auth.users`, `daily_jaap_stats_date_idx`)*
3. `0003_authenticated_jaap_controls.sql` *(remote `20261212145037` — creates `reset_current_mala`)*
4. `0004_sankalp_wall_privacy.sql` *(remote `20261212145059` — creates `sankalp_plans`, `ram_wall_submissions`, Sankalp/Wall/Delete RPCs)*
5. `0005_offline_queue_admin_security.sql` *(remote `20261212145113` — creates `get_pending_ram_wall_entries`, `moderate_ram_wall_entry` with JWT `app_metadata.role = 'admin'`)*
6. `0006_harden_rpc_execute_privileges.sql` *(remote `20261212175306` — revokes `public`/`anon` `EXECUTE` on user RPCs and auth trigger)*
7. `0007_revoke_anon_pending_wall_rpc.sql` *(remote `20261212175329` — completes `anon` revocation on `get_pending_ram_wall_entries`)*
8. `20261214181054_fix_guest_import_jsonb_key_count.sql` *(remote `20261214181054` — fixes PG17 `jsonb_object_keys` count)*
9. `0009_fix_guest_import_date_regex.sql` *(remote `20261214183456` — fixes POSIX date validation regex)*
10. `20261218201500_consolidate_guest_import_rpc.sql` *(forward-only portability fix — preserves both `jsonb_object_keys` AND `^[0-9]{4}-[0-9]{2}-[0-9]{2}$` as the final lexicographical definition)*

> **Remote History Mapping Note:** On Mumbai (`tbxnnhmkwtohcxlwhzza`), `0001`–`0007` and `0009` were applied via MCP (`supabase_migrations.schema_migrations` versions `20261212144942`..`20261214183456`), while `20261218201500` is strictly forward-only and non-conflicting. On a fresh local/staging database (`supabase start` / `supabase db push`), all 10 files execute cleanly with `20261218201500` last.

### Example Approved Staging Commands *(Run ONLY Against Staging Ref `<STAGING_REF>`)*
```powershell
# Link strictly to staging (verify project ref is NOT tbxnnhmkwtohcxlwhzza)
npx supabase link --project-ref <STAGING_REF>

# Execute migrations (0001 -> 20261218201500) on fresh staging,
# verifying RLS enabled on all 9 public tables, trigger on auth.users, and all 13 search_path-pinned RPCs.
```

---

## 3. Isolated Backup & Recovery Validation Checklist
*(See also [docs/BACKUP_AND_RECOVERY.md](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md))*
- Never directly SQL-restore managed `auth.*` tables (`auth.users`, `auth.identities`).
- Never export real production owner records for staging drills—generate synthetic staging test records instead.
- [ ] Verify staging migrations `0001–0009` apply cleanly on empty staging DB (`0` SQL errors).
- [ ] Export staging Auth config snapshot (Settings JSON) & verify restore against second empty schema/project.
- [ ] Create disposable staging test user via Auth signup -> insert synthetic Jaap/Sankalp/Wall rows -> run encrypted `pg_dump --schema=public` -> decrypt and restore `--data-only` into an isolated DB containing matching staging `auth.users` UUIDs -> verify FK integrity, row counts, RLS enabled (`9/9`), and `/api/health` returning `schemaStatus: "ready"`.
- [ ] Confirm cleanup of decrypted temporary `.dump` artifacts.

---

## 4. Staging Authentication & Email QA Checklist
Using **disposable staging test inboxes only** (never owner account):
1. **Signup & Email Confirmation:** Register user -> verify confirmation pending banner -> verify API calls fail before email confirmation -> click confirmation link -> verify `profiles` + `jaap_stats` auto-created.
2. **Login & Session Persistence:** Sign in -> reload page -> confirm session & cloud counters persist across reload.
3. **Password Reset & Recovery Callback:** Click *"Forgot password?"* -> submit email -> open email link -> verify Account modal opens cleanly into *"Set a new password"* (guest import remains `manual_only`) -> set new `>= 8` char password -> verify sign in with new password works and old password fails.
4. **Expired & Reused Recovery Links:** Re-open previously consumed recovery link AND visit malformed/expired `?error_code=otp_expired` -> verify invalid/expired recovery banner displays and URL query/hash clears cleanly.
5. **Guest-to-Account Import:** Accumulate guest Jaap -> interactive sign in -> test **Cancel** + reload (`0` silent imports) -> test **Import saved guest Jaap** -> confirm server totals update once; reload -> no duplicate import.
6. **Logout:** Sign out -> verify UI switches back cleanly to guest mode with zero cross-account data retained.

---

## 5. Real-Device PWA & Offline Validation Checklist
Test over **HTTPS** staging deployment on real iOS Safari / Android Chrome + Desktop Chrome/Edge:
1. **Service Worker Install & Cached Reload:** Load `/` online -> confirm `maharaj-ji-ram-jyoti-shell-v5` active -> turn **off** Wi-Fi & mobile data -> reload `/` (home shell loads cleanly) -> visit `/nonexistent-route` (`/offline` renders Hindi/Gujarati/English + Maharaj Ji emblem).
2. **Guest Offline Jaap:** While signed out & offline, chant 3 Jaap -> reload offline -> verify count `3` persists.
3. **Signed-In Offline Jaap & Reconnect:** While signed in as Staging User A & offline, tap 2 Jaap -> confirm `2 Jaap pending sync · Offline` banner -> reconnect network -> confirm queue drains to `0`, server `total_jaap` increases by `+2`, and reload produces `0` duplicate `jaap_events`.
4. **Cross-User Queue Isolation:** Queue 1 offline Jaap under User A (do not sync) -> clear/sign out -> sign in as User B online -> confirm User A's queued request never uploads into User B (`item.userId === activeSession.user.id` enforced).

---

## 6. Suggested Logical Commit Groups for `supabase-mumbai-integration`
*(No commits staged or executed automatically)*

1. **`chore(next): track Next.js CLI AGENTS.md and env template updates`**
   - `AGENTS.md`, `.env.example`
2. **`fix(supabase): support publishable key fallback, migration 0006-0009 parity & health checks`**
   - `lib/supabase-health.js`, `lib/supabase-public.ts`, `supabase/migrations/0006_harden_rpc_execute_privileges.sql`, `supabase/migrations/0007_revoke_anon_pending_wall_rpc.sql`, `supabase/migrations/20261214181054_fix_guest_import_jsonb_key_count.sql`, `supabase/migrations/0009_fix_guest_import_date_regex.sql`
3. **`fix(auth): flag Google OAuth off, add password recovery & guest import consent safeguards`**
   - `lib/auth-recovery.js`, `lib/guest-import.js`, `lib/supabase-browser.ts`, `components/account-control.tsx`, `components/ram-jyoti-app.tsx`, `tests/auth-contract.test.mjs`, `tests/guest-import.test.mjs`
4. **`fix(a11y,ui): resolve 320px/334px overflow, WCAG AA contrast & form field labels`**
   - `app/globals.css`, `components/phase-four-seva.tsx`, `components/phase-five-tools.tsx`, `components/phase-seven-library.tsx`, `components/phase-eight-journal.tsx`, `components/phase-nine-audio.tsx`
5. **`feat(seo,pwa): add safe WebSite JSON-LD, meta, robots disallows, v5 precache & Hindi offline copy`**
   - `lib/seo.js`, `app/layout.tsx`, `app/robots.ts`, `app/offline/page.tsx`, `public/sw.js`, `components/service-worker-register.tsx`
6. **`feat(reliability,security): add error/404 boundaries, safe error sanitization, Report-Only CSP & DR docs`**
   - `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`, `lib/error-safety.js`, `lib/csp.js`, `lib/backup-crypto.js`, `next.config.ts`, `components/phase-six-admin.tsx`, `docs/BACKUP_AND_RECOVERY.md`, `docs/STAGING_VALIDATION_PLAN.md`, `tests/phase-ten.test.mjs`, `tests/backup-crypto.test.mjs`

---

## 7. Next.js 16 CSP Migration Path & Open Release Blockers

### Report-Only CSP → Strict Enforced CSP Plan
- **Current State:** `next.config.ts` emits `Content-Security-Policy-Report-Only` (`lib/csp.js`) using `script-src 'self' 'unsafe-inline'` (without `'unsafe-eval'` or wildcards) so statically prerendered Next.js 16 RSC hydration scripts (`self.__next_f`) run cleanly while `connect-src` locks down to `'self'` (or `'self' <supabaseOrigin>` outside soft-launch mode).
- **Verified Next.js 16 Nonce Migration Path (`node_modules/next/dist/docs/app/guides/content-security-policy.md`):**
  1. Introduce `proxy.ts` generating a per-request cryptographic nonce (`crypto.randomUUID()` base64), passing `x-nonce` on request headers and emitting `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'` (keeping `force-dynamic` rendering on pages that consume nonces).
  2. Configure a CSP reporting endpoint (`report-to` / `report-uri`) during `Report-Only` soak testing before switching header key to enforced `Content-Security-Policy`.
  3. Do **not** switch `Content-Security-Policy-Report-Only` to strict `Content-Security-Policy` until nonce propagation + service worker + inline `<script type="application/ld+json">` parity are verified across static/dynamic routes.

### Current Release Blockers Before Full Production Launch
- **Canonical Domain Dependency:** `NEXT_PUBLIC_SITE_URL` must be configured with the confirmed HTTPS domain to enable `<link rel="canonical">`, `sitemap.xml` URLs, `robots.txt` sitemap link, and Open Graph `url`/`images`.
- **Remote Migration Pending:** Forward-only migration `20261218201500_consolidate_guest_import_rpc.sql` passed local Phase 17B verification and remains **pending** on remote Mumbai Supabase (`tbxnnhmkwtohcxlwhzza`).
- **Live Cloud Email & Real-Device PWA QA:** Disposable-inbox email confirmation / password reset recovery tests (`mailer_autoconfirm = false`) and real iOS Safari / Android Chrome HTTPS offline cutover checks remain blocked pending cloud staging capacity.

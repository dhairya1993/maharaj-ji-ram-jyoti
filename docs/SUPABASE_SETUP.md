# Supabase setup — Maharaj Ji Ram Jyoti

This is an optional backend setup. The site continues to work in guest/local mode without these values.

## 1. Create a free Supabase project

1. Create a project in the Supabase dashboard.
2. Open **Project Settings → API**.
3. Copy the Project URL and the publishable/anon public key.
4. Put them in `.env.local` at the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Never put a `service_role` key in a `NEXT_PUBLIC_` variable or in browser code.

## 2. Apply database migrations in order

Open **SQL Editor** in Supabase and run these files in order:

1. `supabase/migrations/0001_jaap_foundation.sql`
2. `supabase/migrations/0002_global_community_and_guest_import.sql`
3. `supabase/migrations/0003_authenticated_jaap_controls.sql`
4. `supabase/migrations/0004_sankalp_wall_privacy.sql`
5. `supabase/migrations/0005_offline_queue_admin_security.sql`

Do not run the second migration before the first one.

## 3. Verify the aggregate-only public RPC

After both migrations, run this SQL in the SQL Editor:

```sql
select public.get_global_jaap_totals();
```

The result contains aggregate totals only. It must not expose names, email addresses, user IDs, or personal Jaap histories.

## 4. Configure optional authentication

In **Authentication → URL Configuration**:
- Set the Site URL to `http://localhost:3000` during local development.
- Add `http://localhost:3000/**` to the allowed redirect URLs.
- Add your future Vercel URL only after you create and verify that deployment.

For Google sign-in:
- Enable Google under **Authentication → Providers**.
- Configure the Google OAuth Client ID and Client Secret in Supabase.
- Add the Supabase callback URL shown on the provider setup screen to the Google OAuth client's authorized redirect URIs.
- Keep Google login optional; email login and guest mode remain available.

For email sign-in:
- Enable Email under **Authentication → Providers**.
- If email confirmation is enabled, configure the confirmation redirect to an allowed site URL. The user must confirm the email before signing in.

The application uses the official `@supabase/supabase-js` browser client with persistent sessions and PKCE. Only the public anon/publishable key belongs in `.env.local`.

## 5. Current authenticated Jaap flow

- Guest progress remains in LocalStorage.
- A signed-in user's Jaap is recorded through the `record_one_jaap` database RPC.
- The RPC derives the user ID from `auth.uid()` and uses a unique request UUID to make retries idempotent.
- The user's own Jaap summary and daily history are loaded under RLS.
- Guest progress can be imported after the user confirms; a stable migration UUID prevents duplicate imports.
- Current Mala reset is a separate authenticated RPC; lifetime Jaap history is retained.
- Google OAuth, email confirmation, and cloud synchronization require a configured Supabase project and must be tested with real test accounts before production use.

Do not announce the global total as live community participation until migrations are applied and authenticated Jaap writes are verified in the configured project.

## 6. Important limitations

- Account deletion is not yet available as an in-app action. Do not promise users that they can delete an account from this UI. For development testing, delete test users through the Supabase Dashboard. Add a properly authorized deletion workflow before public launch.
- Offline Jaap queue-and-sync is implemented for signed-in users in Phase 6. Pending entries remain in browser storage until successfully synced; clearing browser storage before sync can lose those pending entries.
- The database migrations have not been applied to a live Supabase project or tested against a live database in this packaged environment. Review and apply them only in a development project first.

## 7. Free-tier and privacy notes

- Supabase Free projects have usage limits and may pause when inactive.
- The global counter counts authenticated account submissions only after the secure Jaap write flow is connected.
- Guest Jaap is private to the device and is not included in global totals.
- Country-wise totals are intentionally not collected in this version.


## 8. Phase 5 — cloud Sankalp, moderated Ram Naam Wall and privacy

After applying migrations 0001–0003, review and apply `0004_sankalp_wall_privacy.sql` in a development project.

- Cloud 40-day Sankalp is stored in `sankalp_plans`; users can read only their own row. Start/end operations use authenticated RPCs.
- Ram Naam Wall submissions require sign-in and enter `pending` status. They are not automatically public. The project owner reviews submissions in the Supabase SQL Editor and may approve an appropriate entry:

```sql
update public.ram_wall_submissions
set status = 'approved', moderated_at = now()
where id = '<submission-uuid>' and status = 'pending';
```

To reject, set `status = 'rejected'`. The public read RPC `get_approved_ram_wall()` returns only approved text, ID and timestamp; it never returns user IDs or email addresses. The current UI shows the signed-in user's own submission statuses. A public wall gallery and a role-managed moderation dashboard are not included yet.

- The personal-data export downloads current Jaap state, local Sankalp/wall data and cloud Sankalp/submission status as JSON. Keep the downloaded file private.
- `delete_my_personal_seva_data()` deletes personal Jaap, Sankalp, guest-import and wall-submission records. It intentionally does **not** delete the Supabase Auth account. Full Auth account deletion requires a separately secured server-side admin function and is not claimed as available.
- PWA manifest, service worker and an offline fallback page are included. The service worker caches the offline page and selected static assets. Phase 6 adds a browser-storage queue for signed-in cloud Jaap that syncs when connectivity returns.

Do not run this migration against production without review and a backup. Test using disposable accounts first.


## 9. Phase 6 — offline Jaap queue and moderation authorization

After reviewing migrations 0001–0004, apply `0005_offline_queue_admin_security.sql` in a development project. It adds two admin-only RPCs for listing pending Ram Naam Wall entries and approving/rejecting them. Authorization is enforced inside PostgreSQL by checking the signed JWT `app_metadata.role` claim.

Assign the role only through a trusted server-side Supabase service-role process or a controlled owner-run SQL Editor operation. Example owner-run SQL (replace with a verified administrator email):

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'YOUR_VERIFIED_ADMIN_EMAIL';
```

The user must refresh/re-authenticate to receive the updated JWT. Never use `user_metadata` for authorization and never place a service-role key in browser code. Test both admin and non-admin RPC calls; non-admin calls must fail with SQLSTATE `42501`.

The offline queue stores pending request IDs and account IDs in local browser storage. It syncs only to the matching signed-in account, and the database's idempotent `record_one_jaap` RPC prevents duplicate counts on retry. Browser storage can be cleared, so warn users that unsynced offline taps are not yet durable until sync completes.


## 10. Phase 10 — site metadata and operational checks

- Set `NEXT_PUBLIC_SITE_URL` to the final canonical HTTPS origin after the domain is selected. The app uses it for `metadataBase`, `/robots.txt` and `/sitemap.xml`. Without it, the sitemap intentionally contains no guessed domain.
- `GET /api/health` returns only a minimal process health status; it does not expose Supabase keys, user data or database internals. A successful health response does not prove Supabase connectivity.
- Production responses add HSTS. Enable it only when the production domain is served over HTTPS and all relevant subdomains support HTTPS.
- Phase 10 is a release-candidate audit, not a production certification. Complete the release checklist in `docs/PHASE_10.md`, including live Supabase/RLS tests, accessibility checks and a real production build.


## 11. Migration History Mapping, Turnstile & CSP Readiness (Phase 17A.29)

### Local-to-Mumbai Migration Mapping (`tbxnnhmkwtohcxlwhzza`)

Migrations `10–12` were applied to Mumbai via reviewed MCP operations (`apply_migration`), which assign live execution timestamps inside `supabase_migrations.schema_migrations`. Their SQL definitions match the corresponding local files in `supabase/migrations/`:

| # | Mumbai `schema_migrations.version` | Mumbai Migration Name | Local Repository File |
|---:|---|---|---|
| 1 | `20261212144942` | `0001_jaap_foundation` | `supabase/migrations/0001_jaap_foundation.sql` |
| 2 | `20261212145015` | `0002_global_community_and_guest_import` | `supabase/migrations/0002_global_community_and_guest_import.sql` |
| 3 | `20261212145037` | `0003_authenticated_jaap_controls` | `supabase/migrations/0003_authenticated_jaap_controls.sql` |
| 4 | `20261212145059` | `0004_sankalp_wall_privacy` | `supabase/migrations/0004_sankalp_wall_privacy.sql` |
| 5 | `20261212145113` | `0005_offline_queue_admin_security` | `supabase/migrations/0005_offline_queue_admin_security.sql` |
| 6 | `20261212175306` | `0006_harden_rpc_execute_privileges` | `supabase/migrations/0006_harden_rpc_execute_privileges.sql` |
| 7 | `20261212175329` | `0007_revoke_anon_pending_wall_rpc` | `supabase/migrations/0007_revoke_anon_pending_wall_rpc.sql` |
| 8 | `20261214181054` | `fix_guest_import_jsonb_key_count` | `supabase/migrations/20261214181054_fix_guest_import_jsonb_key_count.sql` |
| 9 | `20261214183456` | `0009_fix_guest_import_date_regex` | `supabase/migrations/0009_fix_guest_import_date_regex.sql` |
| 10 | `20261222141740` | `consolidate_guest_import_rpc` | `supabase/migrations/20261218201500_consolidate_guest_import_rpc.sql` |
| 11 | `20261222175219` | `dual_mode_cloud_jaap` | `supabase/migrations/20261219180000_dual_mode_cloud_jaap.sql` |
| 12 | `20261223173753` | `optimize_rls_initplan` | `supabase/migrations/20261222181500_optimize_rls_initplan.sql` |

- **CRITICAL:** Do **NOT** run `supabase db push` blindly against Mumbai (`tbxnnhmkwtohcxlwhzza`) because the local timestamp prefixes for entries `10–12` differ from remote `schema_migrations.version` IDs, and duplicate execution is unnecessary. Reconcile CLI migration tracking cleanly only if adopting CLI-driven deploys later.

### SEO Origin Fallback, Turnstile & CSP Readiness

- `resolveConfiguredSiteUrl()` uses `NEXT_PUBLIC_SITE_URL` first and falls back to `VERCEL_PROJECT_PRODUCTION_URL` only when `VERCEL_ENV === 'production'`. Preview deployments remain excluded (`noindex`, disallow `/`, empty `/sitemap.xml`). Still set `NEXT_PUBLIC_SITE_URL` explicitly in Vercel Production once the final domain is confirmed.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is optional and inactive when empty. When configured in Vercel + Supabase Dashboard Auth, `AccountControl` loads the Turnstile widget and passes `captchaToken` cleanly to Auth calls. Keep remote Supabase Anonymous Sign-ins (`external.anonymous_users`) disabled until Turnstile CAPTCHA protection is verified in Dashboard.
- `NEXT_PUBLIC_ENFORCE_CSP` defaults to `false`, emitting `Content-Security-Policy-Report-Only`. Keep Report-Only until live staging confirms zero CSP violations across hydration and Turnstile resources.

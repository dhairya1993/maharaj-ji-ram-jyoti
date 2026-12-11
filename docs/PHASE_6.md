# Phase 6 — Offline Jaap Sync, Moderation & Production Hardening

## Delivered

1. **Offline signed-in Jaap queue**
   - Jaap taps made while offline (or when the request fails at the network layer) are stored locally with a UUID request ID and the signed-in user ID.
   - The existing `record_one_jaap` RPC is idempotent by request ID, so a retry after a lost response does not double-count a tap.
   - The queue syncs in order when the browser returns online and when the same account is initialized again.
   - An account-scoped local snapshot preserves the optimistic count across a page reload while the user is offline.
   - Guest Jaap remains local and is not placed in the cloud queue.
   - The queue is bounded to 500 pending taps per browser profile. When full, additional taps are not silently dropped; the UI asks the user to reconnect and sync. It is device/browser-local; clearing site data or changing devices can remove unsynced taps.

2. **Ram Naam Wall moderation desk**
   - Added a moderator UI to view pending submissions and approve/reject them.
   - Added migration `0005_offline_queue_admin_security.sql` with two narrowly scoped RPCs.
   - Both RPCs verify `auth.jwt()->app_metadata->>role = 'admin'` inside PostgreSQL. A hidden UI alone is not considered security.
   - No browser service-role key is used. The existing public wall RPC still returns approved entries only.

3. **Security and accessibility hardening**
   - Added response headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`; disabled the powered-by header.
   - Added skip navigation, dynamic document language, visible keyboard focus retained, and reduced-motion support.
   - Expanded robots and Open Graph metadata. A production canonical domain and sitemap should be configured once the final domain is selected.

## Supabase setup required

1. Apply `supabase/migrations/0005_offline_queue_admin_security.sql` after migrations 0001–0004.
2. Assign the admin role only through a trusted server-side Supabase service-role workflow. Example SQL for a controlled owner-run setup (replace the email and verify the user first):

```sql
-- Run only in the Supabase SQL Editor as project owner.
-- app_metadata is trusted JWT metadata; do not set this in user_metadata.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'YOUR_VERIFIED_ADMIN_EMAIL';
```

3. The user must refresh/re-authenticate to receive a JWT containing the new app_metadata role.
4. Test the moderator panel with one admin and one ordinary account. Ordinary accounts must receive SQLSTATE `42501` and must not see pending submissions.

## Verification and limitations

- `npm test` covers queue validation, duplicate request IDs, queue removal and previous phase tests.
- Static syntax/JSON/ZIP checks are run during packaging.
- This environment does not have project dependencies or your live Supabase credentials. A full Next.js build, live PostgreSQL migration execution, RLS integration tests, and end-to-end offline browser test must be completed in Antigravity against a development Supabase project before production deployment.
- Browser storage is not guaranteed durable like a server database. Unsynced taps can be lost if the user clears site data, uninstalls the browser profile, or switches devices before sync.
- Offline queue is only for signed-in users whose Supabase session is still locally available. If the session is unavailable, do not assume a tap was queued to a cloud account.
- This phase does not implement a public admin signup flow, service-role key in the browser, Auth account deletion, or a hosted admin role-management screen.

# Google Antigravity — Phase 6 implementation handoff

Project: **Maharaj Ji Ram Jyoti**  
Baseline: Phase 5 / v0.5.0  
Target: Phase 6 / v0.6.0  
Budget: ₹0; do not add paid services.

## Work completed in this package

- Offline signed-in Jaap queue with stable UUID idempotency keys, same-account sync, optimistic local snapshot, and a visible pending-sync indicator.
- Restricted Ram Naam Wall moderation panel backed by SQL RPC authorization using JWT `app_metadata.role = admin`.
- Supabase migration `0005_offline_queue_admin_security.sql`.
- Security response headers, accessibility improvements, and metadata improvements.
- Automated unit tests for offline queue sanitation, idempotent enqueue and successful removal.

## Required verification in Antigravity

1. Run `npm install` and `npm test`.
2. Run `npm run typecheck`, `npm run lint`, and `npm run build`; fix all errors without removing existing phase functionality.
3. Apply migration 0005 to a development Supabase project after 0001–0004.
4. Assign admin only through trusted `auth.users.raw_app_meta_data` / Supabase server-side admin process. Never expose a service-role key in client code and never use user-editable `user_metadata` for authorization.
5. Test moderator RPCs using admin and non-admin accounts. Confirm non-admin calls fail with 42501.
6. Test offline Jaap: sign in, disconnect network, tap several times, reload while offline, reconnect, verify each tap appears exactly once in cloud totals, and verify pending count returns to zero.
7. Test response-lost scenario: allow the RPC to reach Supabase but simulate a client network failure; retry must not double count because the request ID is reused.
8. Test account switching: queue entries for one account must never sync into another account.
9. Test guest Jaap remains local and is not uploaded by the offline queue.
10. Inspect production response headers and test keyboard-only navigation, reduced-motion preference, and mobile layout.

## Important implementation notes

- Offline queue uses browser localStorage and is not a substitute for durable server storage. Warn users that unsynced taps can be lost if site data is cleared before reconnecting.
- Do not claim full offline availability for Supabase cloud features; only local Jaap tap capture and later sync are supported.
- Do not add any Supabase service-role secret to `NEXT_PUBLIC_*` variables or browser bundles.
- Keep existing Phase 1–5 flows and migrations intact. Do not rewrite or squash migrations.
- Canonical URL/sitemap can be added after the production domain is confirmed.

Return a concise report with commands run, tests/build results, migration status, manual test results, and any unresolved issues.

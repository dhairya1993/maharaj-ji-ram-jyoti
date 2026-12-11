# Phase 5 — Maharaj Ji Ram Jyoti v0.5.0

## Implemented in source

1. Cloud Sankalp storage for authenticated users using `sankalp_plans` and secure start/end RPCs.
2. Authenticated Ram Naam Wall submissions. New entries are `pending` and are not automatically public.
3. Approved-only public Ram Naam Wall gallery using `get_approved_ram_wall()`; only approved text, ID and timestamp are returned.
4. Private per-user submission status using `get_my_ram_wall_submissions()`.
5. Owner-operated moderation via Supabase SQL Editor; there is no public moderation route or role management UI.
6. Personal JSON data export including current Jaap state, local Sankalp/wall data and cloud Sankalp/submission status.
7. Personal seva-data deletion RPC. This deletes project data but intentionally retains the Supabase Auth account.
8. PWA manifest, service-worker registration, basic static/offline caching and offline fallback page.

## Important boundaries

- This phase does not include full Auth account deletion. That needs a separately secured server-side admin workflow; never expose a service-role key in the browser.
- Wall moderation is owner-operated through Supabase SQL Editor. No role-managed moderation dashboard is included.
- Cloud Jaap still requires a network connection. There is no offline cloud Jaap queue in this release.
- Cloud Sankalp, wall submission, approved wall display, cloud export and data deletion require migration 0004 to be applied to a configured Supabase development project.
- PWA install prompts are browser/platform dependent. The offline page and selected assets can be cached; this does not mean the full authenticated application works offline.

## Migration

Apply `supabase/migrations/0004_sankalp_wall_privacy.sql` after migrations 0001–0003.

## Verification completed in the source workspace

- `node --test tests/*.test.mjs`: 25 tests passed.
- TypeScript/TSX syntax transpilation: all five changed TSX files passed syntax transpilation.
- `package.json` and PWA manifest JSON validation passed.
- Full TypeScript typecheck and Next.js production build were not verified because dependencies are not installed in this workspace. `npm install` timed out.
- SQL migration is covered by static contract tests only; it has not been executed against a live PostgreSQL/Supabase database.

## Supabase integration checklist

- Apply migration 0004 in a disposable development project.
- Test with two disposable users to confirm RLS isolation.
- Submit a Ram Naam Wall entry and confirm it remains pending.
- Approve a test entry manually and verify the public RPC returns approved entries only.
- Start a cloud Sankalp and verify it survives sign-out/sign-in and another device.
- Export personal data and inspect the downloaded JSON.
- Delete personal seva data and confirm the Auth account remains active but its Jaap/Sankalp/Wall data is gone.
- Test service worker over HTTPS or localhost and verify `/offline` appears after a navigation network failure.

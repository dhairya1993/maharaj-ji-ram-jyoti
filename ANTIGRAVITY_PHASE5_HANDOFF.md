# Google Antigravity Handoff — Phase 5 / v0.5.0

Project: MAHARAJ JI RAM JYOTI

The v0.5.0 source package includes Phase 5 implementation. Do not rebuild or overwrite it blindly.

## First actions
1. Inspect Git status and create a backup branch/commit before changes.
2. Read `docs/PHASE_5.md` and `docs/SUPABASE_SETUP.md`.
3. Review `supabase/migrations/0004_sankalp_wall_privacy.sql` before applying it to a disposable Supabase development project.
4. Install dependencies and run the complete verification suite.

## Commands
```bash
npm install
npm test
npm run typecheck
npm run lint
npm run build
npm run dev
```

## Required integration checks
- Cloud Sankalp: `start_my_sankalp` and `end_my_sankalp`; confirm RLS reads only the current user's row.
- Ram Naam Wall: `submit_ram_wall_entry` creates pending records; `get_my_ram_wall_submissions` returns only the current user's submissions; `get_approved_ram_wall` returns only approved public fields.
- Moderation: use Supabase SQL Editor to approve/reject test submissions. Pending entries must never appear in public gallery.
- Privacy: `delete_my_personal_seva_data` deletes project data only and retains the Auth account. Do not describe it as full account deletion.
- Export: inspect JSON export for local and cloud data; keep private.
- PWA: verify manifest, service worker, offline fallback. Cloud Jaap still requires a connection; no offline Jaap queue is present.

## Constraints
- ₹0 budget; no paid services, no production deployment, no service-role key in browser code.
- Preserve guest mode and optional login.
- Do not automatically publish Ram Naam Wall submissions.
- Do not invent devotional quotations or historical claims.
- Report actual test/build outcomes; do not claim live Supabase tests unless run against a configured project.

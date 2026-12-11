# Antigravity handoff — Maharaj Ji Ram Jyoti

## Current package
- Project: Maharaj Ji Ram Jyoti
- Version: 0.3.0 (optional auth + authenticated Jaap integration code)
- Purpose: non-commercial devotional seva inspired by Neem Karoli Baba Maharaj Ji.
- Budget: ₹0-first; no paid services or production deployment without explicit approval.

## Implemented in source
- Responsive devotional homepage and Gujarati/Hindi/English UI.
- Guest Ram Naam Jaap counter and local persistence.
- 108 Jaap = one Mala = one Digital Jyoti.
- Optional email sign-up/sign-in and Google OAuth UI using the official Supabase JS client with PKCE.
- Signed-in Jaap writes through the secure `record_one_jaap` RPC.
- Signed-in personal stats and daily history loaded under RLS.
- Confirm-before-import guest-to-account migration using a stable idempotency UUID.
- Server-side current-Mala reset that preserves lifetime totals.
- Global aggregate counter refresh after a signed-in Jaap.
- Supabase migrations 0001, 0002 and 0003.
- Setup instructions and source-contract tests.

## Not yet verified / not implemented
- Supabase project has not been configured; live auth, email confirmation, Google OAuth and cloud Jaap calls have not been tested against a real project.
- SQL migrations have not been applied to a live database.
- Offline queue-and-sync for signed-in Jaap is not implemented.
- In-app account deletion is not implemented.
- Full lint, TypeScript typecheck and Next production build have not been run because dependencies could not be installed in this environment.

## First actions in Antigravity
1. Inspect the repository and preserve all existing work.
2. Run `npm install` (includes `@supabase/supabase-js`).
3. Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`.
4. Fix actual implementation errors; do not remove completed functionality to silence checks.
5. Review migrations 0001, 0002 and 0003 in order. Apply them only to a development Supabase project after review.
6. Configure email auth and Google OAuth using `docs/SUPABASE_SETUP.md`.
7. Test guest mode, signup, email confirmation, Google login, guest migration, one Jaap per click, 108 Jaap completion, Mala reset, logout and cross-device sync.
8. Do not claim live global participation until authenticated writes and aggregate totals are verified against the configured database.
9. Do not deploy, buy a domain, enable billing, add paid services, ads, donations, or monetization.

## Environment
Copy `.env.example` to `.env.local` only when configuring Supabase. Use only the public project URL and anon/publishable key in `NEXT_PUBLIC_` variables. Never expose the service-role key.


## Latest source update — v0.4.0 Phase 4

Phase 4 adds the 40-day local Sankalp, private local Ram Naam Wall, mantra library, Maharaj Ji reflection section, daily Seva inspiration and personal Bhakti Snapshot. Read `ANTIGRAVITY_PHASE4_HANDOFF.md` and `docs/PHASE_4.md` before changing these features.

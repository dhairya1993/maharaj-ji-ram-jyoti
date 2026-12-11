# Google Antigravity — v0.3.0 verification and continuation prompt

You are continuing an existing project. Do not recreate it or overwrite working code.

Project: MAHARAJ JI RAM JYOTI — a non-commercial digital seva inspired by Neem Karoli Baba Maharaj Ji, encouraging Shri Ram Naam Jaap.

Current version: 0.3.0. Read `README.md`, `ANTIGRAVITY_HANDOFF.md`, `docs/PRODUCT_SPEC.md`, and `docs/SUPABASE_SETUP.md` first.

## Part A — verify the existing implementation
1. Inspect the complete repository, package.json and Git status.
2. Preserve all existing work; create a safe Git checkpoint if appropriate.
3. Run `npm install`.
4. Run `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`.
5. Fix actual code errors. Do not remove existing functionality to silence checks.
6. Review `lib/supabase-browser.ts` and `components/account-control.tsx` for correct Supabase JS usage, PKCE OAuth handling, session persistence and graceful error states.
7. Review the guest import flow: it must ask the user, use an idempotency UUID, and never erase guest data before successful import.
8. Review `record_one_jaap` and `reset_current_mala`: every deliberate tap is one server-side Jaap, retries cannot double-count, and reset must preserve lifetime totals.
9. Review SQL migrations 0001, 0002 and 0003 for syntax, RLS, grants, ownership isolation, function search_path, idempotency and data validation.

## Part B — local verification
1. Confirm the site works without Supabase credentials in guest mode.
2. Confirm the account modal clearly says auth is not configured when env values are absent.
3. Confirm the Global Ram Naam section never shows fabricated numbers.
4. Confirm the signed-in Jaap button shows a saving state and reports errors instead of silently losing a tap.
5. Do not invent a live Supabase connection or mark OAuth as tested without real credentials.

## Part C — optional development Supabase setup
Only if the user supplies/configures a development Supabase project:
1. Copy `.env.example` to `.env.local` and fill only the public URL and anon/publishable key.
2. Apply migrations 0001, 0002 and 0003 in order after reviewing them.
3. Configure Email and Google OAuth as described in `docs/SUPABASE_SETUP.md`.
4. Test signup, email confirmation, Google login, logout, guest import, cross-device data, concurrent Jaap requests, duplicate retries and Mala reset.
5. Verify the global aggregate RPC only after authenticated Jaap writes are confirmed.

## Constraints
- ₹0 budget.
- No paid APIs, ads, donations, monetization, production deployment or domain purchase.
- One primary agent; avoid redundant repository scans and repeated tests.
- No service-role key in browser code or `NEXT_PUBLIC_` variables.
- Do not implement offline sync or account deletion without a reviewed, secure design.
- Report actual test results and all remaining blockers.

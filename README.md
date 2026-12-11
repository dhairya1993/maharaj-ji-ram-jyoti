# Maharaj Ji Ram Jyoti

**महाराज जी की प्रेरणा, श्री राम का स्मरण।**  
*A Digital Seva Inspired by Neem Karoli Baba Maharaj Ji.*

An independent, non-commercial devotional website intended to encourage Shri Ram naam smaran, love, kindness and service. It is not an official website of any ashram, trust or organization.

## Current implementation — v0.7.0

### Core Jaap experience
- Responsive devotional landing page with Gujarati, Hindi and English interface switching.
- Manual Ram Naam counter: one intentional tap = one Jaap.
- 108 Jaap = one completed Mala = one Digital Jyoti.
- Guest progress saved in browser LocalStorage; optional Supabase account and cloud Jaap.
- Personal summary, seven-day activity chart, current-Mala reset and completion modal.
- Optional soft sound; no ads, payments or mandatory account.

### Phase 4 — Bhakti experience
- 40-day Ram Naam Sankalp with daily targets (27, 54, 108 or 216).
- Private local Ram Naam Wall, Bhakti Library starter mantras, Maharaj Ji remembrance themes, daily Seva inspiration and personal Bhakti Snapshot.
- Gujarati, Hindi and English content.
- See `docs/PHASE_4.md`.

### Phase 5 — Privacy and community features
- Cloud Sankalp and moderated Ram Naam Wall submissions.
- Approved public Wall entries expose text only, not user identity.
- Personal JSON export and personal Seva-data deletion. The latter retains the Supabase Auth account.
- PWA manifest, offline shell and install prompt.
- Migration: `0004_sankalp_wall_privacy.sql`.
- See `docs/PHASE_5.md`.

### Phase 6 — Offline Jaap and moderation
- Device-local offline queue for signed-in Jaap with idempotent request IDs and later sync.
- Admin-only Ram Naam Wall moderation backed by PostgreSQL JWT `app_metadata.role` checks.
- Security headers, keyboard skip navigation, reduced-motion support and metadata improvements.
- Migration: `0005_offline_queue_admin_security.sql`.
- See `docs/PHASE_6.md`.

### Phase 7 — Expanded Bhakti Library
- Searchable collection of 9 devotional entries across Shri Ram, Hanuman and peace-prayer categories.
- Gujarati, Hindi and English text, meanings and editorial/tradition notes.
- Category filters, saved-only filter, local bookmarks and copy action.
- No new Supabase migration; bookmarks are stored in this browser only.
- See `docs/PHASE_7.md` and `ANTIGRAVITY_PHASE7_HANDOFF.md`.

## Important limitations and verification status

- SQL migrations have not been applied to a live Supabase project in this package. Test them in a development project first.
- Full Next.js production build, live PostgreSQL/RLS integration and end-to-end offline browser testing must be completed in Antigravity before launch.
- Unsynced offline Jaap can be lost if browser site data is cleared before sync.
- Bhakti bookmarks are device-local and do not sync across accounts/devices.
- Full Supabase Auth account deletion and a hosted admin role-management screen are not implemented.
- The complete Hanuman Chalisa is intentionally omitted until its text and edition can be carefully verified.
- Never expose a Supabase service-role key in browser code or any `NEXT_PUBLIC_` variable.

## Requirements and local run

- Node.js 20.9+ (Node 22 recommended)
- npm

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Verification commands

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

## Supabase setup

See `docs/SUPABASE_SETUP.md`. Guest mode does not require Supabase credentials. Optional authentication, authenticated Jaap, Sankalp, community Wall and aggregate totals use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` when configured.

Apply migrations `0001` through `0005` in order to a development project, then test with separate ordinary and admin accounts. Admin role assignment must happen through a trusted owner/server-side process using `app_metadata`; never use user-editable `user_metadata` for authorization.

## Data and privacy

- Guest Jaap and Bhakti bookmarks are stored in the current browser only.
- Signed-in Jaap and cloud Sankalp/community submissions are stored in Supabase under the relevant database policies and RPC controls.
- Offline Jaap queue is browser-local until synced; the pending queue is not a durable cloud backup.
- Global community UI reads aggregate totals only. Personal histories and identities are not displayed in that public aggregate.
- Personal Seva-data deletion does not delete the Auth account.

## Counting rules

- One user-initiated button press records one Jaap.
- No automatic or background counting.
- Each 108 Jaap completes one Mala and illuminates one Jyoti.
- The current Mala resets after completion; lifetime totals remain.
- Authenticated server writes use idempotency keys and atomic database operations.

## Zero-cost policy

No paid services, domain, API, billing or production deployment are required for local development. Free-tier quotas and provider terms may change. Do not deploy without explicit project-owner approval.

## Phase 8 — Daily Bhakti Calendar

Phase 8 adds a trilingual daily practice calendar, completion streaks, optional private reflections and a local JSON export. Journal entries stay in the current browser and are not synced to Supabase. See `docs/PHASE_8.md` for privacy details and verification steps.


## Latest update — Phase 9 (v0.9.0)

Mantra Audio & Listening Experience: browser-native speech playback for four short mantras, repeat controls, progress tracking, and Gujarati/Hindi/English UI. See `docs/PHASE_9.md` and `ANTIGRAVITY_PHASE9_HANDOFF.md`. Browser voice quality and pronunciation depend on installed device voices; this is not a professional devotional recording.


## Phase 10 — Release Candidate Audit

Version `1.0.0-rc.1` adds canonical-site metadata configuration, robots and sitemap routes, a minimal health endpoint, and additional production security headers. See `docs/PHASE_10.md` and `ANTIGRAVITY_PHASE10_HANDOFF.md` for required deployment checks.

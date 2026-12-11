# Antigravity Handoff — Maharaj Ji Ram Jyoti v0.4.0

Open this existing project folder. Do not create a new project or overwrite working features.

## Phase 4 changes
- `components/phase-four-seva.tsx`: 40-day Sankalp, private local Ram Naam Wall, mantra library, Maharaj Ji reflection content, daily Seva idea, personal Bhakti snapshot.
- `lib/phase-four.js`: tested pure helpers for Sankalp dates/progress, wall input sanitization and deterministic daily Seva selection.
- `tests/phase-four.test.mjs`: Phase 4 unit tests.
- `app/globals.css`: Phase 4 responsive styles.
- `components/ram-jyoti-app.tsx`: Phase 4 sections and navigation integrated.
- `docs/PHASE_4.md`: feature scope and privacy limitations.

## Important current limitations
1. Sankalp and Ram Naam Wall are local-browser features in v0.4.0. They do not yet sync to the user's Supabase account or another device.
2. Ram Naam Wall is private to the browser. Do not publish it publicly or claim it is a global wall.
3. Full Hanuman Chalisa text is not included until source text is proofread.
4. Maharaj Ji section uses general reflection themes, not invented quotations. Historical details need source references before publication.
5. No production deployment, paid service, billing or domain purchase is authorized.

## First run and verification
```bash
npm install
npm test
npm run lint
npm run typecheck
npm run build
npm run dev
```

Fix only reproducible errors. Preserve the existing Jaap counter, 108-count Mala rule, Digital Jyoti, optional authentication, Supabase RPC integration and global aggregate counter. Do not replace working code with mock data.

## Next suggested work after v0.4.0
- Add authenticated Supabase storage and cross-device sync for Sankalp.
- Add private wall cloud backup (optional).
- Build moderation queue before any public Ram Naam Wall.
- Add carefully proofread devotional texts with source/copyright review.
- Add account deletion and offline Jaap queue only after security review.

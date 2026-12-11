# Antigravity Handoff — Phase 10 Release Candidate Audit

Project: Maharaj Ji Ram Jyoti  
Version: 1.0.0-rc.1

## Objective

Audit the integrated Phase 1–9 project and complete the Phase 10 release-candidate checks without deleting working features, resetting user data, inventing credentials, or deploying without explicit approval.

## First steps

1. Inspect the entire repository and current Git diff before editing.
2. Read `docs/PHASE_10.md`, `docs/SUPABASE_SETUP.md`, and all previous phase docs.
3. Preserve guest Jaap, authenticated Jaap, offline queue, Sankalp, moderated Ram Naam Wall, Admin tools, Bhakti Library, Journal, and Mantra Audio.
4. Do not add paid services or APIs. Do not put Supabase service-role secrets in browser code or `NEXT_PUBLIC_*` variables.

## Phase 10 changes already included

- `NEXT_PUBLIC_SITE_URL` validation helper.
- Conditional canonical metadata base.
- `app/robots.ts` and `app/sitemap.ts`.
- Minimal `/api/health` endpoint that exposes no secrets or user data.
- Defensive response headers and production-only HSTS.
- Updated docs and release checklist.

## Required commands

```bash
npm install
npm test
npm run typecheck
npm run build
npm run lint
```

If a command fails, diagnose and fix only verified project issues. Do not suppress errors, weaken TypeScript, delete tests, or claim a command passed if it did not run. Capture exact command output and package versions.

## Required functional checks

- Run guest mode with no Supabase variables.
- Run auth and cloud Jaap against a disposable Supabase project after reviewing migrations 0001–0005.
- Test idempotency, RLS isolation, admin/non-admin moderation authorization, offline queue ownership and retry behavior.
- Test export/deletion behavior; do not claim Auth account deletion exists.
- Test speech synthesis controls in Chromium and at least one additional browser.
- Check keyboard navigation, screen-reader labels, responsive layouts and reduced motion.
- Verify `robots.txt`, `sitemap.xml`, metadata and `/api/health` with `NEXT_PUBLIC_SITE_URL` configured to the real domain.

## Safety and deployment constraints

- Never fabricate `.env.local`, Supabase credentials, admin identities, canonical domains or test results.
- Do not run destructive SQL against production.
- Do not deploy or change DNS without explicit user approval.
- Treat this as a release candidate until the checklist in `docs/PHASE_10.md` is complete.

## Final report format

Report each item as PASS / FAIL / NOT RUN, include the exact command or manual test, relevant output, and remaining blockers. Provide the updated file list and do not overstate production readiness.

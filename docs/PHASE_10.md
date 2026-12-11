# Phase 10 — Release Candidate Audit

Version: 1.0.0-rc.1

## Scope

Phase 10 consolidates the Phase 1–9 project as a release candidate. It adds operational and search-engine foundations without inventing a production domain or claiming that an unconfigured backend is live.

## Implemented in this phase

- Canonical site origin helper validates `NEXT_PUBLIC_SITE_URL` and rejects credentials, query strings, fragments and non-HTTP(S) schemes.
- `metadataBase` is configured only when a valid canonical origin is supplied.
- Open Graph metadata includes site name and Hindi locale.
- `/robots.txt` allows public crawling and includes the sitemap URL only when the canonical origin is configured.
- `/sitemap.xml` emits the homepage URL only when a real canonical origin is configured; no placeholder domain is fabricated.
- `GET /api/health` returns a minimal, non-sensitive process status with `Cache-Control: no-store`. It does not claim database readiness.
- Additional defensive headers: DNS prefetch control, cross-domain policy, origin-agent-cluster, and production-only HSTS.
- Corrected stale setup documentation about the Phase 6 offline Jaap queue.
- Package version advanced to `1.0.0-rc.1` to make the release-candidate status explicit.

## Automated verification

Run from the project root:

```bash
npm install
npm test
npm run typecheck
npm run build
```

The dependency-free Node tests cover pure logic and static contracts. Typecheck and production build must be run after installing dependencies; they are not marked as passed merely because the ZIP was created.

## Required release checklist — not completed by source packaging

- [ ] Set `NEXT_PUBLIC_SITE_URL` to the final verified HTTPS domain.
- [ ] Apply migrations `0001` through `0005` to a disposable Supabase project in order.
- [ ] Verify guest mode works with Supabase environment variables absent.
- [ ] Verify email and Google auth, callback URLs, sign-out and expired-session handling.
- [ ] Verify Jaap RPC idempotency by replaying the same request UUID.
- [ ] Verify RLS: one account cannot read or mutate another account's private rows.
- [ ] Verify non-admin cannot call moderation RPCs and a trusted admin can.
- [ ] Verify pending offline Jaap queue syncs only to its owning account and survives transient network errors.
- [ ] Verify personal-data deletion behavior and confirm Auth account deletion is still not offered.
- [ ] Test browser speech availability, pause/resume, stop, repeat changes and screen-reader status announcements on target browsers.
- [ ] Test keyboard-only navigation, visible focus, contrast, zoom/reflow and mobile layouts.
- [ ] Inspect `/robots.txt`, `/sitemap.xml`, Open Graph metadata and `/api/health` on the actual deployment.
- [ ] Run dependency audit and review any high/critical advisories before launch.
- [ ] Configure backups, Supabase Auth redirect allowlist, domain HTTPS and Vercel environment variables.

## Known limitations

- No production domain is assumed or embedded.
- No live Supabase project was available for integration/RLS verification.
- The health endpoint checks only that the Next.js route can respond; it is not a database health probe.
- HSTS is added only in production. Do not enable it before HTTPS and subdomain readiness are confirmed.
- The browser-generated mantra voice is not a recorded devotional audio track.
- Full Supabase Auth account deletion is not implemented.
- Full WCAG certification, penetration testing, dependency vulnerability review and production deployment remain external release gates.

## Release decision

**Release candidate only. Not production-certified.** Promote to production only after the checklist is completed against the actual configured domain and Supabase project.

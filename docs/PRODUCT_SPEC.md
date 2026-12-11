# Product specification

## Product identity
- Name: Maharaj Ji Ram Jyoti
- Tagline: महाराज जी की प्रेरणा, श्री राम का स्मरण।
- Purpose: Independent, non-commercial digital seva inspired by Neem Karoli Baba Maharaj Ji, encouraging remembrance of Shri Ram.

## Core user promise
A visitor can open the site and begin Ram Naam Jaap immediately, without creating an account or paying.

## Jaap rules
- One deliberate tap equals one Jaap.
- 108 Jaap equals one Mala.
- One completed Mala illuminates one Digital Jyoti.
- No auto-increment, no leaderboard, no streak pressure.
- Guest progress is local in v0.1.0; authenticated cross-device storage is a later phase.

## Language support
Gujarati, Hindi and English. Sanskrit mantra spelling is kept consistent.

## Non-commercial safeguards
No ads, subscriptions, paid membership, donations or monetization. Do not claim official association with any ashram or trust. Distinguish documented history, oral tradition and personal devotee accounts.

## Phase 2 additions (v0.2.0)
- Aggregate-only Global Ram Naam RPC: total Jaap, Mala, Jyoti, today's Jaap and contributing account count.
- Global counter UI shows an explicit not-configured state rather than fabricated zero values.
- Public browser integration uses only Supabase URL + anon/publishable key.
- Added signup profile/stat bootstrap trigger.
- Added idempotent guest snapshot import RPC foundation for a later authenticated migration flow.
- Authenticated Jaap submission and account login are still not active in this build.


## Phase 4 additions (v0.4.0)
- Personal 40-day Ram Naam Sankalp with a selectable daily target and non-punitive missed-day handling.
- Sankalp progress uses existing daily Jaap counts; counts recorded earlier on the start date are excluded through a baseline snapshot.
- Private, local-browser Ram Naam Wall. Entries are not publicly published.
- Bhakti Library with three copyable mantras and a quiet reading prompt. Full Hanuman Chalisa text is deferred until it can be proofread.
- Maharaj Ji remembrance themes and source-integrity note; no fabricated attributed quotations.
- Daily Seva inspiration and a personal Bhakti summary.
- Sankalp and Wall are local-only in this version; cloud sync and public moderation remain future work.

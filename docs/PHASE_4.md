# Phase 4 — Complete Bhakti Experience (v0.4.0)

## Implemented

### 40-Day Ram Naam Sankalp
- Optional 40-day personal practice plan.
- Daily target choices: 27, 54, 108 or 216 Jaap.
- Progress is calculated from the existing daily Jaap totals.
- Jaap completed before the Sankalp starts on its first day is excluded using a baseline count.
- Missed days do not reset or punish the user.
- The plan is stored in this browser's LocalStorage in this release.

### My Ram Naam Wall
- Add personal Shri Ram Naam entries.
- Remove entries from the personal wall.
- Input is length-limited and stored as text, not HTML.
- Entries are private to this browser and are NOT published to a global wall.
- Maximum 100 local entries.

### Bhakti Library
- Three copyable mantra cards:
  - श्री राम जय राम जय जय राम
  - ॐ श्री हनुमते नमः
  - श्री रामचन्द्राय नमः
- A quiet remembrance reading prompt.
- Full Hanuman Chalisa text is intentionally not inserted until it can be checked carefully for textual accuracy.

### Maharaj Ji remembrance
- Adds a short respectful introduction and reflection themes: love, seva and remembrance of God.
- Does not invent attributed quotations or claim official Ashram affiliation.
- Includes an editorial note requiring reliable sourcing for historical details and attributed statements.

### Daily Seva Inspiration
- One small kindness/service idea is selected deterministically for each date.
- Native share sheet is used where supported; otherwise the text can be copied.

### My Bhakti Snapshot
- Displays current Jaap, completed Mala, Digital Jyoti and today's Jaap from the existing Jaap state.

### Languages
- Phase 4 content supports Gujarati, Hindi and English.

## Data and privacy limitations

- Sankalp plan and Ram Naam Wall entries are currently stored locally in the browser.
- They do not sync to a signed-in account or across devices in v0.4.0.
- Ram Naam Wall is a private personal wall, not a public community feed.
- No user-submitted content is published publicly.
- A future phase can add authenticated cloud sync for Sankalp and a moderated submission workflow for a public wall.

## Verification

Run:

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

The local test suite includes Sankalp date arithmetic, first-day baseline handling, 40-day cap, wall input sanitization and daily Seva selection. The test suite is expected to run without a Supabase project.

Full Next.js typecheck/build still requires `npm install` to complete successfully in the target environment.

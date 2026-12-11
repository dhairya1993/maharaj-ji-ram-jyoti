# Phase 8 — Daily Bhakti Calendar & Private Journal

Version: 0.8.0  
Budget target: ₹0  
Languages: Gujarati, Hindi, English

## Delivered

- Daily Bhakti Calendar with a 14-day completion view.
- User can mark or undo today's remembrance practice.
- Completed-day total and current consecutive-day streak.
- Optional private daily reflection, limited to 500 characters.
- Local JSON export of the journal.
- Gujarati, Hindi and English interface copy.
- Browser-local storage only; no journal data is sent to Supabase or a third party.
- Input sanitation for date keys, control characters, reflection length and stored records.

## Privacy and behavior

- Journal storage key: `maharaj-ji-ram-jyoti-daily-journal-v1`.
- This journal is device/browser-specific and is not synced across devices.
- Clearing browser storage removes this local journal. Users should export a backup before clearing site data.
- Streak calculation counts consecutive completed dates ending today, or yesterday if today has not yet been marked.
- This is a devotional practice log, not a scripture, religious authority, or wellbeing/medical tracker.

## Verification

Run:

```bash
npm test
npm run typecheck
npm run build
```

The automated tests cover date validation, sanitization, completed-day totals and streak logic. Full Next.js build and live deployment must be verified in an environment with dependencies installed.

# Phase 9 — Mantra Audio & Listening Experience

Version: 0.9.0

## Delivered

- Added a trilingual mantra listening component for Shri Ram Naam, Hanuman Namah, Sita Ram and Shanti Mantra.
- Uses the browser's built-in Web Speech API (`speechSynthesis`); no audio API key, paid provider, remote audio file or tracking service is required.
- Play, pause, stop and restart controls.
- Repeat targets are restricted to 1, 3, 5 and 11 repetitions.
- Displays completed repetitions and a bounded progress indicator.
- Added a responsive Mantra Audio navigation link for desktop and mobile.
- Added helper-level tests for repeat target sanitization and progress calculations.

## Important behavior and limitations

- This is device-generated speech, not a professional devotional recording or a temple recording.
- Voice availability, pronunciation, accent and quality depend on browser and operating-system voices. Gujarati and Sanskrit pronunciation may vary.
- The browser may require a user gesture before speech playback. The feature does not autoplay.
- Speech playback is not guaranteed to work in every browser. The mantra text remains visible if speech synthesis is unavailable.
- This phase does not include the full Hanuman Chalisa or full Aarti lyrics. Do not label the short mantras as complete scripture or Aarti editions.

## Verification

Run:

```bash
npm test
npm run typecheck
npm run build
```

The automated Node test suite was run during packaging. Full TypeScript and Next.js production build verification must be completed in an environment with dependencies installed.

# Antigravity Handoff — Phase 9 (v0.9.0)

Project: Maharaj Ji Ram Jyoti

## Objective
Review and complete the Phase 9 Mantra Audio & Listening Experience without breaking Phase 1–8 features.

## Implemented files
- `components/phase-nine-audio.tsx` — trilingual browser-native mantra speech player.
- `lib/phase-nine.js` — repeat-target validation and progress helpers.
- `tests/phase-nine.test.mjs` — helper tests.
- `app/globals.css` — responsive Phase 9 styling.
- `components/ram-jyoti-app.tsx` — desktop/mobile navigation and component integration.
- `docs/PHASE_9.md` — behavior and limitations.

## Required checks
1. Run `npm install`.
2. Run `npm test` and confirm all tests pass.
3. Run `npm run typecheck` and repair any type errors.
4. Run `npm run build` and repair any build errors.
5. Manually test on Chrome desktop and Android/iOS browsers where available:
   - Gujarati, Hindi and English UI selection.
   - Play, pause/resume, stop, restart.
   - 1, 3, 5 and 11 repetitions.
   - Change mantra and language while speaking; ensure old speech stops.
   - Browser without Speech Synthesis still displays mantra text and an explanatory message.
   - Mobile navigation scrolls to `#mantra-audio`.
6. Check keyboard focus, accessible labels, mobile layout and reduced-motion behavior.
7. Verify existing Jaap, login, Sankalp, moderation, Bhakti Library and Journal features remain intact.

## Constraints
- Keep the project at ₹0 additional service cost.
- Do not add external audio APIs, paid services, API keys or unlicensed audio files.
- Do not describe browser-generated speech as a recorded singer, temple recording or authentic Sanskrit pronunciation.
- Do not add full Hanuman Chalisa/Aarti text unless a reliable text edition and its provenance are reviewed first.
- Do not deploy to production without explicit instruction.

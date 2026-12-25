import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { addOneJaap, EMPTY_JAAP_STATE, JAAP_PER_MALA } from '../lib/jaap.js';
import {
  computeMalaBeadLayout,
  getBeadDisplayState,
  getLocalizedMalaCopy,
  resolveMalaRenderMode,
  shouldAcceptBeadTap,
  TOTAL_MALA_BEADS,
} from '../lib/mala-display.js';

const root = process.cwd();

test('Phase 17A.35: initial bead state starts at bead 1 of 108', () => {
  const display = getBeadDisplayState(EMPTY_JAAP_STATE);
  assert.equal(display.totalBeads, 108);
  assert.equal(display.completedInMala, 0);
  assert.equal(display.activeBeadIndex, 0);
  assert.equal(display.activeBeadNumber, 1);
  assert.equal(display.remainingInMala, 108);
  assert.equal(display.progressPercent, 0);
});

test('Phase 17A.35: bead advances smoothly across +1 Jaap and 108th Mala/Diya transition', () => {
  let state = { ...EMPTY_JAAP_STATE };
  for (let i = 0; i < JAAP_PER_MALA - 1; i += 1) {
    state = addOneJaap(state, new Date('2026-12-25T06:00:00Z'));
  }

  const beforeLastBead = getBeadDisplayState(state);
  assert.equal(beforeLastBead.completedInMala, 107);
  assert.equal(beforeLastBead.activeBeadNumber, 108);
  assert.equal(beforeLastBead.remainingInMala, 1);
  assert.equal(beforeLastBead.totalMala, 0);
  assert.equal(beforeLastBead.totalJyoti, 0);

  // Count the 108th bead -> completes 1 Mala and 1 Digital Diya, next Mala starts at bead 1
  state = addOneJaap(state, new Date('2026-12-25T06:01:00Z'));
  const afterComplete = getBeadDisplayState(state);
  assert.equal(afterComplete.completedInMala, 0);
  assert.equal(afterComplete.activeBeadNumber, 1);
  assert.equal(afterComplete.totalJaap, 108);
  assert.equal(afterComplete.totalMala, 1);
  assert.equal(afterComplete.totalJyoti, 1);
});

test('Phase 17A.35: rapid double-tap and busy guards prevent duplicate Jaap counting', () => {
  assert.equal(
    shouldAcceptBeadTap({ lastTapAt: 0, now: 1000, busy: false, ready: true }),
    true
  );
  // Rapid tap 50ms later is rejected
  assert.equal(
    shouldAcceptBeadTap({ lastTapAt: 1000, now: 1050, busy: false, ready: true }),
    false
  );
  // Busy or not-ready rejects even after cooldown
  assert.equal(
    shouldAcceptBeadTap({ lastTapAt: 1000, now: 2000, busy: true, ready: true }),
    false
  );
  assert.equal(
    shouldAcceptBeadTap({ lastTapAt: 1000, now: 2000, busy: false, ready: false }),
    false
  );
  // Intentional next chant tap after cooldown is accepted
  assert.equal(
    shouldAcceptBeadTap({ lastTapAt: 1000, now: 1220, busy: false, ready: true }),
    true
  );
});

test('Phase 17A.35: 108-bead mala layout computes 108 distinct non-overlapping points plus Sumeru', () => {
  const layout = computeMalaBeadLayout(TOTAL_MALA_BEADS);
  assert.equal(layout.count, 108);
  assert.equal(layout.beads.length, 108);
  assert.ok(Number.isFinite(layout.sumeru.x) && Number.isFinite(layout.sumeru.y));

  for (let i = 0; i < layout.beads.length; i += 1) {
    const a = layout.beads[i];
    const b = layout.beads[(i + 1) % layout.beads.length];
    const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    assert.ok(dist > 0.04, `Adjacent beads ${i} and ${(i + 1) % 108} should have non-zero separation`);
  }
});

test('Phase 17A.35: render mode falls back cleanly without WebGL or with reduced motion', () => {
  assert.equal(
    resolveMalaRenderMode({ webglAvailable: false, reducedMotion: false, userPreference: 'auto' }),
    'lightweight'
  );
  assert.equal(
    resolveMalaRenderMode({ webglAvailable: true, reducedMotion: true, userPreference: 'auto' }),
    'lightweight'
  );
  assert.equal(
    resolveMalaRenderMode({ webglAvailable: true, reducedMotion: false, userPreference: 'lightweight' }),
    'lightweight'
  );
  assert.equal(
    resolveMalaRenderMode({ webglAvailable: true, reducedMotion: false, userPreference: 'auto' }),
    '3d'
  );
});

test('Phase 17A.35: trilingual mantra and accessible chant labels preserve devotional text', () => {
  const gu = getLocalizedMalaCopy('gu');
  const hi = getLocalizedMalaCopy('hi');
  const en = getLocalizedMalaCopy('en');

  assert.equal(gu.chantAction, 'એક રામ નામ જાપ કરો');
  assert.equal(gu.mantraScript, 'શ્રી રામ જય રામ જય જય રામ');
  assert.equal(hi.mantraScript, 'श्री राम जय राम जय जय राम');
  assert.equal(en.chantAction, 'I chanted one naam');
});

test('Phase 17A.35: lazy loading, visibility lifecycle, cleanup, and offline/cloud separation contracts hold', () => {
  const wrapper = fs.readFileSync(path.join(root, 'components', 'mala-3d-experience.tsx'), 'utf8');
  const canvas = fs.readFileSync(path.join(root, 'components', 'mala-3d-canvas.tsx'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'components', 'ram-jyoti-app.tsx'), 'utf8');

  assert.match(wrapper, /dynamic\(\(\) => import\('\.\/mala-3d-canvas'\),\s*\{\s*ssr:\s*false/s);
  assert.match(wrapper, /aria-live="polite"/);
  assert.match(wrapper, /role="button"/);

  assert.match(canvas, /visibilitychange/);
  assert.match(canvas, /IntersectionObserver/);
  assert.match(canvas, /webglcontextlost/);
  assert.match(canvas, /InstancedMesh/);
  assert.match(canvas, /renderer\?\.dispose\(\)/);
  assert.doesNotMatch(canvas, /recordCloudJaapBatch|supabase/);

  assert.match(app, /import Mala3dExperience from '@\/components\/mala-3d-experience'/);
  assert.match(app, /shouldAcceptBeadTap/);
  assert.match(app, /chantInFlightRef/);
});

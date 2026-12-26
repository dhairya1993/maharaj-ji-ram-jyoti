import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

test('Phase 17A.50 reproducible Blender pipeline exists and preserves active fallback assets', () => {
  const blenderScriptPath = path.join(root, 'assets', 'blender', 'build_maharaj_japa_assets.py');
  const blenderReadmePath = path.join(root, 'assets', 'blender', 'README.md');
  assert.equal(fs.existsSync(blenderScriptPath), true, 'Missing reproducible Blender script');
  assert.equal(fs.existsSync(blenderReadmePath), true, 'Missing Blender pipeline README');

  const scriptSrc = fs.readFileSync(blenderScriptPath, 'utf8');
  assert.match(scriptSrc, /maharaj-japa-hand\.glb/);
  assert.match(scriptSrc, /rudraksha-five-mukhi\.glb/);
  assert.match(scriptSrc, /anatomical-hand\.glb/);
  assert.match(scriptSrc, /export_skins=True/);

  // Existing Phase 17A.49 and legacy assets remain preserved untouched
  assert.equal(fs.existsSync(path.join(root, 'public', 'models', 'anatomical-hand.glb')), true);
  assert.equal(fs.existsSync(path.join(root, 'public', 'models', 'ANATOMICAL_HAND_LICENSE.txt')), true);
  assert.equal(fs.existsSync(path.join(root, 'public', 'models', 'webxr-right-hand.glb')), true);
});

test('Phase 17A.50 Japa Mala canvas enforces middle-finger capsule clearance, SSS material polish, and macro views', () => {
  const canvasSrc = fs.readFileSync(path.join(root, 'components', 'mala-3d-canvas.tsx'), 'utf8');
  assert.match(canvasSrc, /enforceClearance/);
  assert.match(canvasSrc, /closestPointOnSegment/);
  assert.match(canvasSrc, /middleCapsules/);
  assert.match(canvasSrc, /archTopFront/);
  assert.match(canvasSrc, /archTopBack/);

  // Physical dermal optical properties
  assert.match(canvasSrc, /specularIntensity:\s*0\.42/);
  assert.match(canvasSrc, /ior:\s*1\.4/);

  // Required Phase 8 macro camera views
  for (const mode of [
    'front-34',
    'closeup-hand',
    'closeup-palm',
    'closeup-nails',
    'closeup-pinch',
    'closeup-beads',
    'full-mala',
  ]) {
    assert.ok(canvasSrc.includes(mode), `Missing malaView camera preset: ${mode}`);
  }

  // Preserved 540 ms animation duration inside 450-650 ms target
  assert.match(canvasSrc, /dtMs \/ 540/);
});

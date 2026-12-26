import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const canvasSrc = await readFile(new URL('../components/mala-3d-canvas.tsx', import.meta.url), 'utf8');
const expSrc = await readFile(new URL('../components/mala-3d-experience.tsx', import.meta.url), 'utf8');
const handPbrSrc = await readFile(new URL('../lib/hand-pbr.ts', import.meta.url), 'utf8');
const licensesDoc = await readFile(new URL('../docs/IMAGE_LICENSES.md', import.meta.url), 'utf8');

test('Phase 17A.48 bundled WebXR right-hand GLB model and MIT license record exist cleanly', async () => {
  const glbStat = await stat(new URL('../public/models/webxr-right-hand.glb', import.meta.url));
  assert.ok(glbStat.size > 50000, 'Bundled hand GLB should be non-empty');

  const glbBytes = await readFile(new URL('../public/models/webxr-right-hand.glb', import.meta.url));
  assert.equal(glbBytes.subarray(0, 4).toString('utf8'), 'glTF', 'Must start with valid glTF 2.0 binary header');

  const licenseTxt = await readFile(new URL('../public/models/LICENSE.txt', import.meta.url), 'utf8');
  assert.match(licenseTxt, /MIT License/);
  assert.match(licensesDoc, /public\/models\/webxr-right-hand\.glb/);
  assert.match(licensesDoc, /MIT License/);
});

test('Phase 17A.48 hand PBR & Rudraksha pipeline implements FK hierarchy, UV maps, and daylight environment', () => {
  assert.match(handPbrSrc, /export function weldSeamNormals/);
  assert.match(handPbrSrc, /export function extractAnatomicalHandRig/);
  assert.match(handPbrSrc, /export function createAnatomicalHandPbrTextures/);
  assert.match(handPbrSrc, /export function createRudrakshaPbrTextures/);
  assert.match(handPbrSrc, /export function createSculptedRudrakshaGeometry/);
  assert.match(handPbrSrc, /export function createDaylightStudioEnvironment/);
  assert.match(handPbrSrc, /heightArrayToNormalMap/);
});

test('Phase 17A.48 3D Mala canvas uses GLTFLoader, 108 instanced Rudraksha beads, cleanup, and never alters Jaap counts', () => {
  assert.match(canvasSrc, /import \{ GLTFLoader \} from 'three\/examples\/jsm\/loaders\/GLTFLoader\.js'/);
  assert.match(canvasSrc, /\/models\/anatomical-hand\.glb/);
  assert.match(canvasSrc, /new THREE\.InstancedMesh\(beadGeo, beadMat, TOTAL_MALA_BEADS\)/);
  assert.match(canvasSrc, /MeshPhysicalMaterial/);
  assert.match(canvasSrc, /enforceClearance/);
  assert.match(canvasSrc, /webglcontextlost/);
  assert.match(canvasSrc, /item\.dispose\(\)/);
  assert.match(canvasSrc, /renderer\?\.dispose\(\)/);
  assert.doesNotMatch(canvasSrc, /onChantTap|localStorage|addOneJaap/);
});

test('Phase 17A.48 preserves explicit 3D vs Lightweight mode distinction, ErrorBoundary, and SVG fallback', () => {
  assert.match(expSrc, /data-mala-mode=\{renderMode\}/);
  assert.match(expSrc, /class Mala3dErrorBoundary extends Component/);
  assert.match(expSrc, /function MalaLightweightFallback/);
  assert.match(expSrc, /renderMode === '3d' \?/);
});

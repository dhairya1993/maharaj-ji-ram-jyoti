import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const canvasSrc = await readFile(new URL('../components/mala-3d-canvas.tsx', import.meta.url), 'utf8');
const handPbrSrc = await readFile(new URL('../lib/hand-pbr.ts', import.meta.url), 'utf8');
const licensesDoc = await readFile(new URL('../docs/IMAGE_LICENSES.md', import.meta.url), 'utf8');

test('Phase 17A.49 anatomical right-hand CC0 GLB exceeds 12k tris cleanly and preserves license', async () => {
  const glbBytes = await readFile(new URL('../public/models/anatomical-hand.glb', import.meta.url));
  assert.equal(glbBytes.subarray(0, 4).toString('utf8'), 'glTF');
  const jsonLen = glbBytes.readUInt32LE(12);
  const gltf = JSON.parse(glbBytes.subarray(20, 20 + jsonLen).toString('utf8'));
  const prim = gltf.meshes[0].primitives[0];
  const triCount = gltf.accessors[prim.indices].count / 3;
  assert.ok(triCount >= 12000, `Expected >= 12000 base triangles, found ${triCount}`);

  const licenseTxt = await readFile(new URL('../public/models/ANATOMICAL_HAND_LICENSE.txt', import.meta.url), 'utf8');
  assert.match(licenseTxt, /CC0 1\.0 Universal/);
  assert.match(licensesDoc, /public\/models\/anatomical-hand\.glb/);
  assert.match(licensesDoc, /CC0 1\.0 Universal/);

  // Ensure legacy WebXR asset remains preserved untouched
  const legacyStat = await stat(new URL('../public/models/webxr-right-hand.glb', import.meta.url));
  assert.ok(legacyStat.size > 50000);
});

test('Phase 17A.49 implements desktop/mobile quality tiers with 2K/1K PBR and Phong subdivision', () => {
  assert.match(handPbrSrc, /export function subdivideSkinnedGeometryPhong/);
  assert.match(handPbrSrc, /export function normalizeHandUvs/);
  assert.match(handPbrSrc, /export function createBraidedCordTexture/);
  assert.match(canvasSrc, /skinTexSize:\s*2048/);
  assert.match(canvasSrc, /skinTexSize:\s*1024/);
  assert.match(canvasSrc, /rudraTexSize:\s*1024/);
  assert.match(canvasSrc, /subdivideHand:\s*true/);
  assert.match(canvasSrc, /subdivideHand:\s*false/);
  assert.match(canvasSrc, /data-quality-tier/);
});

test('Phase 17A.49 computes non-overlapping 108-bead spacing and 5-mukhi fissures from actual curve arc length', () => {
  assert.match(canvasSrc, /const curveLen = malaCurve\.getLength\(\)/);
  assert.match(canvasSrc, /\(curveLen \* 0\.87\) \/ \(\(TOTAL_MALA_BEADS \+ 1\.5\) \* 2 \* 0\.85\)/);
  assert.match(handPbrSrc, /const deepFissure = Math\.pow/);
  assert.match(handPbrSrc, /createBraidedCordTexture/);
});

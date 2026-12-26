import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function readGlbJson(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.subarray(0, 4).toString('utf8'), 'glTF', `Invalid glTF magic in ${filePath}`);
  assert.equal(buf.readUInt32LE(4), 2, `Expected glTF v2 in ${filePath}`);
  const jsonLen = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
}

test('Phase 17A.51 Blender-exported GLBs validate cleanly for geometry, materials, textures, and bone hierarchy', () => {
  const desktopGlb = path.join(root, 'public', 'models', 'anatomical-hand-photorealistic.glb');
  const mobileGlb = path.join(root, 'public', 'models', 'anatomical-hand-photorealistic-mobile.glb');
  const rudraGlb = path.join(root, 'public', 'models', 'rudraksha-five-mukhi.glb');
  const legacyHand = path.join(root, 'public', 'models', 'anatomical-hand.glb');
  const webxrHand = path.join(root, 'public', 'models', 'webxr-right-hand.glb');

  for (const p of [desktopGlb, mobileGlb, rudraGlb, legacyHand, webxrHand]) {
    assert.equal(fs.existsSync(p), true, `Missing required model GLB: ${p}`);
  }

  const dJson = readGlbJson(desktopGlb);
  assert.ok(dJson.meshes.some((m) => /cuff/i.test(m.name)), 'Expected draped CottonSleeveCuff mesh in desktop GLB');
  assert.ok(dJson.materials.some((m) => m.name === 'AnatomicalHandGLTFMat_2k'));
  assert.ok(dJson.materials.some((m) => m.name === 'CottonJerseyCC0Mat'));
  assert.equal(dJson.images.length, 6);
  assert.equal(dJson.skins[0].joints.length, 16);
  const dBones = dJson.nodes.filter((n) => (n.name || '').endsWith('_r')).map((n) => n.name);
  assert.equal(dBones.length, 16);
  assert.ok(dBones.includes('hand_r') && dBones.includes('thumb_03_r') && dBones.includes('middle_02_r'));

  const mJson = readGlbJson(mobileGlb);
  assert.ok(mJson.materials.some((m) => m.name === 'AnatomicalHandGLTFMat_1k'));
  assert.equal(mJson.skins[0].joints.length, 16);
  assert.ok(fs.statSync(mobileGlb).size < fs.statSync(desktopGlb).size, 'Mobile GLB must be lighter than Desktop GLB');

  const rJson = readGlbJson(rudraGlb);
  assert.equal(rJson.meshes[0].name, 'RudrakshaFiveMukhi');
  assert.equal(rJson.materials[0].name, 'RudrakshaFiveMukhiMat');
  assert.equal(rJson.images.length, 3);
});

test('Phase 17A.51 baked texture PNGs, Blender source, and CC0 provenance exist cleanly', () => {
  const expectedTextures = [
    'public/textures/hand/hand_basecolor_2k.png',
    'public/textures/hand/hand_normal_2k.png',
    'public/textures/hand/hand_roughness_2k.png',
    'public/textures/hand/hand_ao_2k.png',
    'public/textures/hand/hand_basecolor_1k.png',
    'public/textures/hand/hand_normal_1k.png',
    'public/textures/hand/hand_roughness_1k.png',
    'public/textures/hand/hand_ao_1k.png',
    'public/textures/rudraksha/rudraksha_basecolor_512.png',
    'public/textures/rudraksha/rudraksha_normal_512.png',
    'public/textures/rudraksha/rudraksha_roughness_512.png',
    'public/textures/rudraksha/rudraksha_ao_512.png',
    'public/textures/cord/cord_basecolor_512.png',
    'public/textures/cord/cord_normal_512.png',
    'public/textures/cord/cord_roughness_512.png',
  ];
  for (const rel of expectedTextures) {
    const abs = path.join(root, rel);
    assert.equal(fs.existsSync(abs), true, `Missing texture: ${rel}`);
    const hdr = fs.readFileSync(abs).subarray(1, 4).toString('utf8');
    assert.equal(hdr, 'PNG', `Expected valid PNG header for ${rel}`);
  }

  assert.equal(fs.existsSync(path.join(root, 'assets', 'blender', 'maharaj-japa-hand-source.blend')), true);
  assert.equal(fs.existsSync(path.join(root, 'assets', 'cc0', 'PROVENANCE.json')), true);
  const prov = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'cc0', 'PROVENANCE.json'), 'utf8'));
  assert.ok(prov.length >= 9);
  for (const entry of prov) {
    assert.equal(entry.license, 'CC0 1.0');
    assert.match(entry.sha256, /^[A-F0-9]{64}$/);
  }
});

test('Phase 17A.51 integration supports reversible asset profile selection and reduced motion', () => {
  const handPbrSrc = fs.readFileSync(path.join(root, 'lib', 'hand-pbr.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(root, 'components', 'mala-3d-canvas.tsx'), 'utf8');

  assert.match(handPbrSrc, /export function resolveMalaAssetSelection/);
  assert.match(handPbrSrc, /handModel=legacy|queryOverride === 'legacy'/);
  assert.match(handPbrSrc, /anatomical-hand-photorealistic\.glb/);
  assert.match(handPbrSrc, /anatomical-hand-photorealistic-mobile\.glb/);
  assert.match(handPbrSrc, /rudraksha-five-mukhi\.glb/);

  assert.match(canvasSrc, /resolveMalaAssetSelection/);
  assert.match(canvasSrc, /data-asset-profile/);
  assert.match(canvasSrc, /prefers-reduced-motion: reduce/);
  assert.match(canvasSrc, /buildMalaAndStart/);
});

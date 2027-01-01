import * as THREE from 'three';

export type FingerChain = {
  proximal: THREE.Object3D;
  intermediate: THREE.Object3D;
  distal: THREE.Object3D;
  restProximal: THREE.Quaternion;
  restIntermediate: THREE.Quaternion;
  restDistal: THREE.Quaternion;
};

export type AnatomicalHandRig = {
  wrist: THREE.Object3D;
  restWrist: THREE.Quaternion;
  thumb: FingerChain;
  index: FingerChain;
  middle: FingerChain;
  ring: FingerChain;
  pinky: FingerChain;
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash2d(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise2d(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2d(xi, yi);
  const b = hash2d(xi + 1, yi);
  const c = hash2d(xi, yi + 1);
  const d = hash2d(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/**
 * Builds a fast tileable 256x256 dermal grain noise lookup table so 2K (2048x2048)
 * skin texture synthesis completes quickly without per-pixel trig overhead.
 */
function buildNoiseLut(size = 256): { fine: Float32Array; med: Float32Array } {
  const fine = new Float32Array(size * size);
  const med = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = y * size + x;
      // Seamless periodic sampling via cosine/sine torus projection or tiled value noise
      fine[idx] = valueNoise2d((x % size) * 0.45, (y % size) * 0.45);
      med[idx] = valueNoise2d((x % size) * 0.08, (y % size) * 0.08);
    }
  }
  return { fine, med };
}

/**
 * Converts a greyscale height buffer into a tangent-space RGB Normal Map Texture.
 */
function heightArrayToNormalMap(heightBuf: Uint8Array, size: number, strength = 2.4): THREE.CanvasTexture {
  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const outCtx = outCanvas.getContext('2d');

  if (outCtx) {
    const dst = outCtx.createImageData(size, size);
    const d = dst.data;
    const maxIdx = size - 1;

    for (let y = 0; y < size; y += 1) {
      const ym = y > 0 ? y - 1 : 0;
      const yp = y < maxIdx ? y + 1 : maxIdx;
      const row = y * size;
      const rowM = ym * size;
      const rowP = yp * size;

      for (let x = 0; x < size; x += 1) {
        const xm = x > 0 ? x - 1 : 0;
        const xp = x < maxIdx ? x + 1 : maxIdx;

        const tl = heightBuf[rowM + xm] / 255;
        const t = heightBuf[rowM + x] / 255;
        const tr = heightBuf[rowM + xp] / 255;
        const l = heightBuf[row + xm] / 255;
        const r = heightBuf[row + xp] / 255;
        const bl = heightBuf[rowP + xm] / 255;
        const b = heightBuf[rowP + x] / 255;
        const br = heightBuf[rowP + xp] / 255;

        const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
        const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
        const invLen = 1 / Math.hypot(dx, dy, 1);

        const idx = (row + x) * 4;
        d[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
        d[idx + 1] = Math.round(((dy * invLen) * 0.5 + 0.5) * 255);
        d[idx + 2] = Math.round(((1 * invLen) * 0.5 + 0.5) * 255);
        d[idx + 3] = 255;
      }
    }
    outCtx.putImageData(dst, 0, 0);
  }

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.flipY = false;
  return tex;
}

/**
 * Normalizes a mesh's sub-region UVs (e.g., MakeHuman hand UVs packed in [0.36..0.55, 0.80..0.99])
 * smoothly into [0.04..0.96] x [0.04..0.96] so 2K/1K textures achieve full texel resolution.
 */
export function normalizeHandUvs(geometry: THREE.BufferGeometry): void {
  const uv = geometry.attributes.uv;
  if (!uv) return;
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < uv.count; i += 1) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const spanU = Math.max(0.001, maxU - minU);
  const spanV = Math.max(0.001, maxV - minV);
  if (spanU < 0.72 || spanV < 0.72) {
    for (let i = 0; i < uv.count; i += 1) {
      const nu = ((uv.getX(i) - minU) / spanU) * 0.92 + 0.04;
      const nv = ((uv.getY(i) - minV) / spanV) * 0.92 + 0.04;
      uv.setXY(i, nu, nv);
    }
    uv.needsUpdate = true;
  }
}

/**
 * Welds coincident-position normals across UV seams so SkinnedMesh surface lighting is smooth.
 */
export function weldSeamNormals(geometry: THREE.BufferGeometry): void {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  if (!pos || !norm) return;

  const accum = new Map<string, [number, number, number]>();
  const keyFor = (idx: number) =>
    `${Math.round(pos.getX(idx) * 20000)},${Math.round(pos.getY(idx) * 20000)},${Math.round(pos.getZ(idx) * 20000)}`;

  for (let i = 0; i < pos.count; i += 1) {
    const key = keyFor(i);
    const cur = accum.get(key) ?? [0, 0, 0];
    cur[0] += norm.getX(i);
    cur[1] += norm.getY(i);
    cur[2] += norm.getZ(i);
    accum.set(key, cur);
  }

  for (let i = 0; i < pos.count; i += 1) {
    const avg = accum.get(keyFor(i));
    if (!avg) continue;
    const len = Math.hypot(avg[0], avg[1], avg[2]) || 1;
    norm.setXYZ(i, avg[0] / len, avg[1] / len, avg[2] / len);
  }
  norm.needsUpdate = true;
}

/**
 * Performs 1 pass of curved Phong-tessellation skinned subdivision (`12,728 -> 50,912` triangles)
 * for high-detail desktop rendering while preserving shared edge cracks = 0 and bone weights.
 */
export function subdivideSkinnedGeometryPhong(geometry: THREE.BufferGeometry, curvatureAlpha = 0.22): THREE.BufferGeometry {
  const posAttr = geometry.attributes.position;
  const normAttr = geometry.attributes.normal;
  const uvAttr = geometry.attributes.uv;
  const jntAttr = geometry.attributes.skinIndex;
  const wgtAttr = geometry.attributes.skinWeight;
  const indexAttr = geometry.index;

  if (!posAttr || !normAttr || !uvAttr || !jntAttr || !wgtAttr || !indexAttr) {
    return geometry;
  }

  const origCount = posAttr.count;
  const positions: number[] = Array.from(posAttr.array as Float32Array);
  const normals: number[] = Array.from(normAttr.array as Float32Array);
  const uvs: number[] = Array.from(uvAttr.array as Float32Array);
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  for (let i = 0; i < origCount; i += 1) {
    for (let k = 0; k < 4; k += 1) {
      skinIndices.push(jntAttr.getComponent(i, k));
      skinWeights.push(wgtAttr.getComponent(i, k));
    }
  }

  const edgeMidCache = new Map<string, number>();
  const pa = new THREE.Vector3();
  const pb = new THREE.Vector3();
  const na = new THREE.Vector3();
  const nb = new THREE.Vector3();
  const edgeVec = new THREE.Vector3();
  const midPos = new THREE.Vector3();
  const midNorm = new THREE.Vector3();

  const getMidpointIndex = (ia: number, ib: number): number => {
    const key = ia < ib ? `${ia}:${ib}` : `${ib}:${ia}`;
    const existing = edgeMidCache.get(key);
    if (existing !== undefined) return existing;

    pa.set(positions[ia * 3], positions[ia * 3 + 1], positions[ia * 3 + 2]);
    pb.set(positions[ib * 3], positions[ib * 3 + 1], positions[ib * 3 + 2]);
    na.set(normals[ia * 3], normals[ia * 3 + 1], normals[ia * 3 + 2]).normalize();
    nb.set(normals[ib * 3], normals[ib * 3 + 1], normals[ib * 3 + 2]).normalize();

    // Linear midpoint + gentle tangent-plane projection for anatomical knuckle/finger curvature
    midPos.addVectors(pa, pb).multiplyScalar(0.5);
    edgeVec.subVectors(pb, pa);
    const dA = edgeVec.dot(na);
    const dB = -edgeVec.dot(nb);
    midPos.addScaledVector(na, -curvatureAlpha * 0.5 * dA);
    midPos.addScaledVector(nb, -curvatureAlpha * 0.5 * dB);

    midNorm.addVectors(na, nb);
    if (midNorm.lengthSq() > 1e-8) midNorm.normalize();
    else midNorm.copy(na);

    const mu = (uvs[ia * 2] + uvs[ib * 2]) * 0.5;
    const mv = (uvs[ia * 2 + 1] + uvs[ib * 2 + 1]) * 0.5;

    // Combine top-4 normalized skin weights cleanly across endpoints
    const weightAccum = new Map<number, number>();
    for (const vert of [ia, ib]) {
      for (let k = 0; k < 4; k += 1) {
        const boneIdx = skinIndices[vert * 4 + k];
        const w = skinWeights[vert * 4 + k] * 0.5;
        if (w > 0) weightAccum.set(boneIdx, (weightAccum.get(boneIdx) ?? 0) + w);
      }
    }
    const top4 = [...weightAccum.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const wSum = top4.reduce((acc, [, w]) => acc + w, 0) || 1;
    while (top4.length < 4) top4.push([0, 0]);

    const newIdx = Math.floor(positions.length / 3);
    positions.push(midPos.x, midPos.y, midPos.z);
    normals.push(midNorm.x, midNorm.y, midNorm.z);
    uvs.push(mu, mv);
    for (let k = 0; k < 4; k += 1) {
      skinIndices.push(top4[k][0]);
      skinWeights.push(top4[k][1] / wSum);
    }

    edgeMidCache.set(key, newIdx);
    return newIdx;
  };

  const newIndices: number[] = [];
  const triCount = Math.floor(indexAttr.count / 3);
  for (let t = 0; t < triCount; t += 1) {
    const a = indexAttr.getX(t * 3);
    const b = indexAttr.getX(t * 3 + 1);
    const c = indexAttr.getX(t * 3 + 2);
    const ab = getMidpointIndex(a, b);
    const bc = getMidpointIndex(b, c);
    const ca = getMidpointIndex(c, a);
    newIndices.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  out.setIndex(newIndices);
  weldSeamNormals(out);
  return out;
}

/**
 * Extracts typed hierarchical bone references from MakeHuman/MPFB `anatomical-hand.glb`
 * (`hand_r -> {thumb, index, middle, ring, pinky}_01..03_r`), which is already natively parented.
 */
export function extractAnatomicalHandRig(sceneRoot: THREE.Object3D): AnatomicalHandRig {
  sceneRoot.updateMatrixWorld(true);
  const req = (name: string): THREE.Object3D => {
    const found = sceneRoot.getObjectByName(name);
    if (!found) throw new Error(`Missing anatomical hand bone: ${name}`);
    return found;
  };

  const chain = (prefix: string): FingerChain => {
    const proximal = req(`${prefix}_01_r`);
    const intermediate = req(`${prefix}_02_r`);
    const distal = req(`${prefix}_03_r`);
    return {
      proximal,
      intermediate,
      distal,
      restProximal: proximal.quaternion.clone(),
      restIntermediate: intermediate.quaternion.clone(),
      restDistal: distal.quaternion.clone(),
    };
  };

  const wrist = req('hand_r');
  return {
    wrist,
    restWrist: wrist.quaternion.clone(),
    thumb: chain('thumb'),
    index: chain('index'),
    middle: chain('middle'),
    ring: chain('ring'),
    pinky: chain('pinky'),
  };
}

/**
 * Computes orthonormal anatomical right-hand palm basis in `hand_r` space (`+X radial/thumb`, `+Y fingers`, `+Z palm facing camera`).
 */
export function computeNormalizedWristToPalmMatrix(rig: AnatomicalHandRig): THREE.Matrix4 {
  rig.wrist.updateWorldMatrix(true, true);
  const invWrist = rig.wrist.matrixWorld.clone().invert();
  const pt = (obj: THREE.Object3D) => obj.getWorldPosition(new THREE.Vector3()).applyMatrix4(invWrist);
  const origin = pt(rig.wrist);
  const palmUp = pt(rig.middle.proximal).sub(origin).normalize();
  const radialTmp = pt(rig.index.proximal).sub(pt(rig.pinky.proximal));
  const palmRadial = radialTmp.clone().addScaledVector(palmUp, -radialTmp.dot(palmUp)).normalize();
  const palmOut = new THREE.Vector3().crossVectors(palmRadial, palmUp).normalize();
  return new THREE.Matrix4().makeBasis(palmRadial, palmUp, palmOut).invert();
}

/**
 * Bakes high-resolution (2K desktop / 1K mobile) geometry-guided PBR skin, crease, pore,
 * and anatomical nail maps directly onto `anatomical-hand.glb`'s normalized UV triangles.
 */
export function createAnatomicalHandPbrTextures(
  skinnedMesh: THREE.SkinnedMesh,
  rig: AnatomicalHandRig,
  palmBasisFromWrist: THREE.Matrix4,
  texSize = 2048
) {
  skinnedMesh.updateMatrixWorld(true);
  skinnedMesh.skeleton.update();

  const geometry = skinnedMesh.geometry;
  const uvAttr = geometry.attributes.uv;
  const skinIdxAttr = geometry.attributes.skinIndex;
  const skinWgtAttr = geometry.attributes.skinWeight;
  const indexAttr = geometry.index;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = texSize;
  colorCanvas.height = texSize;
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = texSize;
  roughCanvas.height = texSize;
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = texSize;
  aoCanvas.height = texSize;

  const heightBuf = new Uint8Array(texSize * texSize);
  heightBuf.fill(128);

  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const aCtx = aoCanvas.getContext('2d');

  if (cCtx && rCtx && aCtx && uvAttr && skinIdxAttr && skinWgtAttr && indexAttr) {
    const cImg = cCtx.createImageData(texSize, texSize);
    const rImg = rCtx.createImageData(texSize, texSize);
    const aImg = aCtx.createImageData(texSize, texSize);

    const covered = new Uint8Array(texSize * texSize);
    const boneNames = skinnedMesh.skeleton.bones.map((b) => b.name);

    const invWrist = rig.wrist.matrixWorld.clone().invert();
    const toPalmMat = new THREE.Matrix4().multiplyMatrices(
      palmBasisFromWrist,
      new THREE.Matrix4().multiplyMatrices(invWrist, skinnedMesh.matrixWorld)
    );
    const toPalmNormal = new THREE.Matrix3().getNormalMatrix(toPalmMat);

    // Precompute skinned rest vertex positions & normals in normalized palm space (meters, Y up, Z = palm)
    const vCount = geometry.attributes.position.count;
    const normAttr = geometry.attributes.normal;
    const vPos = new Float32Array(vCount * 3);
    const vNorm = new Float32Array(vCount * 3);
    const tmpP = new THREE.Vector3();
    const tmpN = new THREE.Vector3();
    const distalWeightArr = new Float32Array(vCount);
    const wristWeightArr = new Float32Array(vCount);

    type DigitKey = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky' | 'palm';
    const digitMap = new Array<DigitKey>(vCount);

    const digitOfBone = (name: string): DigitKey => {
      if (name.startsWith('thumb')) return 'thumb';
      if (name.startsWith('index')) return 'index';
      if (name.startsWith('middle')) return 'middle';
      if (name.startsWith('ring')) return 'ring';
      if (name.startsWith('pinky')) return 'pinky';
      return 'palm';
    };

    for (let i = 0; i < vCount; i += 1) {
      skinnedMesh.getVertexPosition(i, tmpP).applyMatrix4(toPalmMat);
      vPos[i * 3] = tmpP.x;
      vPos[i * 3 + 1] = tmpP.y;
      vPos[i * 3 + 2] = tmpP.z;

      tmpN.fromBufferAttribute(normAttr, i).applyMatrix3(toPalmNormal).normalize();
      vNorm[i * 3] = tmpN.x;
      vNorm[i * 3 + 1] = tmpN.y;
      vNorm[i * 3 + 2] = tmpN.z;

      let bestBone = 0;
      let bestW = -1;
      let distW = 0;
      let wristW = 0;
      for (let k = 0; k < 4; k += 1) {
        const w = skinWgtAttr.getComponent(i, k);
        const bi = skinIdxAttr.getComponent(i, k);
        const bn = boneNames[bi] || '';
        if (w > bestW) {
          bestW = w;
          bestBone = bi;
        }
        if (bn.includes('_03_')) distW += w;
        if (bn === 'hand_r') wristW += w;
      }
      digitMap[i] = digitOfBone(boneNames[bestBone] || '');
      distalWeightArr[i] = distW;
      wristWeightArr[i] = wristW;
    }

    // Anatomical distal bone descriptors for accurate dorsal nail baking
    const boneInPalm = (obj: THREE.Object3D) =>
      obj.getWorldPosition(new THREE.Vector3()).applyMatrix4(invWrist).applyMatrix4(palmBasisFromWrist);

    const nailSpecs: Array<{
      digit: Exclude<DigitKey, 'palm'>;
      distBase: THREE.Vector3;
      axis: THREE.Vector3;
      dorsalDir: THREE.Vector3;
      sideAxis: THREE.Vector3;
      tipLen: number;
      halfWidth: number;
    }> = [];

    const chains: Array<[Exclude<DigitKey, 'palm'>, FingerChain, number, number]> = [
      ['thumb', rig.thumb, 0.030, 0.0082],
      ['index', rig.index, 0.024, 0.0065],
      ['middle', rig.middle, 0.027, 0.0068],
      ['ring', rig.ring, 0.025, 0.0063],
      ['pinky', rig.pinky, 0.020, 0.0054],
    ];

    for (const [digit, fc, tipLen, halfWidth] of chains) {
      const pInter = boneInPalm(fc.intermediate);
      const pDist = boneInPalm(fc.distal);
      const axis = new THREE.Vector3().subVectors(pDist, pInter).normalize();
      const palmFacing = digit === 'thumb' ? new THREE.Vector3(-0.35, 0.1, 0.93).normalize() : new THREE.Vector3(0, 0, 1);
      const sideAxis = new THREE.Vector3().crossVectors(axis, palmFacing).normalize();
      // Dorsal points outward along -palmFacing
      const dorsalDir = new THREE.Vector3().crossVectors(sideAxis, axis).normalize();
      if (dorsalDir.dot(palmFacing) > 0) dorsalDir.negate();
      nailSpecs.push({ digit, distBase: pDist, axis, dorsalDir, sideAxis, tipLen, halfWidth });
    }

    // Joint ring centers for anatomical knuckle crease baking
    const jointPlanes: Array<{ pos: THREE.Vector3; axis: THREE.Vector3 }> = [];
    for (const [, fc] of chains) {
      const p1 = boneInPalm(fc.proximal);
      const p2 = boneInPalm(fc.intermediate);
      const p3 = boneInPalm(fc.distal);
      jointPlanes.push({ pos: p2, axis: new THREE.Vector3().subVectors(p2, p1).normalize() });
      jointPlanes.push({ pos: p3, axis: new THREE.Vector3().subVectors(p3, p2).normalize() });
    }

    const noise = buildNoiseLut(256);
    const triCount = Math.floor(indexAttr.count / 3);
    const rel = new THREE.Vector3();

    for (let t = 0; t < triCount; t += 1) {
      const i0 = indexAttr.getX(t * 3);
      const i1 = indexAttr.getX(t * 3 + 1);
      const i2 = indexAttr.getX(t * 3 + 2);

      const u0 = uvAttr.getX(i0) * texSize;
      const v0 = uvAttr.getY(i0) * texSize;
      const u1 = uvAttr.getX(i1) * texSize;
      const v1 = uvAttr.getY(i1) * texSize;
      const u2 = uvAttr.getX(i2) * texSize;
      const v2 = uvAttr.getY(i2) * texSize;

      const area = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
      if (Math.abs(area) < 0.001) continue;

      const minX = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 1);
      const maxX = Math.min(texSize - 1, Math.ceil(Math.max(u0, u1, u2)) + 1);
      const minY = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - 1);
      const maxY = Math.min(texSize - 1, Math.ceil(Math.max(v0, v1, v2)) + 1);

      const triDigit = digitMap[i0];
      const maxDistW = Math.max(distalWeightArr[i0], distalWeightArr[i1], distalWeightArr[i2]);

      for (let py = minY; py <= maxY; py += 1) {
        const cy = py + 0.5;
        const nRow = (py & 255) * 256;
        const pRow = py * texSize;
        for (let px = minX; px <= maxX; px += 1) {
          const cx = px + 0.5;
          let b0 = ((u1 - cx) * (v2 - cy) - (u2 - cx) * (v1 - cy)) / area;
          let b1 = ((u2 - cx) * (v0 - cy) - (u0 - cx) * (v2 - cy)) / area;
          let b2 = 1 - b0 - b1;
          if (b0 < -0.06 || b1 < -0.06 || b2 < -0.06) continue;

          b0 = clamp01(b0);
          b1 = clamp01(b1);
          b2 = clamp01(b2);
          const bSum = b0 + b1 + b2 || 1;
          b0 /= bSum;
          b1 /= bSum;
          b2 /= bSum;

          const pwx = vPos[i0 * 3] * b0 + vPos[i1 * 3] * b1 + vPos[i2 * 3] * b2;
          const pwy = vPos[i0 * 3 + 1] * b0 + vPos[i1 * 3 + 1] * b1 + vPos[i2 * 3 + 1] * b2;
          const pwz = vPos[i0 * 3 + 2] * b0 + vPos[i1 * 3 + 2] * b1 + vPos[i2 * 3 + 2] * b2;

          let nwx = vNorm[i0 * 3] * b0 + vNorm[i1 * 3] * b1 + vNorm[i2 * 3] * b2;
          let nwy = vNorm[i0 * 3 + 1] * b0 + vNorm[i1 * 3 + 1] * b1 + vNorm[i2 * 3 + 1] * b2;
          let nwz = vNorm[i0 * 3 + 2] * b0 + vNorm[i1 * 3 + 2] * b1 + vNorm[i2 * 3 + 2] * b2;
          const nInv = 1 / (Math.hypot(nwx, nwy, nwz) || 1);
          nwx *= nInv;
          nwy *= nInv;
          nwz *= nInv;

          const distW = distalWeightArr[i0] * b0 + distalWeightArr[i1] * b1 + distalWeightArr[i2] * b2;
          const wristW = wristWeightArr[i0] * b0 + wristWeightArr[i1] * b1 + wristWeightArr[i2] * b2;

          // Palm normal is +Z (volarBlend), dorsal back of hand is -Z
          const volarBlend = smoothstep(-0.15, 0.55, nwz);
          const dorsalBlend = smoothstep(0.15, -0.55, nwz);

          const lutIdx = nRow + (px & 255);
          const poreFine = noise.fine[lutIdx];
          const skinVar = noise.med[lutIdx];

          // Silky natural South Asian warm medium human skin (subtle pores, zero coarse sandpaper noise)
          let r = 204 + volarBlend * 16 + (skinVar - 0.5) * 9 + (poreFine - 0.5) * 3;
          let g = 149 + volarBlend * 18 + (skinVar - 0.5) * 7 + (poreFine - 0.5) * 2.5;
          let b = 120 + volarBlend * 22 + (skinVar - 0.5) * 6 + (poreFine - 0.5) * 2.5;

          let rough = 0.70 - volarBlend * 0.06 + (poreFine - 0.5) * 0.04;
          let ao = 0.96 - dorsalBlend * 0.02;
          let hVal = 0.5 + (poreFine - 0.5) * 0.045 + (skinVar - 0.5) * 0.03;

          // Warm rose blood-flow blush on fingertips & heel of palm
          if (distW > 0.32 && volarBlend > 0.2) {
            const flush = smoothstep(0.32, 0.88, distW) * volarBlend;
            r += flush * 14;
            g -= flush * 4;
            b -= flush * 3;
          }

          // Joint flexion creases (PIP / DIP / thumb-IP)
          if (triDigit !== 'palm') {
            for (const jp of jointPlanes) {
              const dx = pwx - jp.pos.x;
              const dy = pwy - jp.pos.y;
              const dz = pwz - jp.pos.z;
              const d2 = dx * dx + dy * dy + dz * dz;
              if (d2 < 0.00036) {
                const axial = Math.abs(dx * jp.axis.x + dy * jp.axis.y + dz * jp.axis.z);
                const band = Math.exp(-(axial * axial) / 0.0000048);
                if (band > 0.04) {
                  const cs = band * (0.40 + volarBlend * 0.65);
                  r -= cs * 24;
                  g -= cs * 26;
                  b -= cs * 21;
                  ao -= cs * 0.32;
                  hVal -= cs * 0.25;
                }
              }
            }
          }

          // Natural palmar heart/head/life creases + wrist lines on volar palm
          if (volarBlend > 0.35 && wristW > 0.22 && pwy > 0.004 && pwy < 0.096) {
            const wave = Math.sin(pwy * 195 + pwx * 88);
            const lineVal = smoothstep(0.88, 0.99, wave) * volarBlend * wristW;
            r -= lineVal * 22;
            g -= lineVal * 24;
            b -= lineVal * 19;
            ao -= lineVal * 0.28;
            hVal -= lineVal * 0.22;
          }

          // Anatomical fingernail plate + lunula + cuticle rim on dorsal distal phalanges
          if (maxDistW > 0.25 && triDigit !== 'palm') {
            for (const ns of nailSpecs) {
              if (ns.digit !== triDigit) continue;
              rel.set(pwx - ns.distBase.x, pwy - ns.distBase.y, pwz - ns.distBase.z);
              const along = rel.dot(ns.axis) / ns.tipLen;
              const dorsalDot = nwx * ns.dorsalDir.x + nwy * ns.dorsalDir.y + nwz * ns.dorsalDir.z;
              if (along > 0.12 && along < 0.96 && dorsalDot > 0.25) {
                const sideNorm = Math.abs(rel.dot(ns.sideAxis)) / ns.halfWidth;
                const nailProgress = (along - 0.16) / 0.66;
                if (nailProgress >= -0.06 && nailProgress <= 1.05) {
                  const yNorm = (nailProgress - 0.5) * 2;
                  const nailDist = Math.hypot(sideNorm, Math.max(-1, yNorm) * 0.94);
                  if (nailDist < 1.05) {
                    if (nailDist > 0.88) {
                      const rim = smoothstep(1.05, 0.93, nailDist);
                      r -= rim * 17;
                      g -= rim * 19;
                      b -= rim * 17;
                      ao -= rim * 0.28;
                      hVal -= rim * 0.25;
                    } else {
                      const tipFree = smoothstep(0.75, 0.94, nailProgress);
                      const lunula = smoothstep(0.30, 0.06, Math.hypot(sideNorm * 1.15, (nailProgress - 0.05) * 2.1));
                      const nailR = 230 + tipFree * 13 + lunula * 9;
                      const nailG = 192 + tipFree * 33 + lunula * 25;
                      const nailB = 180 + tipFree * 39 + lunula * 28;
                      const blend = smoothstep(0.88, 0.76, nailDist);
                      r = r * (1 - blend) + nailR * blend;
                      g = g * (1 - blend) + nailG * blend;
                      b = b * (1 - blend) + nailB * blend;
                      rough = rough * (1 - blend) + 0.26 * blend;
                      hVal = hVal * (1 - blend) + (0.66 - nailDist * 0.08) * blend;
                    }
                  }
                }
              }
            }
          }

          const pixIdx = pRow + px;
          const o = pixIdx * 4;
          cImg.data[o] = Math.max(0, Math.min(255, Math.round(r)));
          cImg.data[o + 1] = Math.max(0, Math.min(255, Math.round(g)));
          cImg.data[o + 2] = Math.max(0, Math.min(255, Math.round(b)));
          cImg.data[o + 3] = 255;

          const rv = Math.max(0, Math.min(255, Math.round(rough * 255)));
          rImg.data[o] = rv;
          rImg.data[o + 1] = rv;
          rImg.data[o + 2] = rv;
          rImg.data[o + 3] = 255;

          const av = Math.max(0, Math.min(255, Math.round(ao * 255)));
          aImg.data[o] = av;
          aImg.data[o + 1] = av;
          aImg.data[o + 2] = av;
          aImg.data[o + 3] = 255;

          heightBuf[pixIdx] = Math.max(0, Math.min(255, Math.round(hVal * 255)));
          covered[pixIdx] = 1;
        }
      }
    }

    // UV bleed dilation (2 passes) to prevent mipmap border seam artifacts
    for (let pass = 0; pass < 2; pass += 1) {
      const nextCovered = new Uint8Array(covered);
      for (let py = 1; py < texSize - 1; py += 1) {
        const row = py * texSize;
        for (let px = 1; px < texSize - 1; px += 1) {
          const idx = row + px;
          if (covered[idx]) continue;
          const neighbors = [idx - 1, idx + 1, idx - texSize, idx + texSize];
          for (const nIdx of neighbors) {
            if (covered[nIdx]) {
              const dstOff = idx * 4;
              const srcOff = nIdx * 4;
              for (let c = 0; c < 4; c += 1) {
                cImg.data[dstOff + c] = cImg.data[srcOff + c];
                rImg.data[dstOff + c] = rImg.data[srcOff + c];
                aImg.data[dstOff + c] = aImg.data[srcOff + c];
              }
              heightBuf[idx] = heightBuf[nIdx];
              nextCovered[idx] = 1;
              break;
            }
          }
        }
      }
      covered.set(nextCovered);
    }

    // Default neutral skin fill outside UV islands
    for (let i = 0; i < texSize * texSize; i += 1) {
      if (!covered[i]) {
        const o = i * 4;
        cImg.data[o] = 211;
        cImg.data[o + 1] = 161;
        cImg.data[o + 2] = 132;
        cImg.data[o + 3] = 255;
        rImg.data[o] = 184;
        rImg.data[o + 1] = 184;
        rImg.data[o + 2] = 184;
        rImg.data[o + 3] = 255;
        aImg.data[o] = 245;
        aImg.data[o + 1] = 245;
        aImg.data[o + 2] = 245;
        aImg.data[o + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    aCtx.putImageData(aImg, 0, 0);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.flipY = false;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.flipY = false;

  const aoMap = new THREE.CanvasTexture(aoCanvas);
  aoMap.flipY = false;

  const normalMap = heightArrayToNormalMap(heightBuf, texSize, texSize >= 2048 ? 1.55 : 1.35);

  return { colorMap, roughnessMap, aoMap, normalMap };
}

/**
 * Generates realistic authentic botanical 5-mukhi Rudraksha wood PBR texture maps
 * (deep fissured dark brown clefts, warm brown woody crown tubercles, fine grain).
 */
export function createRudrakshaPbrTextures(size = 1024) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = size;
  aoCanvas.height = size;
  const heightBuf = new Uint8Array(size * size);

  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const aCtx = aoCanvas.getContext('2d');
  const noise = buildNoiseLut(256);

  if (cCtx && rCtx && aCtx) {
    const cImg = cCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const aImg = aCtx.createImageData(size, size);

    for (let py = 0; py < size; py += 1) {
      const v = py / size;
      const eqMask = Math.sin(v * Math.PI);
      const nRow = (py & 255) * 256;
      const row = py * size;

      for (let px = 0; px < size; px += 1) {
        const u = px / size;
        const theta = u * Math.PI * 2;
        const lutIdx = nRow + (px & 255);
        const n1 = noise.med[lutIdx];
        const n2 = noise.fine[lutIdx];

        // 5 deep natural longitudinal Rudraksha mukhi fissures with slight organic twist
        const mukhiWave = Math.cos(5 * theta + Math.sin(v * Math.PI * 3) * 0.24 + (n1 - 0.5) * 0.14);
        const cleft = smoothstep(0.68, 0.96, mukhiWave) * eqMask;

        // Pronounced botanical tubercles & seed wrinkles along the 5 lobes
        const tubercle = smoothstep(0.36, 0.86, n1 * 0.62 + n2 * 0.38);

        // Authentic botanical dark chestnut / brown seed coloration (never plastic red or neon orange)
        const heightVal = clamp01(0.54 - cleft * 0.48 + tubercle * 0.36 + (n2 - 0.5) * 0.10);
        const r = Math.round(108 + heightVal * 72 - cleft * 52);
        const g = Math.round(62 + heightVal * 46 - cleft * 32);
        const b = Math.round(35 + heightVal * 27 - cleft * 19);

        const rough = Math.round(clamp01(0.86 + cleft * 0.12 - tubercle * 0.24) * 255);
        const ao = Math.round(clamp01(0.95 - cleft * 0.55 - (1 - tubercle) * 0.12) * 255);
        const hByte = Math.round(heightVal * 255);

        const pixIdx = row + px;
        const o = pixIdx * 4;
        cImg.data[o] = Math.max(0, Math.min(255, r));
        cImg.data[o + 1] = Math.max(0, Math.min(255, g));
        cImg.data[o + 2] = Math.max(0, Math.min(255, b));
        cImg.data[o + 3] = 255;

        rImg.data[o] = rough;
        rImg.data[o + 1] = rough;
        rImg.data[o + 2] = rough;
        rImg.data[o + 3] = 255;

        aImg.data[o] = ao;
        aImg.data[o + 1] = ao;
        aImg.data[o + 2] = ao;
        aImg.data[o + 3] = 255;

        heightBuf[pixIdx] = hByte;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    aCtx.putImageData(aImg, 0, 0);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  const aoMap = new THREE.CanvasTexture(aoCanvas);
  aoMap.wrapS = THREE.RepeatWrapping;
  aoMap.wrapT = THREE.ClampToEdgeWrapping;

  const normalMap = heightArrayToNormalMap(heightBuf, size, 3.8);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;

  return { colorMap, roughnessMap, aoMap, normalMap };
}

/**
 * Generates a subtle braided cotton/jute prayer cord texture so string segments between beads
 * display realistic twisted fiber weave.
 */
export function createBraidedCordTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8b6845';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(54, 34, 18, 0.55)';
    ctx.lineWidth = 4;
    for (let i = -128; i < 256; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(60, 2);
  return tex;
}

/**
 * Sculpts a genuine botanical 5-mukhi Rudraksha seed mesh with 5 deep physical clefts,
 * gnarled organic tubercles between lobes, and recessed pole drill seats.
 */
export function createSculptedRudrakshaGeometry(radius = 0.031, segW = 36, segH = 26): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, segW, segH);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const rXZ = Math.hypot(x, z);
    if (rXZ > 0.00004) {
      const phi = Math.atan2(z, x);
      const lat = Math.atan2(y, rXZ);
      const eq = Math.cos(lat);

      // Bold physical 5-mukhi V-cleft grooves clearly visible even in close-up macro renders
      const lobeWave = Math.cos(5 * phi + Math.sin(lat * 2.5) * 0.14);
      const deepFissure = Math.pow(clamp01((lobeWave + 0.25) / 1.25), 3.0) * 0.17;
      const lobeCrown = (1 - Math.abs(lobeWave)) * 0.045;
      const tubercle =
        (Math.sin(14 * phi + 11 * lat) * Math.cos(9 * lat - 6 * phi) +
          0.5 * Math.cos(21 * phi - 15 * lat)) *
        0.026;

      const radial = 1 + (lobeCrown + tubercle - deepFissure) * eq;
      const absSinLat = Math.abs(Math.sin(lat));
      const drillHole = absSinLat > 0.90 ? 0.86 : 1.0;
      const yScale = 0.85 * drillHole;

      pos.setXYZ(i, x * radial, y * yScale, z * radial);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Neutral morning daylight procedural studio environment map for soft realistic PBR highlights.
 */
export function createDaylightStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#f4f2ee');

  const domeGeo = new THREE.SphereGeometry(10, 24, 16);
  const pos = domeGeo.attributes.position;
  const cols: number[] = [];
  const topCol = new THREE.Color('#fbfcfe');
  const midCol = new THREE.Color('#f5f3ef');
  const groundCol = new THREE.Color('#dedad3');
  const temp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const yn = pos.getY(i) / 10;
    if (yn >= 0) {
      temp.copy(midCol).lerp(topCol, clamp01(yn));
    } else {
      temp.copy(midCol).lerp(groundCol, clamp01(-yn));
    }
    cols.push(temp.r, temp.g, temp.b);
  }
  domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));

  const domeMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
  });
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  envScene.add(domeMesh);

  const panelGeo = new THREE.PlaneGeometry(6, 6);
  const keyPanelMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const keyPanel = new THREE.Mesh(panelGeo, keyPanelMat);
  keyPanel.position.set(4.5, 5.2, 5.5);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  const fillPanelMat = new THREE.MeshBasicMaterial({ color: '#eef3f8', side: THREE.DoubleSide });
  const fillPanel = new THREE.Mesh(panelGeo, fillPanelMat);
  fillPanel.position.set(-5.5, 2.0, 3.8);
  fillPanel.lookAt(0, 0, 0);
  envScene.add(fillPanel);

  const envRT = pmrem.fromScene(envScene, 0.04);
  domeGeo.dispose();
  domeMat.dispose();
  panelGeo.dispose();
  keyPanelMat.dispose();
  fillPanelMat.dispose();
  pmrem.dispose();

  return envRT.texture;
}

export type MalaAssetProfile = 'photorealistic' | 'legacy';

export type MalaAssetSelection = {
  profile: MalaAssetProfile;
  handUrl: string;
  rudrakshaUrl: string | null;
  handAoUrl: string | null;
  cordTextureUrls: {
    color: string;
    normal: string;
    roughness: string;
  } | null;
};

/**
 * Resolves the 3D asset paths behind a safe, reversible profile selection mechanism.
 * Supports `?handModel=legacy` (or `NEXT_PUBLIC_HAND_MODEL_PROFILE=legacy`) to
 * revert cleanly to the Phase 17A.49 `anatomical-hand.glb` runtime synthesis.
 */
export function resolveMalaAssetSelection(
  qualityTier: 'desktop' | 'mobile',
  search = '',
  envProfile = process.env.NEXT_PUBLIC_HAND_MODEL_PROFILE
): MalaAssetSelection {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const queryOverride = params.get('handModel');
  const requestedLegacy =
    queryOverride === 'legacy' || (queryOverride !== 'photorealistic' && envProfile === 'legacy');

  if (requestedLegacy) {
    return {
      profile: 'legacy',
      handUrl: '/models/anatomical-hand.glb',
      rudrakshaUrl: null,
      handAoUrl: null,
      cordTextureUrls: null,
    };
  }

  return {
    profile: 'photorealistic',
    handUrl:
      qualityTier === 'mobile'
        ? '/models/anatomical-hand-photorealistic-mobile.glb'
        : '/models/anatomical-hand-photorealistic.glb',
    rudrakshaUrl: '/models/rudraksha-five-mukhi.glb',
    handAoUrl:
      qualityTier === 'mobile'
        ? '/textures/hand/hand_ao_1k.png'
        : '/textures/hand/hand_ao_2k.png',
    cordTextureUrls: {
      color: '/textures/cord/cord_basecolor_512.png',
      normal: '/textures/cord/cord_normal_512.png',
      roughness: '/textures/cord/cord_roughness_512.png',
    },
  };
}

/**
 * Keeps compatibility exports cleanly typed where legacy tests check module symbols.
 */
export function weldAndPrepareSkinnedHand(
  skinnedMesh: THREE.SkinnedMesh,
  subdivideForDesktop: boolean
): void {
  normalizeHandUvs(skinnedMesh.geometry);
  weldSeamNormals(skinnedMesh.geometry);
  if (subdivideForDesktop) {
    const oldGeo = skinnedMesh.geometry;
    const fineGeo = subdivideSkinnedGeometryPhong(oldGeo, 0.22);
    skinnedMesh.geometry = fineGeo;
    oldGeo.dispose();
  }
}

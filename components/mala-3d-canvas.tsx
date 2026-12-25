'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { computeMalaBeadLayout, TOTAL_MALA_BEADS } from '../lib/mala-display';

type Mala3dCanvasProps = {
  activeBeadIndex: number;
  tapSequence: number;
  onContextLostFallback: () => void;
};

/**
 * Clamp value cleanly into [0, 1].
 */
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Procedural organic dermal micro-texture with fine skin grain & natural tone variation.
 */
function createNaturalSkinMaps() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const cctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d');

  if (cctx) {
    const grad = cctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#dfb69b');
    grad.addColorStop(0.55, '#d6a98c');
    grad.addColorStop(1, '#ca9b7e');
    cctx.fillStyle = grad;
    cctx.fillRect(0, 0, 256, 256);

    // Delicate organic skin pores & warm-rose capillary undertones
    for (let i = 0; i < 950; i += 1) {
      const x = (i * 79 + ((i * 13) % 31)) % 256;
      const y = (i * 53 + ((i * 7) % 19)) % 256;
      cctx.fillStyle = i % 3 === 0 ? 'rgba(248, 224, 206, 0.09)' : 'rgba(146, 86, 62, 0.05)';
      cctx.fillRect(x, y, 2, 1);
    }

    // Subtle joint skin fold lines along horizontal knuckle bands
    const creaseBands = [0.34, 0.66];
    for (const band of creaseBands) {
      const cy = band * 256;
      for (let k = -1; k <= 1; k += 1) {
        cctx.strokeStyle = 'rgba(130, 74, 52, 0.14)';
        cctx.lineWidth = 1.2;
        cctx.beginPath();
        for (let x = 0; x <= 256; x += 16) {
          const yOff = cy + k * 4.5 + Math.sin((x / 256) * Math.PI * 2) * 1.4;
          if (x === 0) cctx.moveTo(x, yOff);
          else cctx.lineTo(x, yOff);
        }
        cctx.stroke();
      }
    }
  }

  if (bctx) {
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i += 1) {
      const x = (i * 67) % 256;
      const y = (i * 101) % 256;
      bctx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.20)' : 'rgba(65,65,65,0.20)';
      bctx.fillRect(x, y, 1.5, 1.5);
    }
    const creaseBands = [0.34, 0.66];
    for (const band of creaseBands) {
      const cy = band * 256;
      for (let k = -1; k <= 1; k += 1) {
        bctx.strokeStyle = 'rgba(42, 42, 42, 0.42)';
        bctx.lineWidth = 1.4;
        bctx.beginPath();
        for (let x = 0; x <= 256; x += 16) {
          const yOff = cy + k * 4.5 + Math.sin((x / 256) * Math.PI * 2) * 1.4;
          if (x === 0) bctx.moveTo(x, yOff);
          else bctx.lineTo(x, yOff);
        }
        bctx.stroke();
      }
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { colorMap, bumpMap };
}

/**
 * Procedural natural 5-mukhi Rudraksha wood & cleft texture (warm reddish-umber brown, not artificial black/gold).
 */
function createRudrakshaTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 192;
  colorCanvas.height = 192;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 192;
  bumpCanvas.height = 192;
  const bctx = bumpCanvas.getContext('2d');

  if (ctx && bctx) {
    ctx.fillStyle = '#8b4e2b';
    ctx.fillRect(0, 0, 192, 192);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, 192, 192);

    // Five natural longitudinal Rudraksha mukhi clefts + fine woody tubercles
    for (let m = 0; m < 5; m += 1) {
      const cx = ((m + 0.5) / 5) * 192;
      ctx.strokeStyle = 'rgba(42, 18, 8, 0.72)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      bctx.strokeStyle = 'rgba(18, 18, 18, 0.85)';
      bctx.lineWidth = 5.0;
      bctx.beginPath();
      for (let y = 0; y <= 192; y += 12) {
        const x = cx + Math.sin((y / 192) * Math.PI * 5 + m * 1.7) * 3.2;
        if (y === 0) {
          ctx.moveTo(x, y);
          bctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
          bctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      bctx.stroke();
    }

    // Natural organic wood ridges & pale highlight flecks between clefts
    for (let i = 0; i < 650; i += 1) {
      const px = (i * 47 + ((i * 11) % 23)) % 192;
      const py = (i * 83 + ((i * 17) % 29)) % 192;
      const isHighlight = i % 3 === 0;
      ctx.fillStyle = isHighlight ? 'rgba(196, 134, 86, 0.30)' : 'rgba(48, 22, 10, 0.28)';
      ctx.fillRect(px, py, isHighlight ? 2.5 : 2, isHighlight ? 2.5 : 3);
      bctx.fillStyle = isHighlight ? 'rgba(235, 235, 235, 0.40)' : 'rgba(38, 38, 38, 0.36)';
      bctx.fillRect(px, py, 2.2, 2.2);
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { colorMap, bumpMap };
}

/**
 * Create a sculpted 5-mukhi Rudraksha bead BufferGeometry with organic cleft ripples.
 */
function createRudrakshaBeadGeometry(radius = 0.066): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 22, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const rXZ = Math.hypot(x, z);
    if (rXZ > 0.0001) {
      const phi = Math.atan2(z, x);
      const lat = Math.atan2(y, rXZ); // -PI/2 .. PI/2
      const equatorMask = Math.cos(lat);
      // Five natural vertical lobes with slight organic irregularity
      const cleft = Math.cos(5 * phi) * 0.065 + Math.cos(10 * phi + y * 24) * 0.018;
      const radialMod = 1 + cleft * equatorMask;
      // Slightly oblate prayer bead profile + tiny cord dimple near poles
      const poleFlatten = 0.90 - 0.05 * (1 - equatorMask);
      pos.setXYZ(i, x * radialMod, y * poleFlatten, z * radialMod);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a continuous, anatomically sculpted seamless forearm -> wrist -> palm -> knuckle bridge geometry
 * with natural palmar hollow, thenar eminence pad, hypothenar pad, and soft vertex-color shading.
 */
function createSculptedPalmGeometry(): THREE.BufferGeometry {
  const stacks = 28;
  const slices = 36;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const baseTone = new THREE.Color('#ffffff');
  const palmBlush = new THREE.Color('#f0cfc2'); // subtle natural palmar/thenar tone
  const shadowCrease = new THREE.Color('#e3c8ba');

  for (let iy = 0; iy <= stacks; iy += 1) {
    const v = iy / stacks; // 0 = wrist/forearm base, 1 = MCP knuckle ridge
    const y = -1.08 + v * 1.62; // spans [-1.08 .. +0.54]

    // Smooth wrist-to-palm flare curve
    const wristToPalm = smoothstep(0.16, 0.56, v);
    const knuckleTaper = 1 - 0.16 * smoothstep(0.84, 1.0, v);
    const topCapClose = smoothstep(0.95, 1.0, v);

    // Cross-sectional half-width (x) and half-thickness (z)
    const widthProfile = (0.31 + 0.30 * wristToPalm) * knuckleTaper * (1 - 0.72 * topCapClose);
    const depthProfile = (0.24 + 0.03 * Math.sin(v * Math.PI)) * (1 - 0.45 * smoothstep(0.62, 1.0, v)) * (1 - 0.72 * topCapClose);

    // Natural center shift as forearm transitions into radial-ulnar palm
    const centerX = 0.24 * (1 - smoothstep(0.0, 0.48, v)) + 0.02 * Math.sin(v * Math.PI);
    const centerZ = -0.05 * (1 - smoothstep(0.0, 0.55, v));

    // Gentle arch along dorsal knuckle crest (index side radial -x higher than pinky side +x)
    const knuckleSlant = smoothstep(0.55, 1.0, v);

    for (let ix = 0; ix <= slices; ix += 1) {
      const u = ix / slices;
      const angle = u * Math.PI * 2;
      const cosA = Math.cos(angle); // -1 radial (thumb side), +1 ulnar (pinky side)
      const sinA = Math.sin(angle); // +1 palm/volar (+Z), -1 dorsal (-Z)

      // Trapezoidal dorsal flatness + slightly rounded sides
      const squircle = 1 / Math.pow(Math.pow(Math.abs(cosA), 2.4) + Math.pow(Math.abs(sinA), 2.4), 1 / 2.4);
      let x = centerX + cosA * squircle * widthProfile * 0.86;
      let z = centerZ + sinA * squircle * depthProfile * 0.86;

      // Sculpt anatomical right-hand landmarks on volar (+Z) side:
      const palmMask = wristToPalm * (1 - smoothstep(0.86, 1.0, v));
      const volarWeight = Math.max(0, sinA);

      // 1. Thenar eminence cushion at radial/thumb base (-x, +z, lower-mid palm)
      const thenarFactor =
        Math.exp(-Math.pow((cosA + 0.56) / 0.52, 2)) *
        Math.exp(-Math.pow((v - 0.46) / 0.22, 2)) *
        volarWeight;
      z += thenarFactor * 0.14;
      x -= thenarFactor * 0.06;

      // 2. Hypothenar cushion along outer ulnar edge (+x, +z)
      const hypothenarFactor =
        Math.exp(-Math.pow((cosA - 0.62) / 0.48, 2)) *
        Math.exp(-Math.pow((v - 0.52) / 0.26, 2)) *
        volarWeight;
      z += hypothenarFactor * 0.09;

      // 3. Natural hollow in middle of cupped palm
      const hollowFactor =
        Math.exp(-Math.pow(cosA / 0.48, 2)) *
        Math.exp(-Math.pow((v - 0.64) / 0.18, 2)) *
        volarWeight;
      z -= hollowFactor * 0.065;

      // 4. Dorsal gentle cupping curve (-z) & subtle wrist tendon narrowing
      const dorsalArch = Math.max(0, -sinA) * palmMask * (1 - cosA * cosA * 0.5);
      z -= dorsalArch * 0.035;

      // Gentle radial-ulnar tilt toward MCP knuckles (pinky side dips down naturally)
      const yFinal = y + (knuckleSlant * (-cosA * 0.085)) - (v === 1 ? 0.03 : 0);

      positions.push(x, yFinal, z);
      uvs.push(u * 2, v * 1.4);

      const c = baseTone.clone();
      if (volarWeight > 0.2) {
        c.lerp(palmBlush, 0.35 * volarWeight * palmMask);
      }
      if (hollowFactor > 0.25) {
        c.lerp(shadowCrease, 0.45 * hollowFactor);
      }
      colors.push(c.r, c.g, c.b);
    }
  }

  const rowLen = slices + 1;
  for (let iy = 0; iy < stacks; iy += 1) {
    for (let ix = 0; ix < slices; ix += 1) {
      const a = iy * rowLen + ix;
      const b = a + 1;
      const c = a + rowLen;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

type SkinnedFingerSpec = {
  totalLength: number;
  baseRadius: number;
  tipRadius: number;
  jointFractions: [number, number]; // PIP and DIP normalized positions along length
  nailLengthFraction?: number;
};

/**
 * Create a continuous, seamless skinned human finger (0..totalLength along +Y)
 * bound smoothly to 3 bones (`root -> mid -> tip`) plus an anatomically seated nail plate!
 */
function createSkinnedFinger(
  spec: SkinnedFingerSpec,
  skinMat: THREE.Material,
  nailMat: THREE.Material
) {
  const { totalLength, baseRadius, tipRadius, jointFractions, nailLengthFraction = 0.2 } = spec;
  const [j1, j2] = jointFractions;

  const stacks = 24;
  const slices = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  const neutralCol = new THREE.Color('#ffffff');
  const tipBlushCol = new THREE.Color('#eec6b6');
  const creaseCol = new THREE.Color('#e2c0af');

  for (let iy = 0; iy <= stacks; iy += 1) {
    const v = iy / stacks; // 0 = knuckle base, 1 = fingertip dome
    const y = v * totalLength;

    // Taper from base knuckle down to fingertip, smoothly doming at end
    const domeCap = v > 0.92 ? Math.cos(((v - 0.92) / 0.08) * (Math.PI * 0.48)) : 1;
    let r = (baseRadius + (tipRadius - baseRadius) * smoothstep(0.05, 0.92, v)) * domeCap;

    // Subtle organic joint fullness around MCP base and PIP/DIP knuckles + palmar finger pads
    const pipBump = Math.exp(-Math.pow((v - j1) / 0.065, 2));
    const dipBump = Math.exp(-Math.pow((v - j2) / 0.06, 2));
    r *= 1 + pipBump * 0.065 + dipBump * 0.05;

    // Smooth bone weights across 3 phalanges
    const w0 = 1 - smoothstep(j1 - 0.08, j1 + 0.08, v);
    const w2 = smoothstep(j2 - 0.08, j2 + 0.08, v);
    const w1 = Math.max(0, 1 - w0 - w2);
    const wSum = w0 + w1 + w2 || 1;

    for (let ix = 0; ix <= slices; ix += 1) {
      const u = ix / slices;
      const angle = u * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle); // +1 volar pad, -1 dorsal nail side

      // Slightly wider laterally than dorso-ventrally + flat dorsal nail bed near tip
      let rx = cosA * r * 1.02;
      let rz = sinA * r * 0.90;
      if (sinA > 0) {
        // Gentle fleshy phalanx pad swell between joints
        const padSwell =
          Math.exp(-Math.pow((v - j1 * 0.5) / 0.16, 2)) * 0.09 +
          Math.exp(-Math.pow((v - (j1 + j2) * 0.5) / 0.13, 2)) * 0.08 +
          Math.exp(-Math.pow((v - (j2 + 0.95) * 0.5) / 0.11, 2)) * 0.10;
        rz += sinA * r * padSwell;
      } else if (v > 1 - nailLengthFraction * 1.15) {
        // Slight dorsal flattening for natural nail bed
        rz *= 0.84;
      }
      rx += 0;

      positions.push(rx, y, rz);
      uvs.push(u, v * 1.2);

      const c = neutralCol.clone();
      const tipWeight = smoothstep(0.75, 1.0, v);
      if (tipWeight > 0) c.lerp(tipBlushCol, tipWeight * 0.35);
      if ((pipBump > 0.5 || dipBump > 0.5) && sinA > 0.25) {
        c.lerp(creaseCol, 0.25);
      }
      colors.push(c.r, c.g, c.b);

      skinIndices.push(0, 1, 2, 0);
      skinWeights.push(w0 / wSum, w1 / wSum, w2 / wSum, 0);
    }
  }

  const rowLen = slices + 1;
  for (let iy = 0; iy < stacks; iy += 1) {
    for (let ix = 0; ix < slices; ix += 1) {
      const a = iy * rowLen + ix;
      const b = a + 1;
      const c = a + rowLen;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const bone0 = new THREE.Bone();
  bone0.position.set(0, 0, 0);

  const bone1 = new THREE.Bone();
  bone1.position.set(0, totalLength * j1, 0);
  bone0.add(bone1);

  const bone2 = new THREE.Bone();
  bone2.position.set(0, totalLength * (j2 - j1), 0);
  bone1.add(bone2);

  const mesh = new THREE.SkinnedMesh(geo, skinMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.add(bone0);
  const skeleton = new THREE.Skeleton([bone0, bone1, bone2]);
  mesh.bind(skeleton);

  // Anatomically seated convex fingernail attached smoothly on dorsal (-Z) distal bone
  const nailLen = totalLength * nailLengthFraction * 0.78;
  const nailWidth = tipRadius * 0.82;
  const nailGeo = new THREE.SphereGeometry(nailWidth, 12, 10, 0, Math.PI, 0, Math.PI);
  nailGeo.scale(0.86, nailLen / nailWidth, 0.24);
  const nailMesh = new THREE.Mesh(nailGeo, nailMat);
  nailMesh.position.set(0, totalLength * (1 - j2) - nailLen * 0.72, -tipRadius * 0.74);
  nailMesh.rotation.y = Math.PI; // convex surface faces dorsal (-Z)
  bone2.add(nailMesh);

  return { mesh, geo, nailGeo, skeleton, bone0, bone1, bone2 };
}

export default function Mala3dCanvas({
  activeBeadIndex,
  tapSequence,
  onContextLostFallback,
}: Mala3dCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const targetOffsetRef = useRef<number>(activeBeadIndex);
  const visualOffsetRef = useRef<number>(activeBeadIndex);
  const tapAnimProgressRef = useRef<number>(1);
  const pointerTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const wakeRenderRef = useRef<(() => void) | null>(null);
  const onFallbackRef = useRef(onContextLostFallback);

  useEffect(() => {
    onFallbackRef.current = onContextLostFallback;
  }, [onContextLostFallback]);

  useEffect(() => {
    const current = visualOffsetRef.current;
    const prevMod = ((current % TOTAL_MALA_BEADS) + TOTAL_MALA_BEADS) % TOTAL_MALA_BEADS;
    let delta = activeBeadIndex - prevMod;
    if (delta < -TOTAL_MALA_BEADS / 2) {
      delta += TOTAL_MALA_BEADS;
    } else if (delta > TOTAL_MALA_BEADS / 2) {
      delta -= TOTAL_MALA_BEADS;
    }
    targetOffsetRef.current = current + delta;
    wakeRenderRef.current?.();
  }, [activeBeadIndex]);

  useEffect(() => {
    if (tapSequence > 0) {
      tapAnimProgressRef.current = 0;
      wakeRenderRef.current?.();
    }
  }, [tapSequence]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      onFallbackRef.current();
      return undefined;
    }

    const canvas = renderer.domElement;
    canvas.className = 'mala-3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(canvas);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const scene = new THREE.Scene();
    // Calmer, natural 3/4 prayer posture framing without distortion
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camera.position.set(-0.18, 0.12, 6.25);
    camera.lookAt(0.02, -0.26, 0);

    // Balanced morning daylight lighting (avoids yellow/golden cast)
    const hemi = new THREE.HemisphereLight('#fcfbfa', '#dcd8d2', 1.18);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffdf8', 1.38);
    keyLight.position.set(2.4, 3.6, 4.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.bias = -0.001;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 12;
    scene.add(keyLight);

    const skyFill = new THREE.DirectionalLight('#eef4f7', 0.85);
    skyFill.position.set(-3.4, 1.1, 3.0);
    scene.add(skyFill);

    const rimLight = new THREE.DirectionalLight('#faf6f0', 0.52);
    rimLight.position.set(-1.6, 2.2, -3.2);
    scene.add(rimLight);

    // Soft cast shadow plane behind hand & beads
    const backdropGeo = track(new THREE.PlaneGeometry(6.5, 6.5));
    const backdropMat = track(
      new THREE.ShadowMaterial({
        opacity: 0.10,
      })
    );
    const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
    backdrop.position.set(0, -0.2, -1.25);
    backdrop.receiveShadow = true;
    scene.add(backdrop);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Natural skin material with velvety scattering sheen (`MeshPhysicalMaterial`)
    const skinMaps = createNaturalSkinMaps();
    track(skinMaps.colorMap);
    track(skinMaps.bumpMap);

    const skinMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#dfbaa1',
        map: skinMaps.colorMap,
        bumpMap: skinMaps.bumpMap,
        bumpScale: 0.006,
        vertexColors: true,
        roughness: 0.66,
        metalness: 0.0,
        sheen: 0.52,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color('#f7ded0'),
      })
    );

    const nailMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#e5c1ad',
        roughness: 0.46,
        metalness: 0.0,
        clearcoat: 0.12,
        clearcoatRoughness: 0.55,
      })
    );

    const sleeveMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f2efe9',
        roughness: 0.92,
        metalness: 0.0,
      })
    );

    // Right human hand posed calmly in natural 3/4 traditional Japa mudra
    const handGroup = new THREE.Group();
    handGroup.position.set(0.24, 0.40, -0.06);
    handGroup.rotation.set(0.16, -0.32, 0.08);
    handGroup.scale.setScalar(0.90);
    stageGroup.add(handGroup);

    const palmGeo = track(createSculptedPalmGeometry());
    const palmMesh = new THREE.Mesh(palmGeo, skinMat);
    palmMesh.castShadow = true;
    palmMesh.receiveShadow = true;
    handGroup.add(palmMesh);

    // Soft natural cream khadi sleeve drape cleanly framing forearm exit
    const sleeveGeo = track(new THREE.CylinderGeometry(0.33, 0.39, 0.42, 24, 1, false));
    const sleeveMesh = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeveMesh.position.set(0.24, -1.06, -0.05);
    sleeveMesh.rotation.z = 0.04;
    sleeveMesh.castShadow = true;
    sleeveMesh.receiveShadow = true;
    handGroup.add(sleeveMesh);

    // Five seamless skinned human fingers (anatomical relative lengths & curves)
    const indexFinger = createSkinnedFinger(
      { totalLength: 0.88, baseRadius: 0.095, tipRadius: 0.068, jointFractions: [0.46, 0.74] },
      skinMat,
      nailMat
    );
    track(indexFinger.geo);
    track(indexFinger.nailGeo);
    track(indexFinger.skeleton);
    indexFinger.mesh.position.set(-0.26, 0.46, 0.02);
    indexFinger.mesh.rotation.set(0, 0, 0.11);
    // Traditional Tarjani mudra: index finger relaxed & gently poised clear above the mala
    indexFinger.bone0.rotation.set(-0.18, 0, 0.04);
    indexFinger.bone1.rotation.set(-0.24, 0, 0);
    indexFinger.bone2.rotation.set(-0.16, 0, 0);
    handGroup.add(indexFinger.mesh);

    const middleFinger = createSkinnedFinger(
      { totalLength: 0.96, baseRadius: 0.10, tipRadius: 0.072, jointFractions: [0.46, 0.74] },
      skinMat,
      nailMat
    );
    track(middleFinger.geo);
    track(middleFinger.nailGeo);
    track(middleFinger.skeleton);
    middleFinger.mesh.position.set(-0.04, 0.50, 0.01);
    middleFinger.mesh.rotation.set(0, 0, 0.02);
    // Madhyama: softly arched forward supporting top apex of Japa Mala
    const middleBaseRot = { b0: -0.68, b1: -0.52, b2: -0.28 };
    middleFinger.bone0.rotation.set(middleBaseRot.b0, 0, 0);
    middleFinger.bone1.rotation.set(middleBaseRot.b1, 0, 0);
    middleFinger.bone2.rotation.set(middleBaseRot.b2, 0, 0);
    handGroup.add(middleFinger.mesh);

    const ringFinger = createSkinnedFinger(
      { totalLength: 0.87, baseRadius: 0.094, tipRadius: 0.068, jointFractions: [0.46, 0.74] },
      skinMat,
      nailMat
    );
    track(ringFinger.geo);
    track(ringFinger.nailGeo);
    track(ringFinger.skeleton);
    ringFinger.mesh.position.set(0.18, 0.45, -0.02);
    ringFinger.mesh.rotation.set(0, 0, -0.08);
    ringFinger.bone0.rotation.set(-0.88, 0, 0);
    ringFinger.bone1.rotation.set(-0.68, 0, 0);
    ringFinger.bone2.rotation.set(-0.38, 0, 0);
    handGroup.add(ringFinger.mesh);

    const pinkyFinger = createSkinnedFinger(
      { totalLength: 0.69, baseRadius: 0.082, tipRadius: 0.06, jointFractions: [0.46, 0.74] },
      skinMat,
      nailMat
    );
    track(pinkyFinger.geo);
    track(pinkyFinger.nailGeo);
    track(pinkyFinger.skeleton);
    pinkyFinger.mesh.position.set(0.36, 0.35, -0.06);
    pinkyFinger.mesh.rotation.set(0, 0, -0.20);
    pinkyFinger.bone0.rotation.set(-1.02, 0, 0);
    pinkyFinger.bone1.rotation.set(-0.76, 0, 0);
    pinkyFinger.bone2.rotation.set(-0.42, 0, 0);
    handGroup.add(pinkyFinger.mesh);

    // Sculpted seamless Thumb (Angushtha) reaching smoothly inward to meet active bead apex
    const thumbFinger = createSkinnedFinger(
      { totalLength: 0.82, baseRadius: 0.114, tipRadius: 0.080, jointFractions: [0.48, 0.76], nailLengthFraction: 0.21 },
      skinMat,
      nailMat
    );
    track(thumbFinger.geo);
    track(thumbFinger.nailGeo);
    track(thumbFinger.skeleton);
    thumbFinger.mesh.position.set(-0.32, -0.04, 0.17);
    // Natural anatomical opposition pointing inward (+X) and forward (+Z) right to bead apex
    const thumbRest = {
      b0X: 0.46, b0Y: 0.18, b0Z: -0.16,
      b1X: 0.14, b1Z: -0.14,
      b2X: 0.12,
    };
    thumbFinger.bone0.rotation.set(thumbRest.b0X, thumbRest.b0Y, thumbRest.b0Z);
    thumbFinger.bone1.rotation.set(thumbRest.b1X, 0, thumbRest.b1Z);
    thumbFinger.bone2.rotation.set(thumbRest.b2X, 0, 0);
    handGroup.add(thumbFinger.mesh);

    // Traditional 108-bead 5-mukhi Rudraksha Mala draped over the middle finger
    const layout = computeMalaBeadLayout(TOTAL_MALA_BEADS);
    const curvePoints = layout.beads.map((b) => new THREE.Vector3(b.x, b.y, b.z));
    const malaCurve = new THREE.CatmullRomCurve3(curvePoints, true, 'centripetal', 0.45);

    const malaGroup = new THREE.Group();
    malaGroup.position.set(-0.04, 0.14, 0.08);
    malaGroup.scale.setScalar(0.82);
    stageGroup.add(malaGroup);

    const cordGeo = track(new THREE.TubeGeometry(malaCurve, 168, 0.014, 8, true));
    const cordMat = track(
      new THREE.MeshStandardMaterial({
        color: '#8f6942',
        roughness: 0.85,
        metalness: 0.04,
      })
    );
    const cordMesh = new THREE.Mesh(cordGeo, cordMat);
    cordMesh.castShadow = true;
    malaGroup.add(cordMesh);

    const rudrakshaMaps = createRudrakshaTextures();
    track(rudrakshaMaps.colorMap);
    track(rudrakshaMaps.bumpMap);

    const beadGeo = track(createRudrakshaBeadGeometry(0.066));
    const beadMat = track(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: rudrakshaMaps.colorMap,
        bumpMap: rudrakshaMaps.bumpMap,
        bumpScale: 0.024,
        roughness: 0.62,
        metalness: 0.02,
      })
    );

    const beadInstances = new THREE.InstancedMesh(beadGeo, beadMat, TOTAL_MALA_BEADS);
    beadInstances.castShadow = true;
    beadInstances.receiveShadow = true;
    malaGroup.add(beadInstances);

    const beadShades = Array.from({ length: TOTAL_MALA_BEADS }, (_, idx) => {
      if (idx % 27 === 0) return new THREE.Color('#c28a58'); // natural lighter sandalwood marker bead
      if (idx % 3 === 0) return new THREE.Color('#8c4f2b');
      if (idx % 3 === 1) return new THREE.Color('#9c5a33');
      return new THREE.Color('#7a4122');
    });
    const activeBeadColor = new THREE.Color('#d29a5d');

    // Subtle delicate warm-ivory halo highlighting the bead at the thumb apex (minimal, never garish gold)
    const haloGeo = track(new THREE.TorusGeometry(0.092, 0.0085, 10, 28));
    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: '#e6d3ad',
        transparent: true,
        opacity: 0.72,
      })
    );
    const activeHalo = new THREE.Mesh(haloGeo, haloMat);
    malaGroup.add(activeHalo);

    // Carved Sumēru (Guru) Rudraksha bead + crimson-maroon cotton tassel
    const sumeruGroup = new THREE.Group();
    const sumeruGeo = track(createRudrakshaBeadGeometry(0.098));
    sumeruGeo.scale(1, 1.22, 1);
    const sumeruMat = track(
      new THREE.MeshStandardMaterial({
        color: '#b87e4d',
        map: rudrakshaMaps.colorMap,
        bumpMap: rudrakshaMaps.bumpMap,
        bumpScale: 0.026,
        roughness: 0.52,
        metalness: 0.06,
      })
    );
    const sumeruMesh = new THREE.Mesh(sumeruGeo, sumeruMat);
    sumeruMesh.castShadow = true;
    sumeruGroup.add(sumeruMesh);

    const collarGeo = track(new THREE.CylinderGeometry(0.032, 0.044, 0.052, 14));
    const collarMat = track(
      new THREE.MeshStandardMaterial({
        color: '#b89658',
        roughness: 0.42,
        metalness: 0.35,
      })
    );
    const collarMesh = new THREE.Mesh(collarGeo, collarMat);
    collarMesh.position.y = -0.135;
    sumeruGroup.add(collarMesh);

    const tasselGeo = track(new THREE.ConeGeometry(0.068, 0.32, 18, 1, false));
    const tasselMat = track(
      new THREE.MeshStandardMaterial({
        color: '#913026',
        roughness: 0.88,
      })
    );
    const tasselMesh = new THREE.Mesh(tasselGeo, tasselMat);
    tasselMesh.position.y = -0.305;
    sumeruGroup.add(tasselMesh);
    malaGroup.add(sumeruGroup);

    const tempMatrix = new THREE.Matrix4();
    const tempPos = new THREE.Vector3();
    const tempTangent = new THREE.Vector3();
    const tempQuat = new THREE.Quaternion();
    const upVec = new THREE.Vector3(0, 1, 0);
    const tempScale = new THREE.Vector3(1, 1, 1);
    const tempColor = new THREE.Color();

    const updateSize = () => {
      const width = Math.max(container.clientWidth, 200);
      const height = Math.max(container.clientHeight, 220);
      renderer?.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    updateSize();

    let isVisible = true;
    let isTabVisible = !document.hidden;
    let rafId: number | null = null;
    let disposed = false;

    const renderSceneAtState = (dtMs: number) => {
      // Smoothly ease bead ring toward committed tap target
      const diff = targetOffsetRef.current - visualOffsetRef.current;
      if (Math.abs(diff) > 0.0008) {
        const stepFactor = 1 - Math.exp(-dtMs * 0.013);
        visualOffsetRef.current += diff * stepFactor;
      } else {
        visualOffsetRef.current = targetOffsetRef.current;
      }

      // Gentle anatomical thumb pinch & subtle natural middle/index sympathetical motion (~480ms)
      let thumbSweep = 0;
      if (tapAnimProgressRef.current < 1) {
        tapAnimProgressRef.current = Math.min(1, tapAnimProgressRef.current + dtMs / 480);
        const p = tapAnimProgressRef.current;
        // Soft natural sine bell curve (non-mechanical)
        thumbSweep = Math.sin(p * Math.PI);
      }

      thumbFinger.bone0.rotation.set(
        thumbRest.b0X + thumbSweep * 0.10,
        thumbRest.b0Y - thumbSweep * 0.08,
        thumbRest.b0Z - thumbSweep * 0.10
      );
      thumbFinger.bone1.rotation.set(thumbRest.b1X + thumbSweep * 0.12, 0, thumbRest.b1Z - thumbSweep * 0.06);
      thumbFinger.bone2.rotation.set(thumbRest.b2X + thumbSweep * 0.10, 0, 0);

      // Ultra-subtle realistic finger steadiness / sympathetic cushion flex
      middleFinger.bone0.rotation.x = middleBaseRot.b0 - thumbSweep * 0.035;
      middleFinger.bone1.rotation.x = middleBaseRot.b1 - thumbSweep * 0.04;
      indexFinger.bone0.rotation.x = -0.18 - thumbSweep * 0.04;

      // Subtle pointer parallax without wobble
      stageGroup.rotation.y += (pointerTiltRef.current.x * 0.075 - stageGroup.rotation.y) * 0.14;
      stageGroup.rotation.x += (-pointerTiltRef.current.y * 0.045 - stageGroup.rotation.x) * 0.14;

      const offset = visualOffsetRef.current;
      const apexBeadIndex = ((Math.round(targetOffsetRef.current) % TOTAL_MALA_BEADS) + TOTAL_MALA_BEADS) % TOTAL_MALA_BEADS;

      for (let i = 0; i < TOTAL_MALA_BEADS; i += 1) {
        const rawT = (((i - offset) / TOTAL_MALA_BEADS) % 1 + 1) % 1;
        malaCurve.getPointAt(rawT, tempPos);
        malaCurve.getTangentAt(rawT, tempTangent).normalize();
        tempQuat.setFromUnitVectors(upVec, tempTangent);

        const isActive = i === apexBeadIndex;
        const scaleVal = isActive ? 1.15 + thumbSweep * 0.11 : 1.0;
        tempScale.set(scaleVal, scaleVal, scaleVal);
        tempMatrix.compose(tempPos, tempQuat, tempScale);
        beadInstances.setMatrixAt(i, tempMatrix);

        if (isActive) {
          tempColor.copy(beadShades[i]).lerp(activeBeadColor, 0.38 + thumbSweep * 0.25);
          activeHalo.position.copy(tempPos);
          activeHalo.lookAt(camera.position);
          const haloScale = 1 + thumbSweep * 0.18;
          activeHalo.scale.set(haloScale, haloScale, 1);
          haloMat.opacity = 0.56 + thumbSweep * 0.28;
        } else {
          tempColor.copy(beadShades[i]);
        }
        beadInstances.setColorAt(i, tempColor);
      }

      beadInstances.instanceMatrix.needsUpdate = true;
      if (beadInstances.instanceColor) {
        beadInstances.instanceColor.needsUpdate = true;
      }

      const sumeruT = (((-0.55 - offset) / TOTAL_MALA_BEADS) % 1 + 1) % 1;
      malaCurve.getPointAt(sumeruT, tempPos);
      sumeruGroup.position.copy(tempPos);
      sumeruGroup.rotation.z = Math.sin(offset * 0.22) * 0.06 + thumbSweep * 0.04;

      renderer?.render(scene, camera);
    };

    let prevTimestamp = performance.now();
    const tick = (now: number) => {
      rafId = null;
      if (disposed || !isVisible || !isTabVisible) return;

      const dtMs = Math.min(48, Math.max(4, now - prevTimestamp));
      prevTimestamp = now;
      renderSceneAtState(dtMs);

      const offsetRemaining = Math.abs(targetOffsetRef.current - visualOffsetRef.current) > 0.0008;
      const thumbActive = tapAnimProgressRef.current < 1;
      const tiltRemaining =
        Math.abs(pointerTiltRef.current.x * 0.075 - stageGroup.rotation.y) > 0.001 ||
        Math.abs(-pointerTiltRef.current.y * 0.045 - stageGroup.rotation.x) > 0.001;

      if (offsetRemaining || thumbActive || tiltRemaining) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const wakeRender = () => {
      if (disposed || !isVisible || !isTabVisible) return;
      if (rafId === null) {
        prevTimestamp = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    wakeRenderRef.current = wakeRender;

    // Initial synchronous draw
    renderSceneAtState(16);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (!isTabVisible && rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (isTabVisible) {
        wakeRender();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let resizeRafId: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      if (resizeRafId !== null) window.cancelAnimationFrame(resizeRafId);
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = null;
        if (!disposed) {
          updateSize();
          renderSceneAtState(16);
        }
      });
    });
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (!isVisible && rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        } else if (isVisible) {
          wakeRender();
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    const handlePointerMove = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerTiltRef.current = {
        x: ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((ev.clientY - rect.top) / rect.height) * 2 - 1,
      };
      wakeRender();
    };
    const handlePointerLeave = () => {
      pointerTiltRef.current = { x: 0, y: 0 };
      wakeRender();
    };
    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      onFallbackRef.current();
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('webglcontextlost', handleContextLost);

    return () => {
      disposed = true;
      wakeRenderRef.current = null;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (resizeRafId !== null) window.cancelAnimationFrame(resizeRafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      for (const item of disposables) {
        try {
          item.dispose();
        } catch {
          // Safe cleanup
        }
      }
      try {
        renderer?.dispose();
      } catch {
        // Safe cleanup
      }
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return <div ref={hostRef} className="mala-3d-canvas-host" />;
}

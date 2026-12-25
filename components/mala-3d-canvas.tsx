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
 * Generate procedural organic Rudraksha / Tulsi wood grain + groove bump texture.
 */
function createWoodBeadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#a96b3f';
  ctx.fillRect(0, 0, 128, 128);

  // Fine organic grooves mimicking traditional Rudraksha/Tulsi texture
  for (let i = 0; i < 18; i += 1) {
    const x = (i / 18) * 128;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(64, 30, 12, 0.36)' : 'rgba(235, 194, 142, 0.24)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 128; y += 16) {
      const wobble = Math.sin((y / 128) * Math.PI * 4 + i * 1.3) * 2.4;
      ctx.lineTo(x + wobble, y);
    }
    ctx.stroke();
  }

  for (let n = 0; n < 90; n += 1) {
    const px = ((n * 73) % 127);
    const py = ((n * 41) % 127);
    ctx.fillStyle = n % 2 === 0 ? 'rgba(54, 27, 12, 0.22)' : 'rgba(225, 185, 130, 0.12)';
    ctx.fillRect(px, py, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Generate subtle warm skin micro-texture so the hand reads softly sculpted, not plastic.
 */
function createSkinTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 96, 96);
  grad.addColorStop(0, '#e5bfa0');
  grad.addColorStop(0.55, '#dab08e');
  grad.addColorStop(1, '#cea07c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);

  for (let i = 0; i < 120; i += 1) {
    const x = (i * 29) % 96;
    const y = (i * 53) % 96;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(248, 212, 186, 0.08)' : 'rgba(140, 80, 50, 0.06)';
    ctx.fillRect(x, y, 2, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Build one organic articulated finger with base knuckle, middle phalanx, tip & nail.
 */
function buildFinger(
  skinMat: THREE.Material,
  nailMat: THREE.Material,
  lengths: [number, number, number],
  radii: [number, number, number],
  angles: [number, number, number]
) {
  const root = new THREE.Group();

  const seg1Geo = new THREE.CapsuleGeometry(radii[0], lengths[0], 8, 14);
  const seg1 = new THREE.Mesh(seg1Geo, skinMat);
  seg1.position.y = lengths[0] * 0.5;
  seg1.castShadow = true;
  seg1.receiveShadow = true;
  root.rotation.x = angles[0];
  root.add(seg1);

  const joint2 = new THREE.Group();
  joint2.position.y = lengths[0];
  joint2.rotation.x = angles[1];
  root.add(joint2);

  const seg2Geo = new THREE.CapsuleGeometry(radii[1], lengths[1], 8, 14);
  const seg2 = new THREE.Mesh(seg2Geo, skinMat);
  seg2.position.y = lengths[1] * 0.5;
  seg2.castShadow = true;
  seg2.receiveShadow = true;
  joint2.add(seg2);

  const joint3 = new THREE.Group();
  joint3.position.y = lengths[1];
  joint3.rotation.x = angles[2];
  joint2.add(joint3);

  const seg3Geo = new THREE.CapsuleGeometry(radii[2], lengths[2], 8, 14);
  const seg3 = new THREE.Mesh(seg3Geo, skinMat);
  seg3.position.y = lengths[2] * 0.5;
  seg3.castShadow = true;
  seg3.receiveShadow = true;
  joint3.add(seg3);

  const nailGeo = new THREE.SphereGeometry(radii[2] * 0.78, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
  const nail = new THREE.Mesh(nailGeo, nailMat);
  nail.scale.set(0.86, 0.38, 1.05);
  nail.position.set(0, lengths[2] * 0.74, radii[2] * 0.62);
  nail.rotation.x = Math.PI * 0.42;
  joint3.add(nail);

  return { root, joint2, joint3 };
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
    // Handle natural 107 -> 0 mala completion wrap smoothly forward rather than snapping backward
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
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(canvas);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0.12, 0.05, 6.25);
    camera.lookAt(0.05, -0.22, 0);

    // Warm sanctuary lighting
    const hemi = new THREE.HemisphereLight('#fffbf0', '#d8cbb4', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5e2', 1.32);
    keyLight.position.set(2.4, 3.4, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.bias = -0.001;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 12;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#e3ede5', 0.88);
    fillLight.position.set(-3.2, 1.0, 2.8);
    scene.add(fillLight);

    const diyaGlowLight = new THREE.PointLight('#f2c46d', 0.92, 5.5, 1.6);
    diyaGlowLight.position.set(-0.25, 1.15, 1.55);
    scene.add(diyaGlowLight);

    // Subtle soft atmospheric backplane shadow catcher
    const backdropGeo = track(new THREE.CircleGeometry(2.6, 36));
    const backdropMat = track(
      new THREE.ShadowMaterial({
        opacity: 0.14,
      })
    );
    const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
    backdrop.position.set(0, -0.35, -1.2);
    backdrop.receiveShadow = true;
    scene.add(backdrop);

    // Stage group rotated gently on pointer hover
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Textures
    const woodTex = createWoodBeadTexture();
    if (woodTex) track(woodTex);
    const skinTex = createSkinTexture();
    if (skinTex) track(skinTex);

    const skinMat = track(
      new THREE.MeshStandardMaterial({
        color: '#e2b999',
        map: skinTex,
        roughness: 0.64,
        metalness: 0.01,
        emissive: '#3d190c',
        emissiveIntensity: 0.04,
      })
    );
    const cuffMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f4ede0',
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const nailMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f5e4d6',
        roughness: 0.36,
        metalness: 0.03,
      })
    );

    // Sculpted human right hand in peaceful Japa mudra
    const handGroup = new THREE.Group();
    handGroup.position.set(0.30, 0.44, -0.14);
    handGroup.rotation.set(0.12, -0.24, 0.14);
    handGroup.scale.setScalar(0.90);
    stageGroup.add(handGroup);

    // Smooth wrist tapering cleanly into a soft devotional cream cotton sleeve cuff
    const wristGeo = track(new THREE.CylinderGeometry(0.28, 0.32, 0.72, 22));
    const wrist = new THREE.Mesh(wristGeo, skinMat);
    wrist.position.set(0.32, -0.66, -0.16);
    wrist.rotation.z = 0.25;
    wrist.castShadow = true;
    wrist.receiveShadow = true;
    handGroup.add(wrist);

    const cuffGeo = track(new THREE.CylinderGeometry(0.36, 0.43, 0.56, 24));
    const cuff = new THREE.Mesh(cuffGeo, cuffMat);
    cuff.position.set(0.42, -0.92, -0.18);
    cuff.rotation.z = 0.25;
    cuff.castShadow = true;
    cuff.receiveShadow = true;
    handGroup.add(cuff);

    // Contoured unified palm mass (natural anatomical width/thickness, no protruding spheres)
    const palmGeo = track(new THREE.SphereGeometry(0.56, 26, 20));
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.scale.set(0.92, 1.24, 0.44);
    palm.position.set(0.16, -0.02, -0.08);
    palm.castShadow = true;
    palm.receiveShadow = true;
    handGroup.add(palm);

    // Subtle integrated thenar contour blended smoothly into palm side
    const thenarGeo = track(new THREE.SphereGeometry(0.30, 18, 16));
    const thenar = new THREE.Mesh(thenarGeo, skinMat);
    thenar.scale.set(0.60, 1.05, 0.40);
    thenar.position.set(-0.08, -0.08, 0.00);
    thenar.castShadow = true;
    handGroup.add(thenar);

    // Index finger (Tarjani) gently raised away from the mala (traditional practice)
    const indexFinger = buildFinger(
      skinMat,
      nailMat,
      [0.42, 0.29, 0.24],
      [0.105, 0.09, 0.075],
      [-0.42, -0.45, -0.32]
    );
    indexFinger.root.position.set(-0.22, 0.52, -0.05);
    indexFinger.root.rotation.z = 0.22;
    handGroup.add(indexFinger.root);

    // Middle finger (Madhyama) curved gently forward cradling the top apex of the mala
    const middleFinger = buildFinger(
      skinMat,
      nailMat,
      [0.46, 0.32, 0.25],
      [0.11, 0.095, 0.08],
      [-0.95, -0.58, -0.38]
    );
    middleFinger.root.position.set(0.06, 0.56, -0.04);
    middleFinger.root.rotation.z = 0.04;
    handGroup.add(middleFinger.root);

    // Ring finger softly curved beside middle finger
    const ringFinger = buildFinger(
      skinMat,
      nailMat,
      [0.43, 0.29, 0.23],
      [0.102, 0.088, 0.075],
      [-1.12, -0.7, -0.45]
    );
    ringFinger.root.position.set(0.32, 0.49, -0.09);
    ringFinger.root.rotation.z = -0.12;
    handGroup.add(ringFinger.root);

    // Little finger softly tucked toward palm
    const pinkyFinger = buildFinger(
      skinMat,
      nailMat,
      [0.34, 0.24, 0.2],
      [0.09, 0.078, 0.068],
      [-1.25, -0.75, -0.5]
    );
    pinkyFinger.root.position.set(0.55, 0.35, -0.15);
    pinkyFinger.root.rotation.z = -0.28;
    handGroup.add(pinkyFinger.root);

    // Articulated Thumb (Angushtha) positioned gracefully in front of active bead apex
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-0.26, 0.06, 0.18);
    handGroup.add(thumbPivot);

    const thumbProxGeo = track(new THREE.CapsuleGeometry(0.112, 0.36, 10, 14));
    const thumbProx = new THREE.Mesh(thumbProxGeo, skinMat);
    thumbProx.position.set(-0.04, 0.23, 0.13);
    thumbProx.rotation.set(0.42, 0, 0.28);
    thumbProx.castShadow = true;
    thumbPivot.add(thumbProx);

    const thumbDistalPivot = new THREE.Group();
    thumbDistalPivot.position.set(-0.10, 0.41, 0.28);
    thumbPivot.add(thumbDistalPivot);

    const thumbDistGeo = track(new THREE.CapsuleGeometry(0.096, 0.25, 10, 14));
    const thumbDist = new THREE.Mesh(thumbDistGeo, skinMat);
    thumbDist.position.set(0.04, 0.16, 0.05);
    thumbDist.rotation.set(0.32, 0, -0.22);
    thumbDist.castShadow = true;
    thumbDistalPivot.add(thumbDist);

    const thumbNailGeo = track(new THREE.SphereGeometry(0.072, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45));
    const thumbNail = new THREE.Mesh(thumbNailGeo, nailMat);
    thumbNail.scale.set(0.84, 0.35, 1.02);
    thumbNail.position.set(0.09, 0.26, 0.11);
    thumbNail.rotation.set(0.55, 0.2, -0.22);
    thumbDistalPivot.add(thumbNail);

    // Track geometries inside handGroup for clean disposal
    handGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !disposables.includes(obj.geometry)) {
        disposables.push(obj.geometry);
      }
    });

    // Sacred 108-bead Mala path draped gracefully around the middle finger apex
    const layout = computeMalaBeadLayout(TOTAL_MALA_BEADS);
    const curvePoints = layout.beads.map((b) => new THREE.Vector3(b.x, b.y, b.z));
    const malaCurve = new THREE.CatmullRomCurve3(curvePoints, true, 'centripetal', 0.45);

    const malaGroup = new THREE.Group();
    malaGroup.position.set(-0.04, 0.14, 0.10);
    malaGroup.scale.setScalar(0.82);
    stageGroup.add(malaGroup);

    // Braided muted gold & cotton thread cord passing through all 108 beads
    const cordGeo = track(new THREE.TubeGeometry(malaCurve, 160, 0.016, 8, true));
    const cordMat = track(
      new THREE.MeshStandardMaterial({
        color: '#b48745',
        roughness: 0.72,
        metalness: 0.18,
      })
    );
    const cordMesh = new THREE.Mesh(cordGeo, cordMat);
    cordMesh.castShadow = true;
    malaGroup.add(cordMesh);

    // Single InstancedMesh for all 108 beads (1 GPU draw call, individually colored & transformed)
    const beadGeo = track(new THREE.SphereGeometry(0.066, 16, 12));
    beadGeo.scale(1, 0.9, 1);
    const beadMat = track(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: woodTex,
        bumpMap: woodTex,
        bumpScale: 0.012,
        roughness: 0.56,
        metalness: 0.08,
      })
    );

    const beadInstances = new THREE.InstancedMesh(beadGeo, beadMat, TOTAL_MALA_BEADS);
    beadInstances.castShadow = true;
    beadInstances.receiveShadow = true;
    malaGroup.add(beadInstances);

    const beadShades = Array.from({ length: TOTAL_MALA_BEADS }, (_, idx) => {
      if (idx % 27 === 0) return new THREE.Color('#dfa35c'); // Marker quarter beads (27, 54, 81) warm honey sandalwood
      if (idx % 3 === 0) return new THREE.Color('#a66439');
      if (idx % 3 === 1) return new THREE.Color('#b97546');
      return new THREE.Color('#92542e');
    });
    const activeBeadColor = new THREE.Color('#f0c26b');

    // Warm golden halo accent marking the bead currently at the thumb apex
    const haloGeo = track(new THREE.TorusGeometry(0.092, 0.011, 10, 28));
    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: '#e9bd67',
        transparent: true,
        opacity: 0.88,
      })
    );
    const activeHalo = new THREE.Mesh(haloGeo, haloMat);
    malaGroup.add(activeHalo);

    // Sacred Sumēru (Guru) bead + silk tassel hanging along the loop
    const sumeruGroup = new THREE.Group();
    const sumeruGeo = track(new THREE.SphereGeometry(0.105, 18, 14));
    sumeruGeo.scale(1, 1.24, 1);
    const sumeruMat = track(
      new THREE.MeshStandardMaterial({
        color: '#c99648',
        map: woodTex,
        roughness: 0.42,
        metalness: 0.24,
        emissive: '#3a2208',
        emissiveIntensity: 0.14,
      })
    );
    const sumeruMesh = new THREE.Mesh(sumeruGeo, sumeruMat);
    sumeruMesh.castShadow = true;
    sumeruGroup.add(sumeruMesh);

    const crownKnotGeo = track(new THREE.CylinderGeometry(0.035, 0.048, 0.06, 12));
    const crownKnotMat = track(
      new THREE.MeshStandardMaterial({
        color: '#9b3528',
        roughness: 0.78,
      })
    );
    const crownKnot = new THREE.Mesh(crownKnotGeo, crownKnotMat);
    crownKnot.position.y = -0.145;
    sumeruGroup.add(crownKnot);

    const tasselGeo = track(new THREE.ConeGeometry(0.072, 0.34, 16, 1, false));
    const tasselMat = track(
      new THREE.MeshStandardMaterial({
        color: '#b44834',
        roughness: 0.84,
      })
    );
    const tasselMesh = new THREE.Mesh(tasselGeo, tasselMat);
    tasselMesh.position.y = -0.32;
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
      // Advance visualOffset smoothly toward committed targetOffset
      const diff = targetOffsetRef.current - visualOffsetRef.current;
      if (Math.abs(diff) > 0.0008) {
        const stepFactor = 1 - Math.exp(-dtMs * 0.014);
        visualOffsetRef.current += diff * stepFactor;
      } else {
        visualOffsetRef.current = targetOffsetRef.current;
      }

      // Advance thumb counting sweep animation (0 -> 1 over ~420ms)
      let thumbSweep = 0;
      if (tapAnimProgressRef.current < 1) {
        tapAnimProgressRef.current = Math.min(1, tapAnimProgressRef.current + dtMs / 420);
        const p = tapAnimProgressRef.current;
        // Organic bell-shaped forward press + pull-down recovery
        thumbSweep = Math.sin(p * Math.PI);
      }

      // Thumb articulation: slides inward/downward smoothly across bead at apex
      thumbPivot.rotation.set(thumbSweep * 0.24, -thumbSweep * 0.14, -thumbSweep * 0.18);
      thumbDistalPivot.rotation.set(thumbSweep * 0.36, 0, -thumbSweep * 0.12);

      // Gentle pointer parallax
      stageGroup.rotation.y += (pointerTiltRef.current.x * 0.085 - stageGroup.rotation.y) * 0.14;
      stageGroup.rotation.x += (-pointerTiltRef.current.y * 0.055 - stageGroup.rotation.x) * 0.14;

      // Highlight warm diya lamp softly when active bead turns
      diyaGlowLight.intensity = 0.95 + thumbSweep * 0.72;

      const offset = visualOffsetRef.current;
      const apexBeadIndex = ((Math.round(targetOffsetRef.current) % TOTAL_MALA_BEADS) + TOTAL_MALA_BEADS) % TOTAL_MALA_BEADS;

      for (let i = 0; i < TOTAL_MALA_BEADS; i += 1) {
        const rawT = (((i - offset) / TOTAL_MALA_BEADS) % 1 + 1) % 1;
        malaCurve.getPointAt(rawT, tempPos);
        malaCurve.getTangentAt(rawT, tempTangent).normalize();
        tempQuat.setFromUnitVectors(upVec, tempTangent);

        const isActive = i === apexBeadIndex;
        const scaleVal = isActive ? 1.18 + thumbSweep * 0.14 : 1.0;
        tempScale.set(scaleVal, scaleVal, scaleVal);
        tempMatrix.compose(tempPos, tempQuat, tempScale);
        beadInstances.setMatrixAt(i, tempMatrix);

        if (isActive) {
          tempColor.copy(beadShades[i]).lerp(activeBeadColor, 0.45 + thumbSweep * 0.35);
          activeHalo.position.copy(tempPos);
          activeHalo.lookAt(camera.position);
          const haloScale = 1 + thumbSweep * 0.26;
          activeHalo.scale.set(haloScale, haloScale, 1);
          haloMat.opacity = 0.72 + thumbSweep * 0.28;
        } else {
          tempColor.copy(beadShades[i]);
        }
        beadInstances.setColorAt(i, tempColor);
      }

      beadInstances.instanceMatrix.needsUpdate = true;
      if (beadInstances.instanceColor) {
        beadInstances.instanceColor.needsUpdate = true;
      }

      // Position Sumēru sacred bead just behind bead #108 (#0 slot minus half bead spacing)
      const sumeruT = (((-0.55 - offset) / TOTAL_MALA_BEADS) % 1 + 1) % 1;
      malaCurve.getPointAt(sumeruT, tempPos);
      sumeruGroup.position.copy(tempPos);
      sumeruGroup.rotation.z = Math.sin(offset * 0.25) * 0.08 + thumbSweep * 0.06;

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
        Math.abs(pointerTiltRef.current.x * 0.085 - stageGroup.rotation.y) > 0.001 ||
        Math.abs(-pointerTiltRef.current.y * 0.055 - stageGroup.rotation.x) > 0.001;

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

    // Initial synchronous draw so frame 1 is immediately sharp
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

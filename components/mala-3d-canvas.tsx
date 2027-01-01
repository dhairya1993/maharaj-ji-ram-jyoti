'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { TOTAL_MALA_BEADS } from '../lib/mala-display';
import {
  computeNormalizedWristToPalmMatrix,
  createAnatomicalHandPbrTextures,
  createBraidedCordTexture,
  createDaylightStudioEnvironment,
  createRudrakshaPbrTextures,
  createSculptedRudrakshaGeometry,
  extractAnatomicalHandRig,
  resolveMalaAssetSelection,
  weldAndPrepareSkinnedHand,
  type AnatomicalHandRig,
  type FingerChain,
} from '../lib/hand-pbr';

type Mala3dCanvasProps = {
  activeBeadIndex: number;
  tapSequence: number;
  onContextLostFallback: () => void;
  onSceneReady?: () => void;
};

type QualityProfile = {
  tier: 'desktop' | 'mobile';
  subdivideHand: boolean;
  skinTexSize: number;
  rudraTexSize: number;
  beadSegW: number;
  beadSegH: number;
  shadowMapSize: number;
  maxDpr: number;
};

function detectQualityProfile(): QualityProfile {
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const mem =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as { deviceMemory?: number }).deviceMemory ?? 8)
      : 8;
  const isMobile = width < 768 || (Number.isFinite(mem) && mem < 4);
  if (isMobile) {
    return {
      tier: 'mobile',
      subdivideHand: false,
      skinTexSize: 1024,
      rudraTexSize: 512,
      beadSegW: 24,
      beadSegH: 18,
      shadowMapSize: 512,
      maxDpr: 1.5,
    };
  }
  return {
    tier: 'desktop',
    subdivideHand: true,
    skinTexSize: 2048,
    rudraTexSize: 1024,
    beadSegW: 36,
    beadSegH: 26,
    shadowMapSize: 1024,
    maxDpr: 2.0,
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Applies local XYZ Euler offsets cleanly atop preserved anatomical rest quaternions.
 * For `anatomical-hand.glb`: negative Z bends into palm; X spreads laterally.
 */
function applyBoneOffset(
  bone: THREE.Object3D | undefined,
  rest: THREE.Quaternion | undefined,
  rx: number,
  ry: number,
  rz: number,
  scratchQuat: THREE.Quaternion,
  scratchEuler: THREE.Euler
) {
  if (!bone || !rest) return;
  scratchEuler.set(rx, ry, rz, 'XYZ');
  scratchQuat.setFromEuler(scratchEuler);
  bone.quaternion.copy(rest).multiply(scratchQuat);
}

function applyChainPose(
  chain: FingerChain,
  prox: [number, number, number],
  inter: [number, number, number],
  dist: [number, number, number],
  q: THREE.Quaternion,
  e: THREE.Euler
) {
  applyBoneOffset(chain.proximal, chain.restProximal, prox[0], prox[1], prox[2], q, e);
  applyBoneOffset(chain.intermediate, chain.restIntermediate, inter[0], inter[1], inter[2], q, e);
  applyBoneOffset(chain.distal, chain.restDistal, dist[0], dist[1], dist[2], q, e);
}

function closestPointOnSegment(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  out: THREE.Vector3
): THREE.Vector3 {
  const abX = b.x - a.x;
  const abY = b.y - a.y;
  const abZ = b.z - a.z;
  const lenSq = abX * abX + abY * abY + abZ * abZ;
  if (lenSq <= 1e-8) {
    return out.copy(a);
  }
  const t = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * abX + (p.y - a.y) * abY + (p.z - a.z) * abZ) / lenSq)
  );
  return out.set(a.x + abX * t, a.y + abY * t, a.z + abZ * t);
}

type CapsuleObstacle = {
  a: THREE.Vector3;
  b: THREE.Vector3;
  minRadius: number;
};

function enforceClearance(
  point: THREE.Vector3,
  spheres: Array<{ center: THREE.Vector3; minRadius: number }>,
  capsules: CapsuleObstacle[],
  fallbackDir: THREE.Vector3
) {
  const delta = new THREE.Vector3();
  const closest = new THREE.Vector3();
  for (let pass = 0; pass < 2; pass += 1) {
    for (const obs of spheres) {
      delta.subVectors(point, obs.center);
      const len = delta.length();
      if (len < obs.minRadius) {
        if (len > 0.001) delta.normalize();
        else delta.copy(fallbackDir).normalize();
        point.copy(obs.center).addScaledVector(delta, obs.minRadius);
      }
    }
    for (const cap of capsules) {
      closestPointOnSegment(point, cap.a, cap.b, closest);
      delta.subVectors(point, closest);
      const len = delta.length();
      if (len < cap.minRadius) {
        if (len > 0.001) delta.normalize();
        else delta.copy(fallbackDir).normalize();
        point.copy(closest).addScaledVector(delta, cap.minRadius);
      }
    }
  }
}

export default function Mala3dCanvas({
  activeBeadIndex,
  tapSequence,
  onContextLostFallback,
  onSceneReady,
}: Mala3dCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const committedBeadRef = useRef<number>(activeBeadIndex);
  const prevCommittedBeadRef = useRef<number>(activeBeadIndex);
  const animProgressRef = useRef<number>(1);
  const pointerTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const wakeRenderRef = useRef<(() => void) | null>(null);
  const onFallbackRef = useRef(onContextLostFallback);
  const onSceneReadyRef = useRef(onSceneReady);

  useEffect(() => {
    onFallbackRef.current = onContextLostFallback;
  }, [onContextLostFallback]);

  useEffect(() => {
    onSceneReadyRef.current = onSceneReady;
  }, [onSceneReady]);

  useEffect(() => {
    if (activeBeadIndex !== committedBeadRef.current) {
      prevCommittedBeadRef.current = committedBeadRef.current;
      committedBeadRef.current = activeBeadIndex;
      animProgressRef.current = 0;
      wakeRenderRef.current?.();
    }
  }, [activeBeadIndex]);

  useEffect(() => {
    if (tapSequence > 0 && animProgressRef.current >= 1) {
      prevCommittedBeadRef.current = committedBeadRef.current;
      animProgressRef.current = 0;
      wakeRenderRef.current?.();
    }
  }, [tapSequence]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    const quality = detectQualityProfile();
    const assetSelection = resolveMalaAssetSelection(
      quality.tier,
      typeof window !== 'undefined' ? window.location.search : ''
    );
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    canvas.setAttribute('data-quality-tier', quality.tier);
    canvas.setAttribute('data-asset-profile', assetSelection.profile);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.maxDpr));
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
    const envMap = track(createDaylightStudioEnvironment(renderer));
    scene.environment = envMap;
    scene.environmentIntensity = 0.34;

    const camera = new THREE.PerspectiveCamera(31, 1, 0.08, 25);
    camera.position.set(0.08, -0.10, 4.62);
    camera.lookAt(-0.04, -0.16, 0.0);

    // Optional read-only macro camera presets via `?malaView=` for visual inspection
    const cameraViewMode =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('malaView') || 'default'
        : 'default';

    // Sculptural morning daylight (45-deg side-top key creates genuine knuckle & thumb-web relief)
    const hemi = new THREE.HemisphereLight('#fcfbfa', '#d5cfc7', 0.48);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fffcf7', 1.72);
    keyLight.position.set(-2.6, 3.3, 2.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.015;
    keyLight.shadow.radius = 5.5;
    keyLight.shadow.camera.near = 0.8;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    scene.add(keyLight);

    const skyFill = new THREE.DirectionalLight('#edf3f9', 0.46);
    skyFill.position.set(2.8, 1.4, 2.2);
    scene.add(skyFill);

    const rimLight = new THREE.DirectionalLight('#faf8f4', 0.48);
    rimLight.position.set(1.2, 2.0, -2.8);
    scene.add(rimLight);

    const backdropGeo = track(new THREE.PlaneGeometry(7.0, 7.0));
    const backdropMat = track(new THREE.ShadowMaterial({ opacity: 0.045 }));
    const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
    backdrop.position.set(0, -0.22, -1.10);
    backdrop.receiveShadow = true;
    scene.add(backdrop);

    const stageGroup = new THREE.Group();
    stageGroup.visible = false;
    scene.add(stageGroup);

    const handPoseGroup = new THREE.Group();
    handPoseGroup.position.set(0.0, -0.54, -0.02);
    // Natural radial 3/4 view showing true right-hand Japa Mudra cleanly inside stage without top clipping
    handPoseGroup.rotation.set(
      0.08,
      assetSelection.profile === 'photorealistic' ? -0.68 : -0.78,
      0.08
    );
    handPoseGroup.scale.setScalar(assetSelection.profile === 'photorealistic' ? 7.6 : 8.4);
    stageGroup.add(handPoseGroup);

    const handAlignGroup = new THREE.Group();
    handPoseGroup.add(handAlignGroup);

    const malaGroup = new THREE.Group();
    stageGroup.add(malaGroup);

    let disposed = false;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let rafId: number | null = null;

    let handRig: AnatomicalHandRig | null = null;
    let malaCurve: THREE.CatmullRomCurve3 | null = null;
    let beadInstances: THREE.InstancedMesh | null = null;
    let sumeruGroup: THREE.Group | null = null;

    let activeFlexSign = -1;
    let thumbProxRest: [number, number, number] =
      assetSelection.profile === 'photorealistic' ? [-0.88, 0.18, -0.35] : [0.95, 0.15, -0.15];
    let thumbInterRest: [number, number, number] =
      assetSelection.profile === 'photorealistic' ? [0, 0, -0.22] : [0, 0, -0.18];
    let thumbDistRest: [number, number, number] = [0, 0, -0.16];
    let midProxRest: [number, number, number] =
      assetSelection.profile === 'photorealistic' ? [0.10, 0, -1.00] : [0.12, 0, -0.88];
    let midInterRest: [number, number, number] =
      assetSelection.profile === 'photorealistic' ? [0, 0, -0.96] : [0, 0, -0.88];
    let midDistRest: [number, number, number] =
      assetSelection.profile === 'photorealistic' ? [0, 0, -0.50] : [0, 0, -0.45];

    const beadAspectScales = Array.from({ length: TOTAL_MALA_BEADS }, (_, idx) => {
      const h1 = Math.sin(idx * 17.31 + 1.1) * 43758.5453;
      const f1 = h1 - Math.floor(h1);
      const h2 = Math.sin(idx * 29.73 + 2.7) * 23421.631;
      const f2 = h2 - Math.floor(h2);
      const uniform = 0.92 + f1 * 0.15;
      return new THREE.Vector3(
        uniform * (0.95 + f2 * 0.09),
        uniform * (0.93 + (1 - f2) * 0.11),
        uniform * (0.95 + f1 * 0.09)
      );
    });

    const beadRolls = Array.from({ length: TOTAL_MALA_BEADS }, (_, idx) => idx * 2.17);

    // Subtle natural warm variations preserving botanical 5-mukhi wood grain without over-darkening
    const beadColors = Array.from({ length: TOTAL_MALA_BEADS }, (_, idx) => {
      if (idx % 27 === 0) return new THREE.Color('#fff9f0');
      const mod = idx % 5;
      if (mod === 0) return new THREE.Color('#fff3e4');
      if (mod === 1) return new THREE.Color('#ffe9d4');
      if (mod === 2) return new THREE.Color('#f7dfca');
      if (mod === 3) return new THREE.Color('#faead8');
      return new THREE.Color('#f2d6be');
    });

    const tempQuat = new THREE.Quaternion();
    const tempEuler = new THREE.Euler();
    const tempMatrix = new THREE.Matrix4();
    const tempPos = new THREE.Vector3();
    const tempTangent = new THREE.Vector3();
    const tempBeadQuat = new THREE.Quaternion();
    const rollQuat = new THREE.Quaternion();
    const rollAxisY = new THREE.Vector3(0, 1, 0);
    const upVec = new THREE.Vector3(0, 1, 0);
    const tempScale = new THREE.Vector3(1, 1, 1);

    const loader = new GLTFLoader();
    const texLoader = new THREE.TextureLoader();

    const buildMalaAndStart = async (
      gltfScene: THREE.Group,
      usePhotorealisticProfile: boolean,
      preloadedRudraGltf?: { scene: THREE.Group } | null
    ) => {
      if (disposed) return;

      activeFlexSign = -1;
      thumbProxRest = usePhotorealisticProfile ? [-0.88, 0.18, -0.35] : [0.95, 0.15, -0.15];
      thumbInterRest = usePhotorealisticProfile ? [0, 0, -0.22] : [0, 0, -0.18];
      thumbDistRest = [0, 0, -0.16];
      midProxRest = usePhotorealisticProfile ? [0.10, 0, -1.00] : [0.12, 0, -0.88];
      midInterRest = usePhotorealisticProfile ? [0, 0, -0.96] : [0, 0, -0.88];
      midDistRest = usePhotorealisticProfile ? [0, 0, -0.50] : [0, 0, -0.45];
      handPoseGroup.rotation.set(0.08, usePhotorealisticProfile ? -0.68 : -0.78, 0.08);
      handPoseGroup.scale.setScalar(usePhotorealisticProfile ? 7.6 : 8.4);

      let handMesh: THREE.SkinnedMesh | null = null;
      let hasEmbeddedCuff = false;
      gltfScene.traverse((obj) => {
        if (obj instanceof THREE.SkinnedMesh) {
          const isCuff = obj.name.toLowerCase().includes('cuff');
          if (isCuff) {
            hasEmbeddedCuff = true;
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
          } else if (!handMesh) {
            handMesh = obj;
          }
        }
      });
      if (!handMesh) {
        onFallbackRef.current();
        return;
      }

      const skinnedMesh = handMesh as THREE.SkinnedMesh;
      const rig = extractAnatomicalHandRig(gltfScene);
      handRig = rig;

      // Compute normalized wrist->palm alignment transform before modifying bone poses
      const palmBasis = computeNormalizedWristToPalmMatrix(rig);
      rig.wrist.updateWorldMatrix(true, true);
      const invWrist = rig.wrist.matrixWorld.clone().invert();
      const alignMatrix = new THREE.Matrix4().multiplyMatrices(palmBasis, invWrist);

      handAlignGroup.matrixAutoUpdate = false;
      handAlignGroup.matrix.copy(alignMatrix);
      handAlignGroup.matrixWorldNeedsUpdate = true;
      handAlignGroup.add(gltfScene);

      if (usePhotorealisticProfile) {
        // Use Blender-sculpted, Cycles-baked PBR maps cleanly + optional AO & physical dermal optics
        const embeddedMat = Array.isArray(skinnedMesh.material)
          ? skinnedMesh.material[0]
          : skinnedMesh.material;
        const stdMat =
          embeddedMat instanceof THREE.MeshStandardMaterial ? embeddedMat : null;

        let handAoMap: THREE.Texture | null = stdMat?.aoMap ?? null;
        if (!handAoMap && assetSelection.handAoUrl) {
          handAoMap = track(texLoader.load(assetSelection.handAoUrl));
          handAoMap.flipY = false;
        }

        const skinMat = track(
          new THREE.MeshPhysicalMaterial({
            color: '#ffffff',
            map: stdMat?.map ?? null,
            normalMap: stdMat?.normalMap ?? null,
            normalScale: new THREE.Vector2(0.85, 0.85),
            roughnessMap: stdMat?.roughnessMap ?? null,
            roughness: 1.0,
            aoMap: handAoMap,
            aoMapIntensity: 0.65,
            metalness: 0.0,
            ior: 1.4,
            specularIntensity: 0.42,
            specularColor: new THREE.Color('#ffe7dc'),
            emissive: new THREE.Color('#3b150d'),
            emissiveIntensity: 0.035,
            sheen: 0.38,
            sheenRoughness: 0.65,
            sheenColor: new THREE.Color('#eab49f'),
          })
        );
        skinnedMesh.material = skinMat;
      } else {
        // Preserved legacy runtime UV/normal/PBR path (`/models/anatomical-hand.glb`)
        weldAndPrepareSkinnedHand(skinnedMesh, quality.subdivideHand);
        const skinPbr = createAnatomicalHandPbrTextures(
          skinnedMesh,
          rig,
          palmBasis,
          quality.skinTexSize
        );
        track(skinPbr.colorMap);
        track(skinPbr.roughnessMap);
        track(skinPbr.aoMap);
        track(skinPbr.normalMap);

        const skinMat = track(
          new THREE.MeshPhysicalMaterial({
            color: '#ffffff',
            map: skinPbr.colorMap,
            normalMap: skinPbr.normalMap,
            normalScale: new THREE.Vector2(0.55, 0.55),
            roughnessMap: skinPbr.roughnessMap,
            roughness: 1.0,
            aoMap: skinPbr.aoMap,
            aoMapIntensity: 0.78,
            metalness: 0.0,
            ior: 1.4,
            specularIntensity: 0.42,
            specularColor: new THREE.Color('#ffe7dc'),
            emissive: new THREE.Color('#3b150d'),
            emissiveIntensity: 0.04,
            sheen: 0.42,
            sheenRoughness: 0.64,
            sheenColor: new THREE.Color('#eab49f'),
          })
        );
        skinnedMesh.material = skinMat;
      }

      skinnedMesh.castShadow = true;
      skinnedMesh.receiveShadow = true;
      skinnedMesh.frustumCulled = false;

      if (!hasEmbeddedCuff) {
        // Legacy fallback cylinder cuff anchored overlapping lower wrist rim
        const cuffGeo = track(new THREE.CylinderGeometry(0.0365, 0.045, 0.056, 36, 2, false));
        cuffGeo.scale(1.0, 1, 0.65);
        const cuffMat = track(
          new THREE.MeshStandardMaterial({
            color: '#e5dfd3',
            roughness: 0.94,
            metalness: 0.0,
          })
        );
        const cuffMesh = new THREE.Mesh(cuffGeo, cuffMat);
        cuffMesh.position.set(0.0022, -0.006, 0.0041);
        cuffMesh.castShadow = true;
        cuffMesh.receiveShadow = true;
        handPoseGroup.add(cuffMesh);
      }

      // Authentic traditional Hindu Japa Mudra pose:
      // Index finger (Tarjani) held softly upright and completely free of beads
      applyChainPose(
        rig.index,
        [0.08, 0, 0.08 * activeFlexSign],
        [0, 0, 0.10 * activeFlexSign],
        [0, 0, 0.06 * activeFlexSign],
        tempQuat,
        tempEuler
      );
      // Middle finger (Madhyama) naturally arched forward supporting the top Rudraksha apex
      applyChainPose(rig.middle, midProxRest, midInterRest, midDistRest, tempQuat, tempEuler);
      // Ring & Little fingers gently curved into palm
      applyChainPose(
        rig.ring,
        [-0.04, 0, 0.96 * activeFlexSign],
        [0, 0, 0.88 * activeFlexSign],
        [0, 0, 0.48 * activeFlexSign],
        tempQuat,
        tempEuler
      );
      applyChainPose(
        rig.pinky,
        [-0.08, 0, 1.04 * activeFlexSign],
        [0, 0, 0.92 * activeFlexSign],
        [0, 0, 0.50 * activeFlexSign],
        tempQuat,
        tempEuler
      );
      // Thumb (Angushtha) opposed naturally across palm to pinch the active bead on middle finger
      applyChainPose(rig.thumb, thumbProxRest, thumbInterRest, thumbDistRest, tempQuat, tempEuler);

        // Anchor the 108-bead Mala path cleanly to posed bone landmarks
        stageGroup.updateMatrixWorld(true);
        const wMid1 = new THREE.Vector3();
        const wMid2 = new THREE.Vector3();
        const wMid3 = new THREE.Vector3();
        const wRing1 = new THREE.Vector3();
        const wRing2 = new THREE.Vector3();
        const wRing3 = new THREE.Vector3();
        const wPinky1 = new THREE.Vector3();
        const wPinky2 = new THREE.Vector3();
        const wPinky3 = new THREE.Vector3();
        const wThumb3 = new THREE.Vector3();
        const wWrist = new THREE.Vector3();
        const wIndex1 = new THREE.Vector3();
        const wIndex2 = new THREE.Vector3();
        const wIndex3 = new THREE.Vector3();

        rig.middle.proximal.getWorldPosition(wMid1);
        rig.middle.intermediate.getWorldPosition(wMid2);
        rig.middle.distal.getWorldPosition(wMid3);
        rig.ring.proximal.getWorldPosition(wRing1);
        rig.ring.intermediate.getWorldPosition(wRing2);
        rig.ring.distal.getWorldPosition(wRing3);
        rig.pinky.proximal.getWorldPosition(wPinky1);
        rig.pinky.intermediate.getWorldPosition(wPinky2);
        rig.pinky.distal.getWorldPosition(wPinky3);
        rig.thumb.distal.getWorldPosition(wThumb3);
        rig.wrist.getWorldPosition(wWrist);
        rig.index.proximal.getWorldPosition(wIndex1);
        rig.index.intermediate.getWorldPosition(wIndex2);
        rig.index.distal.getWorldPosition(wIndex3);

        const wMidTip = wMid3.clone().addScaledVector(new THREE.Vector3().subVectors(wMid3, wMid2), 0.78);
        const wRingTip = wRing3.clone().addScaledVector(new THREE.Vector3().subVectors(wRing3, wRing2), 0.74);
        const wPinkyTip = wPinky3.clone().addScaledVector(new THREE.Vector3().subVectors(wPinky3, wPinky2), 0.72);
        const wIndexTip = wIndex3.clone().addScaledVector(new THREE.Vector3().subVectors(wIndex3, wIndex2), 0.78);

        const wThumbTip = new THREE.Vector3(0, 0.022, 0)
          .applyQuaternion(rig.thumb.distal.getWorldQuaternion(new THREE.Quaternion()))
          .add(wThumb3);

        const palmOut = new THREE.Vector3()
          .crossVectors(
            new THREE.Vector3().subVectors(wIndex1, wPinky1),
            new THREE.Vector3().subVectors(wMid2, wWrist)
          )
          .normalize();
        if (palmOut.z < 0) palmOut.negate();
        const dorsalOut = palmOut.clone().negate();

        const middleCradle = wMid2.clone().lerp(wMid3, 0.65);
        // Active bead nestled cleanly on the radial-palmar support with full skin-surface + bead-radius clearance
        const apexPoint = middleCradle
          .clone()
          .lerp(wThumbTip, 0.50)
          .addScaledVector(palmOut, 0.112)
          .add(new THREE.Vector3(0.044, -0.014, 0));
        const backCradle = wMid2
          .clone()
          .addScaledVector(dorsalOut, 0.175)
          .add(new THREE.Vector3(0, 0.125, 0));

        const palmCenter = wIndex1.clone().lerp(wPinky1, 0.5).lerp(wWrist, 0.45);
        const cuffCenter = wWrist.clone().add(new THREE.Vector3(0, -0.20, 0));
        const sphereObstacles = [
          { center: palmCenter, minRadius: 0.30 },
          { center: wWrist, minRadius: 0.38 },
          { center: cuffCenter, minRadius: 0.43 },
        ];
        const middleCapsules: CapsuleObstacle[] = [
          { a: wMid1, b: wMid2, minRadius: 0.148 },
          { a: wMid2, b: wMid3, minRadius: 0.142 },
          { a: wMid3, b: wMidTip, minRadius: 0.132 },
        ];
        const allCapsules: CapsuleObstacle[] = [
          ...middleCapsules,
          { a: wIndex1, b: wIndex2, minRadius: 0.145 },
          { a: wIndex2, b: wIndexTip, minRadius: 0.13 },
          { a: wRing1, b: wRing2, minRadius: 0.14 },
          { a: wRing2, b: wRingTip, minRadius: 0.125 },
          { a: wPinky1, b: wPinky2, minRadius: 0.13 },
          { a: wPinky2, b: wPinkyTip, minRadius: 0.118 },
        ];

        const frontUpper = apexPoint.clone().add(
          usePhotorealisticProfile
            ? new THREE.Vector3(-0.08, -0.22, 0.23)
            : new THREE.Vector3(-0.04, -0.25, 0.26)
        );
        const archTopFront = apexPoint.clone().lerp(frontUpper, 0.48).addScaledVector(palmOut, 0.055);
        const frontMid = usePhotorealisticProfile
          ? new THREE.Vector3(apexPoint.x - 0.14, apexPoint.y - 0.54, apexPoint.z + 0.25)
          : new THREE.Vector3(apexPoint.x - 0.22, apexPoint.y - 0.64, 0.17);
        const frontLower = usePhotorealisticProfile
          ? new THREE.Vector3(apexPoint.x - 0.04, apexPoint.y - 0.90, apexPoint.z + 0.12)
          : new THREE.Vector3(apexPoint.x - 0.16, apexPoint.y - 1.02, 0.05);
        const sumeruAnchor = usePhotorealisticProfile
          ? new THREE.Vector3(apexPoint.x + 0.12, apexPoint.y - 1.03, apexPoint.z + 0.03)
          : new THREE.Vector3(apexPoint.x + 0.02, apexPoint.y - 1.14, -0.02);
        const backLower = usePhotorealisticProfile
          ? new THREE.Vector3(apexPoint.x + 0.26, apexPoint.y - 0.88, apexPoint.z - 0.08)
          : new THREE.Vector3(apexPoint.x + 0.20, apexPoint.y - 0.98, -0.14);
        const backMid = usePhotorealisticProfile
          ? new THREE.Vector3(apexPoint.x + 0.26, apexPoint.y - 0.52, apexPoint.z - 0.16)
          : new THREE.Vector3(apexPoint.x + 0.24, apexPoint.y - 0.60, -0.20);
        const backUpper = wMid2
          .clone()
          .addScaledVector(dorsalOut, 0.185)
          .add(new THREE.Vector3(0.06, -0.22, -0.07));
        const archTopBack = backCradle.clone().lerp(apexPoint, 0.48).add(new THREE.Vector3(0, 0.04, 0));

        enforceClearance(apexPoint, sphereObstacles, middleCapsules, palmOut);
        enforceClearance(archTopFront, sphereObstacles, allCapsules, palmOut);
        enforceClearance(frontUpper, sphereObstacles, allCapsules, palmOut);
        enforceClearance(frontMid, sphereObstacles, allCapsules, palmOut);
        enforceClearance(frontLower, sphereObstacles, allCapsules, palmOut);
        enforceClearance(sumeruAnchor, sphereObstacles, allCapsules, palmOut);
        enforceClearance(backLower, sphereObstacles, allCapsules, dorsalOut);
        enforceClearance(backMid, sphereObstacles, allCapsules, dorsalOut);
        enforceClearance(backUpper, sphereObstacles, allCapsules, dorsalOut);
        enforceClearance(archTopBack, sphereObstacles, middleCapsules, new THREE.Vector3(0, 1, 0));

        malaCurve = new THREE.CatmullRomCurve3(
          [
            apexPoint,
            archTopFront,
            frontUpper,
            frontMid,
            frontLower,
            sumeruAnchor,
            backLower,
            backMid,
            backUpper,
            backCradle,
            archTopBack,
          ],
          true,
          'centripetal',
          0.45
        );

        // Compute physically non-overlapping bead radius directly from actual curve arc length
        const curveLen = malaCurve.getLength();
        const beadRadius = Math.max(
          0.021,
          Math.min(0.032, (curveLen * 0.87) / ((TOTAL_MALA_BEADS + 1.5) * 2 * 0.85))
        );

        // Braided cotton prayer cord (`Poly Haven CC0 cotton_jersey` weave when photorealistic)
        let cordMat: THREE.MeshStandardMaterial;
        if (usePhotorealisticProfile && assetSelection.cordTextureUrls) {
          const cordCol = track(texLoader.load(assetSelection.cordTextureUrls.color));
          const cordNor = track(texLoader.load(assetSelection.cordTextureUrls.normal));
          const cordRgh = track(texLoader.load(assetSelection.cordTextureUrls.roughness));
          cordCol.colorSpace = THREE.SRGBColorSpace;
          for (const t of [cordCol, cordNor, cordRgh]) {
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(48, 2);
          }
          cordMat = track(
            new THREE.MeshStandardMaterial({
              color: '#d9c5aa',
              map: cordCol,
              normalMap: cordNor,
              roughnessMap: cordRgh,
              roughness: 1.0,
              metalness: 0.0,
            })
          );
        } else {
          const cordTex = track(createBraidedCordTexture());
          cordMat = track(
            new THREE.MeshStandardMaterial({
              color: '#e5d4be',
              map: cordTex,
              roughness: 0.92,
              metalness: 0.0,
            })
          );
        }
        const cordGeo = track(new THREE.TubeGeometry(malaCurve, 220, 0.0085, 8, true));
        const cordMesh = new THREE.Mesh(cordGeo, cordMat);
        cordMesh.castShadow = true;
        cordMesh.frustumCulled = false;
        malaGroup.add(cordMesh);

        // 108 Sculpted 5-mukhi botanical Rudraksha seeds (`rudraksha-five-mukhi.glb` or procedural fallback)
        let beadGeo: THREE.BufferGeometry | null = null;
        let beadMat: THREE.MeshStandardMaterial | null = null;
        let sumeruGeo: THREE.BufferGeometry | null = null;
        let sumeruMat: THREE.MeshStandardMaterial | null = null;

        if (usePhotorealisticProfile && assetSelection.rudrakshaUrl) {
          try {
            const rudraGltf =
              preloadedRudraGltf ?? (await loader.loadAsync(assetSelection.rudrakshaUrl));
            if (disposed) return;
            let loadedRudra: THREE.Mesh | null = null;
            rudraGltf.scene.traverse((child) => {
              if (child instanceof THREE.Mesh && !loadedRudra) loadedRudra = child;
            });
            if (loadedRudra) {
              const rMesh = loadedRudra as THREE.Mesh;
              const srcGeo = rMesh.geometry.clone();
              // Align flattened polar drill axis (glTF Z) to +Y cord tangent direction
              srcGeo.rotateX(Math.PI / 2);
              const visualScale = beadRadius * 1.16;
              srcGeo.scale(visualScale, visualScale, visualScale);
              beadGeo = track(srcGeo);

              const srcSumeruGeo = rMesh.geometry.clone();
              srcSumeruGeo.rotateX(Math.PI / 2);
              srcSumeruGeo.scale(visualScale * 1.42, visualScale * 1.72, visualScale * 1.42);
              sumeruGeo = track(srcSumeruGeo);

              const rMat =
                rMesh.material instanceof THREE.MeshStandardMaterial ? rMesh.material : null;
              if (rMat) {
                beadMat = track(
                  new THREE.MeshStandardMaterial({
                    color: '#ffffff',
                    map: rMat.map ?? null,
                    normalMap: rMat.normalMap ?? null,
                    normalScale: new THREE.Vector2(1.2, 1.2),
                    roughnessMap: rMat.roughnessMap ?? null,
                    roughness: 0.84,
                    aoMap: rMat.aoMap ?? null,
                    aoMapIntensity: 0.45,
                    emissive: new THREE.Color('#3a1a0a'),
                    emissiveIntensity: 0.14,
                    metalness: 0.0,
                  })
                );
                sumeruMat = track(beadMat.clone());
                sumeruMat.color.set('#ffe4c8');
              }
            }
          } catch {
            // Fall through cleanly to procedural Rudraksha backup
          }
        }

        if (!beadGeo || !beadMat || !sumeruGeo || !sumeruMat) {
          const rudraPbr = createRudrakshaPbrTextures(quality.rudraTexSize);
          track(rudraPbr.colorMap);
          track(rudraPbr.normalMap);
          track(rudraPbr.roughnessMap);
          track(rudraPbr.aoMap);

          beadGeo = track(
            createSculptedRudrakshaGeometry(beadRadius, quality.beadSegW, quality.beadSegH)
          );
          beadMat = track(
            new THREE.MeshStandardMaterial({
              color: '#ffffff',
              map: rudraPbr.colorMap,
              normalMap: rudraPbr.normalMap,
              normalScale: new THREE.Vector2(1.35, 1.35),
              roughnessMap: rudraPbr.roughnessMap,
              roughness: 1.0,
              aoMap: rudraPbr.aoMap,
              aoMapIntensity: 0.65,
              metalness: 0.0,
            })
          );
          sumeruGeo = track(
            createSculptedRudrakshaGeometry(beadRadius * 1.42, quality.beadSegW, quality.beadSegH)
          );
          sumeruGeo.scale(1, 1.26, 1);
          sumeruMat = track(
            new THREE.MeshStandardMaterial({
              color: '#f2d9c2',
              map: rudraPbr.colorMap,
              normalMap: rudraPbr.normalMap,
              normalScale: new THREE.Vector2(1.35, 1.35),
              roughnessMap: rudraPbr.roughnessMap,
              aoMap: rudraPbr.aoMap,
              aoMapIntensity: 0.65,
              roughness: 0.95,
              metalness: 0.0,
            })
          );
        }

        const inst = new THREE.InstancedMesh(beadGeo, beadMat, TOTAL_MALA_BEADS);
        inst.castShadow = true;
        inst.receiveShadow = true;
        inst.frustumCulled = false;
        malaGroup.add(inst);
        beadInstances = inst;

        // Larger carved Guru (Sumēru) Rudraksha bead + collar + braided cotton tassel
        const guru = new THREE.Group();
        const sumeruBead = new THREE.Mesh(sumeruGeo, sumeruMat);
        sumeruBead.castShadow = true;
        sumeruBead.frustumCulled = false;
        guru.add(sumeruBead);

        const collarGeo = track(new THREE.CylinderGeometry(0.018, 0.024, 0.030, 14));
        const collarMat = track(
          new THREE.MeshStandardMaterial({
            color: '#c29855',
            roughness: 0.55,
            metalness: 0.22,
          })
        );
        const collar = new THREE.Mesh(collarGeo, collarMat);
        collar.position.y = -(beadRadius * 1.65);
        collar.frustumCulled = false;
        guru.add(collar);

        const tasselGeo = track(new THREE.CylinderGeometry(0.018, 0.042, 0.16, 16, 1, false));
        const tasselMat = track(
          new THREE.MeshStandardMaterial({
            color: '#9e3126',
            roughness: 0.90,
            metalness: 0.0,
          })
        );
        const tassel = new THREE.Mesh(tasselGeo, tasselMat);
        tassel.position.y = -(beadRadius * 1.65 + 0.085);
        tassel.castShadow = true;
        tassel.frustumCulled = false;
        guru.add(tassel);

        malaGroup.add(guru);
        sumeruGroup = guru;

        // Apply optional read-only macro camera presets cleanly anchored to anatomy & beads
        if (cameraViewMode === 'front-34') {
          camera.position.set(0.75, -0.10, 4.35);
          camera.lookAt(-0.04, -0.24, 0.0);
        } else if (cameraViewMode === 'closeup-hand') {
          camera.position.set(0.08, 0.15, 2.35);
          camera.lookAt(0.0, 0.05, 0.0);
        } else if (cameraViewMode === 'closeup-palm') {
          camera.position.copy(palmCenter).add(new THREE.Vector3(0.38, -0.12, 1.35));
          camera.lookAt(palmCenter);
        } else if (cameraViewMode === 'closeup-nails') {
          // Dorsal-radial angle inspecting index/middle fingernail plates and cuticle transition
          const dorsalOffset = usePhotorealisticProfile
            ? new THREE.Vector3(-0.36, 0.18, -0.88)
            : new THREE.Vector3(-0.78, 0.36, -0.62);
          camera.position.copy(wIndex3).add(dorsalOffset);
          camera.lookAt(wIndex3.clone().lerp(wIndexTip, 0.45));
        } else if (cameraViewMode === 'closeup-pinch') {
          camera.position.copy(apexPoint).add(new THREE.Vector3(0.32, 0.08, 1.05));
          camera.lookAt(apexPoint);
        } else if (cameraViewMode === 'closeup-beads') {
          const samplePt = malaCurve.getPointAt(0.28);
          camera.position.copy(samplePt).add(new THREE.Vector3(0.18, 0.04, 0.56));
          camera.lookAt(samplePt);
        } else if (cameraViewMode === 'full-mala') {
          camera.position.set(0.12, -0.34, 5.15);
          camera.lookAt(-0.04, -0.34, 0.0);
        }

        stageGroup.visible = true;
        renderSceneAtState(16);
        onSceneReadyRef.current?.();
        wakeRender();
    };

    if (assetSelection.profile === 'photorealistic') {
      Promise.all([
        loader.loadAsync(assetSelection.handUrl),
        assetSelection.rudrakshaUrl
          ? loader.loadAsync(assetSelection.rudrakshaUrl).catch(() => null)
          : Promise.resolve(null),
      ])
        .then(([handGltf, rudraGltf]) => {
          if (disposed) return;
          void buildMalaAndStart(handGltf.scene, true, rudraGltf);
        })
        .catch(() => {
          if (disposed) return;
          canvas.setAttribute('data-asset-profile', 'legacy');
          loader.load(
            '/models/anatomical-hand.glb',
            (fallbackGltf) => {
              void buildMalaAndStart(fallbackGltf.scene, false, null);
            },
            undefined,
            () => {
              if (!disposed) onFallbackRef.current();
            }
          );
        });
    } else {
      loader.load(
        assetSelection.handUrl,
        (gltf) => {
          void buildMalaAndStart(gltf.scene, false, null);
        },
        undefined,
        () => {
          if (!disposed) onFallbackRef.current();
        }
      );
    }

    const updateSize = () => {
      const width = Math.max(container.clientWidth, 200);
      const height = Math.max(container.clientHeight, 220);
      renderer?.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    updateSize();

    const renderSceneAtState = (dtMs: number) => {
      if (animProgressRef.current < 1) {
        if (prefersReducedMotion) {
          animProgressRef.current = 1;
        } else {
          // Smooth 540 ms physical Japa pinch -> draw -> settle interaction
          animProgressRef.current = Math.min(1, animProgressRef.current + dtMs / 540);
        }
      }

      const p = animProgressRef.current;
      const approachPinch = p < 1 ? smoothstep(0.0, 0.24, p) * (1 - smoothstep(0.68, 0.96, p)) : 0;
      const drawDown = p < 1 ? smoothstep(0.18, 0.64, p) * (1 - smoothstep(0.70, 1.0, p)) : 0;
      const beadAdvance = p < 1 ? smoothstep(0.20, 0.74, p) : 1;

      if (handRig) {
        applyChainPose(
          handRig.thumb,
          [
            thumbProxRest[0] + approachPinch * 0.06,
            thumbProxRest[1] - drawDown * 0.05,
            thumbProxRest[2] + (approachPinch * 0.14 + drawDown * 0.10) * activeFlexSign,
          ],
          [0, 0, thumbInterRest[2] + (approachPinch * 0.12 + drawDown * 0.08) * activeFlexSign],
          [0, 0, thumbDistRest[2] + approachPinch * 0.14 * activeFlexSign],
          tempQuat,
          tempEuler
        );
        applyChainPose(
          handRig.middle,
          [midProxRest[0], 0, midProxRest[2] + approachPinch * 0.03 * activeFlexSign],
          [0, 0, midInterRest[2] + approachPinch * 0.04 * activeFlexSign],
          midDistRest,
          tempQuat,
          tempEuler
        );
      }

      if (cameraViewMode === 'default') {
        stageGroup.rotation.y += (pointerTiltRef.current.x * 0.075 - stageGroup.rotation.y) * 0.14;
        stageGroup.rotation.x += (-pointerTiltRef.current.y * 0.045 - stageGroup.rotation.x) * 0.14;
      }

      if (malaCurve && beadInstances && sumeruGroup) {
        let deltaStep = committedBeadRef.current - prevCommittedBeadRef.current;
        if (deltaStep < -TOTAL_MALA_BEADS / 2) deltaStep += TOTAL_MALA_BEADS;
        else if (deltaStep > TOTAL_MALA_BEADS / 2) deltaStep -= TOTAL_MALA_BEADS;
        const offset = prevCommittedBeadRef.current + deltaStep * beadAdvance;

        const apexBeadIndex =
          ((Math.round(committedBeadRef.current) % TOTAL_MALA_BEADS) + TOTAL_MALA_BEADS) %
          TOTAL_MALA_BEADS;
        const movingBeadIndex =
          ((Math.round(prevCommittedBeadRef.current) % TOTAL_MALA_BEADS) + TOTAL_MALA_BEADS) %
          TOTAL_MALA_BEADS;

        // Reserve ~1.8 slots centered at the hanging bottom apex (index 50) for Sumēru + tassel
        const sumeruGapStart = 50;
        const sumeruGapSize = 1.8;
        const totalSlots = TOTAL_MALA_BEADS + sumeruGapSize;
        for (let i = 0; i < TOTAL_MALA_BEADS; i += 1) {
          const baseSlot = i < sumeruGapStart ? i : i + sumeruGapSize;
          const rawT = (((baseSlot - offset) / totalSlots) % 1 + 1) % 1;
          malaCurve.getPointAt(rawT, tempPos);
          malaCurve.getTangentAt(rawT, tempTangent).normalize();
          tempBeadQuat.setFromUnitVectors(upVec, tempTangent);

          const extraRoll = i === movingBeadIndex && p < 1 ? drawDown * 0.90 : 0;
          rollQuat.setFromAxisAngle(rollAxisY, beadRolls[i] + extraRoll);
          tempBeadQuat.multiply(rollQuat);

          tempScale.copy(beadAspectScales[i]);
          if (i === apexBeadIndex) {
            tempScale.multiplyScalar(1.04);
          }

          tempMatrix.compose(tempPos, tempBeadQuat, tempScale);
          beadInstances.setMatrixAt(i, tempMatrix);
          beadInstances.setColorAt(i, beadColors[i]);
        }

        beadInstances.instanceMatrix.needsUpdate = true;
        if (beadInstances.instanceColor) {
          beadInstances.instanceColor.needsUpdate = true;
        }

        const sumeruT = (((sumeruGapStart - 0.1 + sumeruGapSize * 0.5 - offset) / totalSlots) % 1 + 1) % 1;
        malaCurve.getPointAt(sumeruT, tempPos);
        sumeruGroup.position.copy(tempPos);
        sumeruGroup.rotation.z = Math.sin(offset * 0.18) * 0.04 + drawDown * 0.04;
      }

      renderer?.render(scene, camera);
    };

    let prevTimestamp = performance.now();
    const tick = (now: number) => {
      rafId = null;
      if (disposed || !isVisible || !isTabVisible) return;

      const dtMs = Math.min(48, Math.max(4, now - prevTimestamp));
      prevTimestamp = now;
      renderSceneAtState(dtMs);

      const animActive = animProgressRef.current < 1;
      const tiltRemaining =
        cameraViewMode === 'default' &&
        (Math.abs(pointerTiltRef.current.x * 0.075 - stageGroup.rotation.y) > 0.001 ||
          Math.abs(-pointerTiltRef.current.y * 0.045 - stageGroup.rotation.x) > 0.001);

      if (animActive || tiltRemaining) {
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

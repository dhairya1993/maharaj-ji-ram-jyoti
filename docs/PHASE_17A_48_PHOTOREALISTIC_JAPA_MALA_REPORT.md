# Phase 17A.48 — Photorealistic Human Hand & Physically Realistic Japa Mala Report

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration` (local changes on top of `f229cae811e3539c8e8bcd82a28bd9ba90ed2525` — NOT committed, pushed, or deployed)  
**Honest Visual Fidelity Assessment:** **High-quality realistic 3D** *(not cinema/scanned Photorealistic 3D — see Section 10 for exact physical & asset limits)*  

---

## 1. Root Cause of the Previous Artificial Appearance

Inspection of the prior `components/mala-3d-canvas.tsx` (Phase 17A.43 baseline) identified four structural causes:
1. **Procedural Cylinder/Squircle Hand Mesh:** The palm (`createSculptedPalmGeometry`) was a procedural superellipse loft, and all five digits (`createSkinnedFinger`) were five separate cylinders attached adjacent to the palm top edge rather than a single continuous anatomical mesh with thumb-webbing and knuckle valleys.
2. **Mala Floating Outside the Hand:** `computeMalaBeadLayout()` generated a wide fixed oval (`1.02 × 1.56`) floating horizontally/vertically in front of a mostly flat-open hand rather than anchored to real middle-finger and thumb world coordinates.
3. **Double-Darkened Flat Bead Shading:** `InstancedMesh` multiplied a dark brown `instanceColor` (`#6f361b`–`#97532e`) over dark bead textures (`#5c2d15`–`#9b5a33`), collapsing the Rudraksha clefts into nearly black beads while an unnaturally rigid hoop rotation spun all beads uniformly like a wheel.
4. **Yellowed Specular / Cartoon Halo:** An artificial hovering torus ring (`activeHalo`) encircled the apex bead while thumb flexion twitched in open space.

---

## 2. WebGL vs Lightweight Mode Verification

- **Why the UI displays a `Lightweight` button:** In `components/mala-3d-experience.tsx`, `.mala-mode-toggle` shows `"Lightweight"` while **3D WebGL mode (`data-mala-mode="3d"`) is actively running** (offering a one-click switch to the SVG view), and shows `"3D Mala"` when in Lightweight mode.
- Therefore, the screenshot inspected at baseline WAS rendering the live Three.js `<canvas class="mala-3d-canvas">` WebGL scene, not the SVG fallback.
- Both modes were verified independently in headless Chromium at `http://localhost:3100`:
  - **3D Mode (`data-mala-mode="3d"`):** Loads `/models/webxr-right-hand.glb`, renders `canvas.mala-3d-canvas` (`338×310` desktop, `282×234` mobile), handles WebGL context loss via `Mala3dErrorBoundary` + `webglcontextlost` fallback.
  - **Lightweight Mode (`data-mala-mode="lightweight"`):** Toggling `"Lightweight"` removes the WebGL canvas, activates `<MalaLightweightFallback>` SVG (`308×310`), and preserves 108-bead counting and accessible controls.

---

## 3. Human Hand Asset Source & Verified License

- **Bundled Asset:** `public/models/webxr-right-hand.glb` (`94,004` bytes, glTF 2.0 binary).
- **Origin Package:** `@webxr-input-profiles/assets@1.0.20` (`dist/profiles/generic-hand/right.glb`), Immersive Web Working Group (`immersive-web/webxr-input-profiles`).
- **Verified License:** **MIT License** (`Copyright (c) 2019 Amazon`), extracted from the npm package and preserved locally at `public/models/LICENSE.txt` and documented in `docs/IMAGE_LICENSES.md`.
- **Geometry & Rig:** Single continuous anatomical right-hand mesh (`r_handMeshNode`, `1,360` vertices, `2,314` triangles, non-overlapping `[0,1]×[0,1]` `TEXCOORD_0` UVs, and `25` WebXR anatomical joints across wrist, metacarpals, proximal/intermediate/distal phalanges, and tips).
- **Other Evaluated Candidates:**
  - `emmalieker/anatomical-hand-model`: Rejected — `CC BY-NC 4.0` (NonCommercial license restriction) and `20.5 MB` binary weight.
  - `PabloMesquida/the-hand`: Rejected — repository omits an explicit root `LICENSE` file for its custom rig/scripts/export despite deriving base geometry from Blender Studio's CC0 Human Base Meshes; Blender (`blender` CLI) is also absent in this workspace to re-export raw CC0 `.blend` files directly.

---

## 4. PBR Skin & Nail Materials (`lib/hand-pbr.ts`)

Because the MIT WebXR `right.glb` ships with a grey untextured Lambert placeholder (`textures: 0`), `lib/hand-pbr.ts` generates a paired **`512 × 512`** PBR map suite via geometry-guided UV triangle rasterization (`createUvGuidedHandPbrTextures`) + 2-pass UV bleed dilation:
- **Albedo (`colorMap`, `SRGBColorSpace`):** Warm medium South Asian natural skin tone (`#d8a688` dorsal hand softening to `#e6baa2` palmar skin/thenar pad and subtle warm fingertip rose flush), anatomical joint crease bands, palmar lines, and multi-scale dermal pore grain.
- **Tangent-Space Normal (`normalMap` via Sobel height filter):** Raised skin grain, recessed interphalangeal joint folds, palmar crease grooves, and periungual cuticle ridges (`normalScale: 0.85`).
- **Roughness (`roughnessMap`):** Matte human skin variation (`0.65–0.76`) vs distinct smoother **anatomical fingernails** (`roughness ~0.26`) baked onto dorsal distal phalanges with pale pinkish nail bed, soft lunula crescent, and cream free tip edge.
- **Ambient Occlusion (`aoMap`):** Joint crease and nail-fold occlusion (`aoMapIntensity: 0.72`).
- **Mesh Smoothing & Cuff:** `weldSeamNormals` averages coincident normals across UV split seams, paired with `MeshPhysicalMaterial` (`sheen: 0.32`, `metalness: 0.0`, `ACESFilmicToneMapping`), and a soft woven cream khadi wrist cuff positioned directly on the measured wrist rim (`[0.0396, 0.097, 0.0102]`).

---

## 5. Authentic Japa Posture & 108-Bead Rudraksha Mala

- **Forward-Kinematic Rigging (`reparentWebXrHandHierarchy`):** Converts the 25 flat sibling WebXR joints into parented FK bone chains using Three.js `.attach()` (preserving rest bind transforms) so rotating any joint curls downstream phalanges cleanly with zero mesh tearing.
- **Traditional *Tarjanī / Japa Mudrā* Posture:**
  - **Index (*Tarjanī*):** Gently extended clear above the Mala, never touching the beads.
  - **Middle (*Madhyamā*):** Softly curved to form the palmar support cradle for the upper Mala apex.
  - **Ring & Little Fingers:** Curled naturally inward beneath the falling inner strand.
  - **Thumb (*Aṅguṣṭha*):** Opposed across the palm (`[-0.80, -0.20, 0.60]` metacarpal, `-0.20` proximal, `-0.25` distal) directly against the active Rudraksha bead resting on `middle-finger-phalanx-intermediate`.
- **Bone-Anchored Mala Curve (`CatmullRomCurve3` + `enforceLandmarkClearance`):** Loop apex and hanging gravity drape are built directly from posed world bone coordinates with capsule clearance margins around palm, ring, pinky, and wrist (`0` skin-bead intersection).
- **108 5-Mukhi Rudraksha Beads + Sumēru:**
  - `createSculptedRudrakshaGeometry(0.058)` (`28×20` segments with 5 deep longitudinal mukhi lobes, organic tubercle roughness, and flattened drill poles) rendered in a single `InstancedMesh(..., 108)`.
  - `512 × 512` Rudraksha PBR maps (`colorMap`, `normalMap`, `roughnessMap`) with warm bright instance tint variation (`±8–17%` non-uniform bead sizes and `2.17 rad` per-bead axial twists) so adjacent seeds show distinct clefts and natural chestnut wood grain.
  - Larger carved **Sumēru** Guru bead (`0.082` scaled `1.24×` vertically) with matte brass/thread collar and maroon cotton tassel hanging along the braided `TubeGeometry` cord (`radius 0.0115`).

---

## 6. Physical Bead Rotation Animation & Counting Integrity

- **520 ms Deterministic Bead Cycle (`components/mala-3d-canvas.tsx`):**
  1. **Approach & Pinch (`0 → 24%`):** Thumb metacarpal, proximal, and distal joints close gently toward `middle-finger-phalanx-intermediate` while the middle finger cushions subtly (`~0.035–0.045 rad`).
  2. **Draw & Bead Roll (`20% → 74%`):** Thumb draws downward along the inner strand while `offset` advances smoothly by `1` bead (`smoothstep`) and the pinched bead performs an axial roll (`+0.85 rad`).
  3. **Release & Settle (`72% → 100%`):** Thumb releases upward to rest cleanly above the next counting bead.
- **Devotional State Isolation (Preserved 100%):** Animation frames never invoke `onChantTap`, write `localStorage`, or alter counts. Existing 108-bead loop logic, `1 Mala = 1 Digital Diya`, `DEFAULT_TAP_COOLDOWN_MS`, guest `localStorage`, cloud sync, and reduced-motion rules remain untouched.

---

## 7. Lighting, Camera & Visual QA Results

- **Lighting:** Procedural neutral morning daylight PMREM environment (`createDaylightStudioEnvironment`), `HemisphereLight` (`#fcfbfa`/`#e2ded8`), soft shadow-casting key `DirectionalLight` (`1024×1024` `PCFSoftShadowMap`, `radius: 5.5`), sky fill (`#eef4fa`), and rear rim (`#faf8f4`) over a `0.055`-opacity `ShadowMaterial` backdrop.
- **Desktop (`1280×800`) QA (`http://localhost:3100`):** **`PASS`**
  - Initial `data-mala-mode="3d"` (`canvas.mala-3d-canvas` `338×310`), `/models/webxr-right-hand.glb` loaded `200 OK`, `0` HTTP `>= 400` errors, `0` console errors.
  - Visual check (`step_20_shot_1.png`) confirmed full raised index finger within frame, natural palm/finger anatomy, thumb pinching the top textured brown Rudraksha bead on the middle finger, and gravity-draped strand.
  - Tap increment verified (`Current Bead: 14/108 -> 16/108`, then `17/108 -> 18/108` after tuning).
- **Lightweight Mode Toggle QA (`1280×800`):** **`PASS`**
  - Toggling `"Lightweight"` rendered `.mala-svg-fallback` (`308×310`) with `data-mala-mode="lightweight"`, removed `canvas.mala-3d-canvas`, incremented on tap (`16/108 -> 17/108`), and toggled cleanly back to `"3D Mala"`.
- **Mobile (`375×812`) QA:** **`PASS`**
  - Visual check (`step_22_shot_1.png`) confirmed `data-mala-mode="3d"` (`282×234` canvas), zero clipping (`horizontalScrollDeltaX: 0`, document width `360 <= 375`), `0` console errors.

*(Evidence screenshots saved in conversation artifact `browser_sandbox` under `d8fe6735-e72b-4c0e-aa4a-c699db4477b3/browser_sandbox/screenshots/step_20_shot_1.png`, `step_22_shot_1.png`, and `step_6_shot_1.png`.)*

---

## 8. Performance Observations

- **Bundled 3D Payload:** `public/models/webxr-right-hand.glb` is `94 KB` (under `0.1 MB`).
- **Low Draw Call Count:** Single `InstancedMesh` draws all `108` Rudraksha beads in `1` draw call (~`6` draw calls total across hand mesh, wrist cuff, cord, beads, Sumēru, and backdrop).
- **On-Demand Render Loop:** `requestAnimationFrame` automatically sleeps when idle (`animProgress >= 1`), scrolled off-screen (`IntersectionObserver`), or tab-hidden (`visibilitychange`), with full GPU disposal on unmount and `webglcontextlost` fallback.

---

## 9. Automated Test, Typecheck, Lint & Build Results

Run after final code edit:
- `npm test` (`node --test tests/*.test.mjs`): **`PASS`** — **130 / 130** passed (`0` failed, `0` skipped), including 4 new tests in `tests/phase-17a-48-realistic-mala.test.mjs`.
- `npm run typecheck` (`tsc --noEmit`): **`PASS`** — `0` errors.
- `npm run lint` (`eslint .`): **`PASS`** — `0` errors (`7` pre-existing `react-hooks/set-state-in-effect` warnings in unrelated Phase 4/6/7/9 components).
- `npm run build` (`next build` Next.js 16.5.1 Turbopack): **`PASS`** — `Compiled successfully in 681ms`, all `6/6` routes built cleanly.

---

## 10. Known Limitations & Blender Upgrade Path

1. **Honest Quality Tier:** Using the `2,314`-triangle MIT WebXR right-hand mesh with procedural `512×512` UV-baked PBR maps reaches **High-quality realistic 3D**, rather than full cinema/photoscanned **Photorealistic 3D**. Close-up inspection of curled knuckles shows subtle polyhedral facet limits inherent to a `1,360`-vertex real-time XR base mesh and synthetic dermal grain rather than 2K real skin photogrammetry + subsurface scattering thickness maps.
2. **Blender Production Path for True Photorealism:** Achieving studio-grade photorealism requires a dedicated **15k–35k-triangle subdivided Blender sculpt** exported from Blender Studio's CC0 *Human Base Meshes* (with custom right-hand armature, genuine baked **2K skin albedo + photogrammetry pores + subsurface radius mask + hand-painted nail/cuticle maps**), authored inside Blender (unavailable locally on this build host) and exported as a Draco-compressed `.glb` (`~0.8–1.5 MB`).
3. **Physical `headless` Hardware Constraints Not Tested:** Physical mid-range Android / iPhone GPU thermal throttling and real-device WebGL driver quirks were **NOT TESTED** in this headless Chromium localhost run (verified up to `375×812` mobile viewport responsiveness, `1024×1024` shadow caps, and `<= 2` DPR clamping).

---

## 11. Summary Matrix

| Area | Status | Notes |
| --- | --- | --- |
| Current WebGL vs Lightweight Root Cause | **`PASS`** | Confirmed WebGL was active (`"Lightweight"` toggles away from 3D) |
| Verified Licensed Hand Asset (`webxr-right-hand.glb`) | **`PASS`** | `94 KB`, `MIT License` verified & bundled locally |
| PBR Skin, Nail & 5-Mukhi Rudraksha Materials | **`PASS`** | Paired `512×512` Albedo, Normal, Roughness, AO maps |
| Authentic Japa Posture & 520ms Bead Pinch Cycle | **`PASS`** | Bone-anchored loop + capsule clearance + FK thumb sweep |
| Desktop (`1280×800`) & Mobile (`375×812`) Visual QA | **`PASS`** | Zero overflow, `200 OK` GLB, `0` console errors |
| Devotional Counting & Fallback Preservation | **`PASS`** | `108` beads, `1` Jaap/tap, `MalaLightweightFallback` intact |
| Automated Tests / Typecheck / Lint / Build | **`PASS`** | `130/130` tests, `0` TS/ESLint errors, clean `next build` |
| Physical Mobile Device Hardware QA | **`NOT TESTED`** | Verified via headless Chromium `375×812` viewport only |
| Cinema Photogrammetry Photorealism | **`PARTIAL / DOCUMENTED`** | Achieved **High-quality realistic 3D**; Blender CC0 2K workflow documented |

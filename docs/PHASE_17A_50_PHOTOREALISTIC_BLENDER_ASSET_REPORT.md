# PHASE 17A.50 — PHOTOREALISTIC BLENDER HAND & RUDRAKSHA REFINEMENT REPORT

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration`  
**Latest Committed Baseline:** `f229cae811e3539c8e8bcd82a28bd9ba90ed2525`  
**Authorization Scope:** Local analysis, Blender script/project authoring, safe local refinement, automated verification, localhost visual inspection, and documentation only (zero Git commits/pushes, zero Vercel/Supabase/Production changes, zero paid assets or software).

---

## 1. Original Asset Limitations & Preserved File Baseline

### A. Preserved Phase 17A.49 Working Tree Hashes (Pre-Phase 17A.50 Audit)
All prior Phase 17A.49 uncommitted work and legacy models were preserved intact without reset, revert, or overwrite:

| File | Size (Bytes) | SHA-256 |
| :--- | :--- | :--- |
| `public/models/anatomical-hand.glb` | `506,476` | `D1705EC1317516E79DEB5C5CE4EF34E69BF6315BBA9025E8A7374FBD0C745F47` |
| `public/models/ANATOMICAL_HAND_LICENSE.txt` | `705` | `899D668A6ED421C4DBA0B85B11B9773386BE3543644F7670A9030140BD430B24` |
| `public/models/webxr-right-hand.glb` | `94,004` | `291790C14F7F88A7F9BD35330C47392ED8E8D395AE6728F4BB7089F1BC1F2B96` |
| `lib/hand-pbr.ts` | `37,129` | `477D44D9373C1CE1DFB8FD71B5A53A63CB776F18D12B41A184FEA6BCBB543693` |
| `components/mala-3d-canvas.tsx` (baseline) | `30,947` | `25327E00C61120F150A01C40AE8F5C6C1812718A446523FBB468029334546AEA` |
| `components/mala-3d-experience.tsx` | `15,294` | `5FF00A084BFC7F01D374210CCD942634437A149B0A648BE3A5B9A2FB4F5223A3` |
| `docs/PHASE_17A_49_ULTRA_REALISTIC_HAND_RUDRAKSHA_REPORT.md` | `11,784` | `ACF9335C7D7D28874E60499938E9687E34E7C2F0A5CD79E965F9D4AEC3C1CAB0` |
| `docs/IMAGE_LICENSES.md` | `4,726` | `36D33EBCD9043D64318ADB08ED69AB59316C16CFDEB83C8EBFE6B738B9A53498` |
| `tests/phase-17a-48-realistic-mala.test.mjs` | `2,981` | `FA8E86AE1E31837B22B957A13ED24B32E64F15701D73E028044028571DF95C05` |
| `tests/phase-17a-49-ultra-realistic-hand.test.mjs` | `2,551` | `9454A96ADC02AA446CACDD6F260D90CDFA178DDEFC07DB7739F788D8E1340A38` |

### B. Architectural Limitations Identified in Existing Assets
1. **`public/models/webxr-right-hand.glb` (`2,314` tris, `1,360` verts, `0` textures):** Too low-poly for realistic human anatomy.
2. **`public/models/anatomical-hand.glb` (`12,728` base tris / `50,912` desktop Phong-tessellated tris, `CC0` MakeHuman/MPFB base):** Good bone hierarchy (`16` bones) and finger proportions, but lacks:
   - Sculpted high-frequency anatomical surface folds (deep thenar/hypothenar/palmar creases, sculpted nail beds and cuticles, draped folded fabric forearm transition instead of a cylindrical cuff mesh).
   - Real photogrammetry-scanned human skin textures and subsurface scattering thickness maps (procedural dermal canvas synthesis cannot match real pores, micro-veins, and optical subsurface bounce).
3. **Phase 17A.49 Bead Curve Contact Defect:** `enforceClearance` checked only discrete point spheres at `wMid2`/`wMid3`, leaving spline chords between `apexPoint -> frontUpper` too close to the middle finger dorsal/outer phalanx capsule (`step_47_shot_1.png` / `step_57_shot_1.png`).

---

## 2. Local Tooling & Blender Availability Audit

| Tool / Runtime | Status | Observed Details |
| :--- | :--- | :--- |
| **Blender (`blender.exe`)** | **BLOCKED (Not Installed)** | Not found in `PATH`, `C:\Program Files\Blender Foundation`, `C:\Program Files (x86)\Blender Foundation`, `%LOCALAPPDATA%\Programs\Blender Foundation`, `scoop`, `WindowsApps`, or Start Menu. |
| **Blender Python API (`bpy`)** | **BLOCKED (Not Installed)** | `python 3.13.7` reports available scientific packages `['PIL', 'numpy']` only; `bpy`, `scipy`, `trimesh`, `open3d` absent. |
| **ImageMagick / GIMP / `gltf-transform`** | **Not Found** | Not installed locally. |
| **Node.js / npm / TypeScript / Three.js / FFmpeg** | **Available** | `node.exe`, `npm`, `npx`, `three ^0.188.0`, `@types/three ^0.188.0`, `C:\ffmpeg\bin\ffmpeg.exe`, `winget` present. |

**Safe Alternative Strategy Executed:**
Because Blender sculpting and Cycles texture baking are **BLOCKED** until Blender 4.0+ is installed locally:
1. Authored the reproducible headless Blender Python pipeline under `assets/blender/build_maharaj_japa_assets.py` and `assets/blender/README.md` (preserving `hand_r -> {thumb,index,middle,ring,pinky}_01..03_r` weights and targeting `public/models/maharaj-japa-hand.glb`, `public/models/rudraksha-five-mukhi.glb`, `public/textures/hand/`, `public/textures/rudraksha/`).
2. Preserved `public/models/anatomical-hand.glb` as the active runtime asset (strictly following Phase 7: *"Do not replace the working Phase 17A.49 assets until the new exported models pass inspection"*).
3. Implemented non-Blender geometric, optical, and visual inspection fixes directly in `components/mala-3d-canvas.tsx`.

---

## 3. New Model Geometry & Sculpting Status

- **Blender Sculpting (`public/models/maharaj-japa-hand.glb`)**: **BLOCKED** (requires local Blender 4.0+ installation). Pipeline script written and validated statically via `tests/phase-17a-50-photorealistic-blender.test.mjs`.
- **Active Verified Runtime Mesh (`public/models/anatomical-hand.glb`, `CC0 1.0 Universal`)**:
  - **Mobile tier (`data-quality-tier="mobile"`):** `8,120` vertices, `12,728` triangles, `16` hierarchical bones (`hand_r -> {thumb,index,middle,ring,pinky}_01..03_r`).
  - **Desktop tier (`data-quality-tier="desktop"`):** `50,912` Phong-tessellated curved triangles via `subdivideSkinnedGeometryPhong` in `lib/hand-pbr.ts` with welded UV seam normals.

---

## 4. Skin Texture Provenance & Resolution

- **Active Maps (`lib/hand-pbr.ts` -> `createAnatomicalHandPbrTextures`):**
  - **Desktop:** `2048x2048` (`skinTexSize: 2048`) Albedo, Sobel Tangent Normal (`strength 1.55`), Roughness (`0.26` dorsal nail region vs `0.64–0.74` skin), AO, and UV-seam bleed dilation.
  - **Mobile:** `1024x1024` (`skinTexSize: 1024`, `strength 1.35`).
- **Provenance & Honest Limitations:**
  - Because Blender baking and genuine CC0 multi-channel skin photogrammetry maps are unavailable locally, skin textures remain procedurally synthesized in `lib/hand-pbr.ts` (zero additional synthetic noise added in Phase 17A.50).
  - Optical shading in `components/mala-3d-canvas.tsx` was refined cleanly using physically plausible `MeshPhysicalMaterial` values (`ior: 1.4`, `specularIntensity: 0.42`, `specularColor: '#ffe7dc'`, `sheen: 0.42`, `sheenRoughness: 0.64`, `sheenColor: '#eab49f'`, subtle shadow hemoglobin warmth `#3b150d` at `0.04` intensity) to minimize grey mannequin/clay shadows without altering dermal surface smoothness.
  - Real sculpted nailbeds/cuticle relief and photographic palm crease depth require either scanned CC0 multi-view hand textures or Blender Multires + Cycles baking.

---

## 5. Rudraksha Sculpting & Five-Mukhi Details

- **Blender Export (`public/models/rudraksha-five-mukhi.glb`)**: **BLOCKED** (authored inside `assets/blender/build_maharaj_japa_assets.py`; awaiting Blender installation).
- **Active Sculpted Botanical Seed (`createSculptedRudrakshaGeometry` + `createRudrakshaPbrTextures`):**
  - `108` counting beads rendered cleanly via one `InstancedMesh` (`TOTAL_MALA_BEADS = 108`) + larger carved Guru/Sumēru bead + metallic collar + crimson-saffron cotton tassel + braided cotton `TubeGeometry` cord (`createBraidedCordTexture`).
  - Five curved longitudinal `deepFissure` grooves with botanical micro-tubercles, pole drill seats, `1024x1024` (desktop) / `512x512` (mobile) Normal/Roughness/AO/Albedo maps, per-bead organic chestnut tonal variation, non-overlapping dynamic spacing (`curveLen`), and random axial seed rotation.
  - **Macro Verification (`step_72_shot_1.png`, `step_72_shot_2.png`):** Five-mukhi clefts, textured seed crown relief, organic tonal variation, Sumēru distinction, and braided cord weave are clearly visible up close.

---

## 6. Japa Mudra Anatomy

- **Pose (`components/mala-3d-canvas.tsx`):**
  - Index finger (`Tarjani`) held raised and cleanly clear of the Mala path.
  - Middle finger (`Madhyama`) naturally curved to support the top cradle.
  - Ring (`Anamika`) and pinky (`Kanishthika`) curled softly beneath the palm.
  - Thumb (`Angushtha`) opposed across the palm to gently pinch and advance the active bead.
  - Wrist transitions smoothly into a matte handloom off-white sleeve cuff (though still cylindrical mesh geometry rather than draped Blender cloth folds).

---

## 7. Bead Contact & Animation Resolution (`Middle-Finger Clearance Fix`)

- **Root Cause Fixed:** Replaced isolated sphere checks with continuous segment capsule projection (`closestPointOnSegment` + `enforceClearance` against `middleCapsules`, `allCapsules`, `sphereObstacles`) plus upper arch intermediate control points (`archTopFront` and `archTopBack`).
- **Observed Visual Fix (`step_72_shot_2.png` / `?malaView=closeup-pinch`):** The two descending beads that previously grazed the outer middle-finger contour in Phase 17A.49 now clear the middle finger surface cleanly along the entire upper arch and descending palmar strand, with zero beads floating awkwardly or passing through fingers.
- **Animation Timing (`540 ms`, within `450–650 ms`):** Smooth phased pinch approach, thumb draw, individual bead roll (`extraRoll`), curve advance, and thumb release without spinning the whole Mala like a wheel or counting Jaap from animation frames.

---

## 8. Visual Comparison Screenshots (`http://localhost:3100/`)

All screenshots were captured directly from the rebuilt production app on headless Chromium with `0` console errors, `0` page errors, `0` HTTP `>= 400` responses, and `/models/anatomical-hand.glb` returning `200 OK`:

| Required View | Query / Viewport | Screenshot File Path | Direct Observation |
| :--- | :--- | :--- | :--- |
| **Desktop Full Hand & Mala** | `/` (`1280x800`) | `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_65_shot_1.png` | Clean silhouette, index upright clear, 108-bead loop centered, zero card clipping. |
| **Front 3/4 View** | `?malaView=front-34` (`1280x800`) | `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_68_shot_1.png` | Clear thumb/middle pinch & braided strand visibility; sleeve cuff remains conical CG mesh. |
| **Palm Close-up** | `?malaView=closeup-palm` (`1280x800`) | `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_68_shot_2.png` | Smooth tonal blending without clay noise; palmar lines & pore relief remain soft CG texture rather than scanned real palm photo detail. |
| **Fingernail Close-up** | `?malaView=closeup-nails` (`1280x800`) | `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_68_shot_3.png` | Shows absence of physically sculpted 3D nail plate rims & cuticle lips in `anatomical-hand.glb` (would be sculpted in Blender). |
| **Rudraksha Five-Mukhi Macro** | `?malaView=closeup-beads` (`1280x800`) | `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_72_shot_1.png` | Deep 5-mukhi fissures, natural botanical variation, organic tubercles, and braided cord weave clearly legible. |
| **Thumb-Bead Pinch Close-up** | `?malaView=closeup-pinch` (`1280x800`) | `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_72_shot_2.png` | **Defect Fixed:** Descending Rudraksha beads and cord now cleanly clear the middle-finger contour with zero clipping or skin penetration. |
| **Full 108-Bead View** | `?malaView=full-mala` (`1280x800`) | `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_72_shot_3.png` | All `108` beads + Sumēru + tassel form a continuous, non-overlapping loop cleanly inside the stage. |
| **Mobile Responsive View** | `/` (`375x812`) | `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_76_shot_1.png` | `[data-quality-tier="mobile"]`; `html`/`body` width `360px <= 375px` (`0` overflow); canvas `282x234`; touch/click increments cleanly (`221 -> 222`). |

---

## 9. Performance & Resource Management Results

- **Desktop Tier (`data-quality-tier="desktop"`):** `50,912` subdivided hand tris + single `InstancedMesh` (`108` beads) + `2048x2048` hand maps + `1024x1024` Rudraksha maps; stage bounding box `338x310` px; on-demand `requestAnimationFrame` wakes only during `540 ms` interaction or pointer tilt (`document.hidden` & `IntersectionObserver` pause idle rendering).
- **Mobile Tier (`data-quality-tier="mobile"`):** Keeps `12,728` base hand tris and `1024x1024` hand / `512x512` Rudraksha maps, `maxDpr: 1.5`, `512x512` shadow map; stage bounding box `282x234` px; zero horizontal overflow on `375x812`.
- **WebGL Cleanup & Fallback:** Explicit disposal of all geometries/materials/textures/PMREM environment + `webglcontextlost` recovery to SVG fallback verified (`Mala3dErrorBoundary` + `"Lightweight"` toggle confirmed in browser: `+2` 3D taps `218 -> 220`, `+1` Lightweight tap `220 -> 221`, restored `"3D Mala"`).

---

## 10. Regression Tests & Build Status

Executed after all final code and script changes:

| Check | Result | Exact Details |
| :--- | :--- | :--- |
| `npm test` | **PASS** | `135 / 135` tests passed (`0` failed, `0` skipped, including new `tests/phase-17a-50-photorealistic-blender.test.mjs`) |
| `npm run typecheck` | **PASS** | `0` TypeScript errors |
| `npm run lint` | **PASS** | `0` errors (`7` pre-existing `react-hooks/set-state-in-effect` warnings in unmodified Phase 4–9 files only) |
| `npm run build` | **PASS** | `Compiled successfully in 23.5s`, `6 / 6` routes built cleanly |

---

## 11. Known Limitations

1. **Blender Unavailable Locally:** `blender.exe` and `bpy` are not installed on the Windows host; sculpting, cloth drapery, recessed nailbeds, and Cycles baking in `assets/blender/build_maharaj_japa_assets.py` could not execute in this session.
2. **Hand Photorealism Gap:** Comparing `step_68_shot_2.png` (`closeup-palm`), `step_68_shot_3.png` (`closeup-nails`), and `step_65_shot_1.png` (`default`) honestly against real photographic hands shows **Realistic 3D / High-quality realistic 3D**, NOT **Photorealistic 3D** (synthetic palm textures vs real skin photogrammetry/SSS thickness, unsculpted nailbed rims, cylindrical cuff vs folded cotton cloth).
3. **Physical Touch Hardware & Remote Cloud QA:** Tested via desktop/mobile viewports in headless Chromium local guest mode; physical mobile touchscreens and remote Vercel/Mumbai Supabase remain untouched and untested in Phase 17A.50.

---

## 12. Honest Visual Acceptance Verdict

| Workstream / Criterion | Verdict | Classification / Justification |
| :--- | :--- | :--- |
| **Phase 1 Audit, Preservation & Hashing** | **PASS** | Zero prior changes lost; SHA-256 baseline recorded. |
| **Blender Sculpt, Cycles Bake & GLB Export (Phases 2, 4 Blender, 7)** | **BLOCKED** | Blender 4.0+ and `bpy` are not installed locally; reproducible script authored in `assets/blender/build_maharaj_japa_assets.py`. |
| **Five-Mukhi Rudraksha Macro Quality & Middle-Finger Clearance Fix** | **PASS** | Clear 5-mukhi botanical fissures, organic variation, braided cord, and clean `closeup-pinch` clearance (`step_72_shot_1.png`, `step_72_shot_2.png`). |
| **Visual Acceptance vs. Real Photographic Hand Reference** | **FAIL** *(Achieved: **Realistic 3D** hand + **High-quality realistic 3D** Rudraksha, not **Photorealistic 3D**)* | While free of low-poly WebXR gloves/toys and clean at dashboard scale, close-up palm (`step_68_shot_2.png`) and fingernail (`step_68_shot_3.png`) renders show CG skin smoothing, missing 3D nail/cuticle relief, and cylindrical sleeve geometry that require Blender sculpting + real CC0 scanned skin maps. |
| **Regression Tests, Build, Performance & Counting Integrity** | **PASS** | `135 / 135` tests, `typecheck`, `lint`, `build`, desktop & `375x812` mobile `0` errors, `108` Mala / Digital Diya / Lightweight toggle all verified. |
| **Physical Touch Devices & Remote Preview/Cloud** | **NOT TESTED** | Left untouched under strict local-only authorization boundary. |

### Safe Next Recommendation (Requires User Decision)
To cross from **Realistic 3D** into true **Photorealistic 3D**:
1. Authorize installing Blender 4.x+ locally (`winget install BlenderFoundation.Blender`) and obtaining a verified `CC0` / commercial human hand skin photogrammetry scan pack (2K–4K albedo/normal/roughness/SSS maps).
2. Run and sculpt interactively in Blender using `assets/blender/build_maharaj_japa_assets.py` as the starting pipeline for sculpted nailbeds, palm creases, folded cotton forearm cuff, and high-detail Rudraksha export into `public/models/maharaj-japa-hand.glb` and `public/models/rudraksha-five-mukhi.glb`, then visually inspect before switching runtime paths.

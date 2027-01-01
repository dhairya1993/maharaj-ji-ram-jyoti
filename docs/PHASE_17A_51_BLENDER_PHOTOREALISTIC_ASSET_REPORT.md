# PHASE 17A.51 — BLENDER INSTALLATION & PHOTOREALISTIC JAPA HAND PIPELINE REPORT

**Project:** Maharaj Ji Ram Jyoti  
**Repository:** `F:\maharaj-ji-ram-jyoti`  
**Branch:** `supabase-mumbai-integration`  
**Base Commit:** `f229cae811e3539c8e8bcd82a28bd9ba90ed2525`  
**Pre-Install Audit:** `docs/PHASE_17A_51_PRE_INSTALL_AUDIT_2026-12-26.md`  
**Remote/Git Status:** Local-only worktree preservation honored (zero Git commit/push/merge, zero Vercel/Supabase/Production changes, ₹0 CC0/public-domain assets only).

---

## 1. Blender Installation Result & Exact Version

- **Status:** **PASS**
- **Installed Version:** `Blender 5.3.1` (`hash 6dba84d904e6`, built `2026-12-08 02:50:58`)
- **Executable Path (Per-User Portable, Zero Admin Elevation):**  
  `C:\Users\Dhairya\AppData\Local\Programs\Blender Foundation\blender-5.3.1-windows-x64\blender.exe`
- **`bpy` Headless Verification:**  
  `blender.exe --background --python-expr "import bpy; print(bpy.app.version_string)"` returned `BPY_VERSION: 5.3.1` (`exit 0`).

---

## 2. Installer Integrity & Signature Verification Evidence

- **Official Source:** `https://download.blender.org/release/Blender5.3/blender-5.3.1-windows-x64.zip` (checked alongside official winget manifest `BlenderFoundation.Blender` `5.3.1` and `https://download.blender.org/release/Blender5.3/blender-5.3.1.sha256`).
- **Archive Checksum Verification:**
  - Expected SHA-256 (`blender-5.3.1.sha256`): `7545C1E6E505297E8BA63D2CD6939DAEBA6C90C91946A8F6B7EF741E334B8005`
  - Actual SHA-256 (`Get-FileHash`): `7545C1E6E505297E8BA63D2CD6939DAEBA6C90C91946A8F6B7EF741E334B8005` (**EXACT MATCH**)
- **Authenticode Signature (`blender.exe`):**
  - `Status`: `Valid`
  - `Subject`: `CN=Blender Foundation, O=Blender Foundation, L=Amsterdam, S=Noord-Holland, C=NL`
  - `Issuer`: `CN=Microsoft ID Verified CS EOC CA 04, O=Microsoft Corporation, C=US`
- **Host Integrity:** Zero administrator UAC elevation requested; zero system `PATH` or registry alterations; installer zip removed from `%TEMP%` after extraction.

---

## 3. Asset Sources & License Evidence (₹0 Free / CC0 Only)

All CC0 download metadata and SHA-256 checksums are persisted in `assets/cc0/PROVENANCE.json` and documented in `docs/IMAGE_LICENSES.md`:

| Asset | Author / Origin | Source URL & License Evidence | Download Date | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `cotton_jersey` (diffuse, normal GL, roughness, AO `1k`) | `colormass`, `Rico Cilliers` (Poly Haven) | `https://polyhaven.com/a/cotton_jersey` (`CC0 1.0`, `https://polyhaven.com/license`) | `2026-12-26` | Pleated handloom cotton cuff (`CottonSleeveCuff`) & braided prayer cord (`public/textures/cord/`) |
| `bark_brown_01` (diffuse, normal GL, roughness, AO `1k`) | `Rob Tuytel` (Poly Haven) | `https://polyhaven.com/a/bark_brown_01` (`CC0 1.0`, `https://polyhaven.com/license`) | `2026-12-26` | Organic woody *Elaeocarpus ganitrus* seed micro-grain & roughness baked onto 5-mukhi Rudraksha |
| `studio_small_08` (`1k.hdr`) | `Sergej Majboroda`, `Greg Zaal` (Poly Haven) | `https://polyhaven.com/a/studio_small_08` (`CC0 1.0`, `https://polyhaven.com/license`) | `2026-12-26` | Neutral Cycles studio HDRI verification renders |
| `anatomical-hand.glb` (upstream base mesh & rig) | Innerscene / MakeHuman / MPFB (`chenzhiyong1994/model-space`) | `public/models/ANATOMICAL_HAND_LICENSE.txt` (`CC0 1.0 Universal`) | Preserved (`Phase 17A.49`) | Starting anatomical hand rig (upstream negative-determinant `det=-0.984` repaired cleanly to `det=+1.0` Right Hand) |

- **Rejected Licenses:** Zero `CC BY-NC`, `CC BY-SA`, unlicensed, or paid assets were downloaded or used. Zero AI-generated likenesses of Neem Karoli Baba Maharaj Ji exist anywhere in the asset pipeline.

---

## 4. Files Created & Modified

### Created
- `public/models/anatomical-hand-photorealistic.glb` (Desktop 50k/38k welded Subsurf right hand + pleated CC0 cotton cuff + 2K Cycles PBR)
- `public/models/anatomical-hand-photorealistic-mobile.glb` (Mobile base sculpted right hand + cotton cuff + 1K Cycles PBR)
- `public/models/rudraksha-five-mukhi.glb` (Sculpted 5-mukhi botanical seed + Poly Haven `bark_brown_01` 512px PBR)
- `public/textures/hand/hand_{basecolor,normal,roughness,ao}_{2k,1k}.png` (`8` textures)
- `public/textures/rudraksha/rudraksha_{basecolor,normal,roughness,ao}_{1k,512}.png` (`8` textures)
- `public/textures/cord/cord_{basecolor,normal,roughness}_512.png` (`3` textures)
- `assets/blender/maharaj-japa-hand-source.blend` (Full Blender 5.3.1 source project)
- `assets/blender/renders/cycles_{hand_palm_34,nails_dorsal_macro,rudraksha_macro}.png` (Cycles verification renders)
- `assets/cc0/{cotton_jersey,bark_brown_01,studio_small_08}/*` & `assets/cc0/PROVENANCE.json`
- `docs/PHASE_17A_51_PRE_INSTALL_AUDIT_2026-12-26.md` & `docs/PHASE_17A_51_BLENDER_PHOTOREALISTIC_ASSET_REPORT.md`
- `tests/phase-17a-51-blender-pipeline.test.mjs`

### Modified
- `assets/blender/build_maharaj_japa_assets.py` (Extended for chirality normalization, duplicate vertex welding, NumPy 3D nail/crease/knuckle sculpt, Cycles direct UV baking, pleated cloth cuff, seam-free 5-mukhi Rudraksha baking, GLB exports, `.blend` backup, & Cycles renders)
- `lib/hand-pbr.ts` (Added `resolveMalaAssetSelection` reversible profile switcher)
- `components/mala-3d-canvas.tsx` (Integrated photorealistic GLBs, per-profile flexion signs, palm/cuff capsule clearance, `rudraksha-five-mukhi.glb` instancing, `cord_*_512.png`, `prefers-reduced-motion`, & clean legacy fallback)
- `docs/IMAGE_LICENSES.md` (Recorded all Poly Haven CC0 sources & generated 3D/texture assets)

### Preserved Untouched
- `public/models/anatomical-hand.glb` (`506,476` bytes) & `public/models/webxr-right-hand.glb` (`94,004` bytes) remain intact on disk.

---

## 5. SHA-256 Hashes (Final State)

| File | Size (Bytes) | SHA-256 |
| :--- | :--- | :--- |
| `public/models/anatomical-hand.glb` | `506,476` | `D1705EC1317516E79DEB5C5CE4EF34E69BF6315BBA9025E8A7374FBD0C745F47` |
| `public/models/anatomical-hand-photorealistic.glb` | `8,351,612` | `5CD90C490A27D094306ED1E3D8E6BE94F7C623975525A90A1C69ACFFC0B0313C` |
| `public/models/anatomical-hand-photorealistic-mobile.glb` | `3,978,524` | `C56D4331387EDDDBA008E0DBC4CA9AB1D9AC36D18BAF13587AA38BCEF68D146F` |
| `public/models/rudraksha-five-mukhi.glb` | `853,376` | `728C604766C2F32EC16170ECF1FA11CDAC74CDA7B8DA45FFE5C8ADFB9C63DA41` |
| `public/models/webxr-right-hand.glb` | `94,004` | `291790C14F7F88A7F9BD35330C47392ED8E8D395AE6728F4BB7089F1BC1F2B96` |
| `assets/blender/build_maharaj_japa_assets.py` | `56,126` | `779061DDD897781A27A822C74A4C73D2415176BAFD08BBA00FF111DA484C9A64` |
| `assets/blender/maharaj-japa-hand-source.blend` | `2,640,413` | `CB56AB0E81AABE5BF430A050C44B272D1E4826AC7A0C620C6EFFF403DBAC960D` |
| `lib/hand-pbr.ts` | `38,915` | `D64A2FCA7A250064CFA425290EC9B310D86D7338455992D6CCF871033E60F335` |
| `components/mala-3d-canvas.tsx` | `43,550` | `ACD18B9C7AB49C9F1CDC18CB2AEFE8971F8A1827EC387C2316EE27F6D172C65F` |
| `tests/phase-17a-51-blender-pipeline.test.mjs` | `4,899` | `D49CB44D485C27024390559668FC94010E76C7190C206C675E6E90C51176FDF8` |

---

## 6. Geometry & Structural GLB Statistics

1. **Structural Verification (`glTF v2` binary validation + Node script):**
   - All `1,754` duplicate UV/normal seam vertices were welded (`remove_doubles threshold=1e-5`) before subdivision, eliminating subsurf boundary tearing holes.
   - Upstream negative-determinant reflection (`det = -0.984`) was repaired inside Blender to canonical `+X thumb/radial`, `+Y up`, `+Z palm`, `-Z dorsum` (`det = +1.0` Right Hand).
2. **Poly Counts & Rig:**
   - **Desktop Hand (`anatomical-hand-photorealistic.glb`):** `38,186` hand verts (`38,184` base polys before cuff) + `CottonSleeveCuff` (`840` polys), `16` hierarchical bones (`hand_r -> {thumb,index,middle,ring,pinky}_01..03_r`), `2` PBR materials (`AnatomicalHandGLTFMat_2k`, `CottonJerseyCC0Mat`), `6` embedded images.
   - **Mobile Hand (`anatomical-hand-photorealistic-mobile.glb`):** Unsubdivided sculpted base hand mesh (`~6.4k` welded verts) + `CottonSleeveCuff`, `16` bones, `2` materials (`AnatomicalHandGLTFMat_1k`, `CottonJerseyCC0Mat`), `6` images.
   - **Five-Mukhi Rudraksha (`rudraksha-five-mukhi.glb`):** `1,280` smooth icosphere polygons (`subdivisions=4`, smart-projected seam-free UVs), `1` PBR material (`RudrakshaFiveMukhiMat`), `3` embedded images.

---

## 7. Texture Specifications & GPU Memory Estimate

| Set | Resolution | Channels | Disk Size | Estimated Uncompressed RGBA8 GPU Memory |
| :--- | :--- | :--- | :--- | :--- |
| **Hand Desktop (`hand_*_2k.png`)** | `2048 × 2048` | BaseColor, Normal, Roughness, AO | `3.31 MB` (`4` PNGs) | `4 × 16 MB = 64 MB` (+ mipmaps ~`85 MB`) |
| **Hand Mobile (`hand_*_1k.png`)** | `1024 × 1024` | BaseColor, Normal, Roughness, AO | `1.04 MB` (`4` PNGs) | `4 × 4 MB = 16 MB` (+ mipmaps ~`21 MB`) |
| **Rudraksha (`rudraksha_*_512.png`)** | `512 × 512` | BaseColor, Normal, Roughness, AO | `0.92 MB` (`4` PNGs) | `4 × 1 MB = 4 MB` (cached across all `108` instances + Sumēru) |
| **Cotton Cord (`cord_*_512.png`)** | `512 × 512` | BaseColor, Normal, Roughness | `1.12 MB` (`3` PNGs) | `3 × 1 MB = 3 MB` |

---

## 8. Visual QA Evidence (`Cycles` + `http://localhost:3100/` Three.js Chromium)

- **Native Blender Cycles Renders (`studio_small_08` CC0 lighting):**
  - Palmar & Pleated Cuff (`cycles_hand_palm_34.png`)
  - Dorsal 3D Nails & Cuticle Folds (`cycles_nails_dorsal_macro.png`)
  - Five-Mukhi Seed Macro (`cycles_rudraksha_macro.png`)
- **Three.js Chromium Screenshots (`0` Console Errors, `0` HTTP `>= 400`):**
  - **Desktop `1280x800` Default (`photorealistic`, full index headroom, cuff clearance):**  
    `C:\Users\Dhairya\.gemini\antigravity\brain\94e39a60-47a6-48a2-b856-3835a7e38782\browser_sandbox\screenshots\step_111_shot_1.png`
  - **Front 3/4 View (`?malaView=front-34`):** `step_114_shot_1.png`
  - **Palm Close-up (`?malaView=closeup-palm`):** `step_93_shot_2.png`
  - **Fingernail & Cuticle Close-up (`?malaView=closeup-nails`):** `step_114_shot_3.png`
  - **Thumb-Bead Pinch Close-up (`?malaView=closeup-pinch`):** `step_114_shot_4.png`
  - **Rudraksha Five-Mukhi Macro (`?malaView=closeup-beads`):** `step_119_shot_1.png`
  - **Full 108-Bead Loop (`?malaView=full-mala`):** `step_119_shot_2.png`
  - **Legacy Reversible Fallback (`?handModel=legacy` -> `anatomical-hand.glb` `200 OK`):** `step_87_shot_1.png`
  - **Mobile `375x812` (`data-quality-tier="mobile"`, `0` horizontal overflow):** `step_126_shot_1.png`

---

## 9. Test & Build Results

| Verification | Status | Details |
| :--- | :--- | :--- |
| `npm test` | **PASS** | `138 / 138` tests passed (`0` failed, `0` skipped; includes `tests/phase-17a-51-blender-pipeline.test.mjs`) |
| `npm run typecheck` | **PASS** | `0` TypeScript errors |
| `npm run lint` | **PASS** | `0` errors (`7` pre-existing `react-hooks/set-state-in-effect` warnings in unmodified Phase 4–9 files) |
| `npm run build` | **PASS** | `Compiled successfully in 1736ms`, `6 / 6` Next.js routes |
| Desktop & Mobile Jaap Counting | **PASS** | `1 tap = 1 Jaap` (`9->11` 3D desktop, `11->12` Lightweight SVG toggle, `12->13` mobile 3D), `0` console/HTTP errors |
| Guest / Cloud / Auth Preservation | **PASS** | Zero Supabase/Auth code touched; contract tests pass `138 / 138` |

---

## 10. Performance & Measurement Notes

- **Blender Pipeline Execution Time:** `65.96 s` end-to-end (including Cycles 2K diffuse/roughness/normal/AO baking, Rudraksha baking, 3 GLB exports, 3 Cycles preview renders, and `.blend` archival).
- **Network Asset Delivery (`http://localhost:3100/`):** `200 OK` for desktop GLB (`8.35 MB` raw, gzipped in transit), mobile GLB (`3.98 MB` raw), Rudraksha GLB (`853 KB` raw), AO PNGs (`814 KB` 2K / `340 KB` 1K), and cord textures. Initial desktop interactive stage settled cleanly inside `~2–3.8 s`.
- **In-Page FPS & `performance.getEntriesByType` Telemetry:** **NOT TESTED** (`page.evaluate()` is disabled by the headless browser sandbox, preventing direct in-page FPS counter or Resource Timing API reads — classified honestly as an observability limitation rather than guessed).
- **Mobile Payload Size (`ACCEPTED RISK`):** Mobile uses `anatomical-hand-photorealistic-mobile.glb` (`3.98 MB` with embedded 1K PNGs). This reduces GPU VRAM by ~75% (`21 MB` vs `85 MB`), though compressing mobile embedded diffuse/AO from PNG to WebP/JPEG could shrink network payload below `1.2 MB` in a future optimization pass.

---

## 11. Known Limitations & Honest Visual Verdict

| Criterion | Status | Honest Assessment |
| :--- | :--- | :--- |
| **Blender Installation, Integrity & Pipeline Execution** | **PASS** | Blender `5.3.1` verified (`SHA-256` + Authenticode valid), script runs cleanly headless in ~`66s`. |
| **Anatomical Right-Hand Correction (`Dakshina Hasta`) & Pose** | **PASS** | Repaired left-hand mirror bug into a true anatomical Right Hand in clean Japa Mudra; zero thumb hyper-abduction, zero wrist-cuff bead collision, full index headroom (`step_111_shot_1.png`, `step_114_shot_4.png`, `step_126_shot_1.png`). |
| **Physical 3D Fingernails, Cuticles & Pleated Cotton Cuff** | **PASS** | Genuine 3D recessed nail beds/cuticle rims (`step_114_shot_3.png`) and CC0 woven pleated cuff (`step_111_shot_1.png`) represent a major step-up over Phase 17A.50. |
| **Five-Mukhi Rudraksha & Braided Cord Macro** | **PASS** | Sculpted botanical clefts + Poly Haven `bark_brown_01` CC0 scan & braided cotton cord (`step_119_shot_1.png`, `High-quality realistic 3D`). |
| **Strict Photorealism Classification vs. Photographic Studio Skin** | **ACCEPTED RISK** *(Honest Grade: **High-quality realistic 3D**, short of cinema photogrammetry)* | While skin shading, 3D nail beds, creases, and folded cotton sleeve look markedly natural and cohesive (`zero toy/glove look`), close-up palm pores & creases (`step_93_shot_2.png`) derive from Blender procedural shaders + mesh creases rather than 4K photographic palm scans with per-pixel melanin/capillary maps, and WebGL `MeshPhysicalMaterial` lacks full raytraced subsurface thickness scattering (`transmission` on opaque skinned meshes). |
| **In-Page FPS / Resource Timing Telemetry & Physical Touch Devices** | **NOT TESTED** | `page.evaluate()` disabled in browser sandbox; physical mobile hardware and remote cloud deploy kept outside Phase 17A.51 scope. |

---

## 12. Rollback-Safe Integration Notes

- **Instant Query Override:** Append `?handModel=legacy` to revert immediately to Phase 17A.49 `public/models/anatomical-hand.glb` without changing code.
- **Environment Variable Override:** Set `NEXT_PUBLIC_HAND_MODEL_PROFILE=legacy` to default to the legacy asset globally.
- **Runtime Auto-Fallback:** If `anatomical-hand-photorealistic*.glb` fails to load, `Mala3dCanvas` automatically retries `/models/anatomical-hand.glb`, and `Mala3dErrorBoundary` + `"Lightweight"` SVG mode remain always available.

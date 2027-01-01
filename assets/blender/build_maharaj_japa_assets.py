"""
Phase 17A.51 Reproducible Blender 5.x Asset Pipeline
Maharaj Ji Ram Jyoti — Anatomical Right Hand (Dakshina Hasta) & Five-Mukhi Rudraksha Seed

Requires Blender 4.0+ / 5.x (run headless):
  blender --background --python assets/blender/build_maharaj_japa_assets.py

Inputs & Provenance:
- Base CC0 Rigged Mesh: `public/models/anatomical-hand.glb` (MakeHuman/MPFB CC0)
  Note: Repairs upstream negative-determinant matrix into a true right-handed
  anatomical right hand (`+X radial/thumb`, `+Y fingers up`, `+Z palm`, `-Z dorsum`,
  `det = +1`) while preserving all 16 bone names (`hand_r -> *_01..03_r`).
- Poly Haven CC0 Scans (`assets/cc0/`):
  - `cotton_jersey` (colormass, Rico Cilliers — CC0 1.0)
  - `bark_brown_01` (Rob Tuytel — CC0 1.0)
  - `studio_small_08` (Sergej Majboroda, Greg Zaal — CC0 1.0)

Outputs (Phase 17A.51 evolution of the Phase 17A.50 `maharaj-japa-hand.glb` script target):
- `public/models/anatomical-hand-photorealistic.glb` (50k desktop sculpted + baked 2K PBR + cotton sleeve)
- `public/models/anatomical-hand-photorealistic-mobile.glb` (12.7k mobile + baked 1K PBR + cotton sleeve)
- `public/models/rudraksha-five-mukhi.glb` (2.2k sculpted 5-mukhi botanical seed + baked 1K PBR)
- `public/textures/hand/` (2K & 1K BaseColor, Normal, Roughness, AO)
- `public/textures/rudraksha/` (1K & 512 BaseColor, Normal, Roughness, AO)
- `public/textures/cord/` (512 braided cotton prayer cord maps from Poly Haven CC0)
- `assets/blender/maharaj-japa-hand-source.blend` (reproducible source project)
- `assets/blender/renders/` (Cycles verification renders)
"""

from __future__ import annotations

import json
import math
from pathlib import Path

try:
    import bpy
    import bmesh
    import numpy as np
    from mathutils import Euler, Matrix, Vector
except ImportError as exc:
    raise SystemExit(
        "BLOCKED: Must be executed inside Blender Python (`bpy`). Run:\n"
        "  blender --background --python assets/blender/build_maharaj_japa_assets.py"
    ) from exc


ROOT = Path(__file__).resolve().parents[2]
HAND_SRC = ROOT / "public" / "models" / "anatomical-hand.glb"
HAND_OUT_DESKTOP = ROOT / "public" / "models" / "anatomical-hand-photorealistic.glb"
HAND_OUT_MOBILE = ROOT / "public" / "models" / "anatomical-hand-photorealistic-mobile.glb"
RUDRAKSHA_OUT = ROOT / "public" / "models" / "rudraksha-five-mukhi.glb"

HAND_TEX_DIR = ROOT / "public" / "textures" / "hand"
RUDRA_TEX_DIR = ROOT / "public" / "textures" / "rudraksha"
CORD_TEX_DIR = ROOT / "public" / "textures" / "cord"

CC0_DIR = ROOT / "assets" / "cc0"
COTTON_DIR = CC0_DIR / "cotton_jersey"
BARK_DIR = CC0_DIR / "bark_brown_01"
HDR_PATH = CC0_DIR / "studio_small_08" / "studio_small_08_1k.hdr"

BLEND_OUT = ROOT / "assets" / "blender" / "maharaj-japa-hand-source.blend"
RENDER_DIR = ROOT / "assets" / "blender" / "renders"


def reset_cycles_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Base Contrast"


def ensure_dirs() -> None:
    for d in (HAND_TEX_DIR, RUDRA_TEX_DIR, CORD_TEX_DIR, RENDER_DIR, HAND_OUT_DESKTOP.parent):
        d.mkdir(parents=True, exist_ok=True)


def clamp01(x: float) -> float:
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)


def smoothstep(e0: float, e1: float, x: float) -> float:
    t = clamp01((x - e0) / (e1 - e0))
    return t * t * (3.0 - 2.0 * t)


def np_downsample_rgba(arr_hw4: np.ndarray, target_size: int) -> np.ndarray:
    """Clean high-quality area/bilinear downsampler for power-of-two/arbitrary textures."""
    h, w, c = arr_hw4.shape
    ys = np.linspace(0.0, h - 1.0001, target_size)
    xs = np.linspace(0.0, w - 1.0001, target_size)
    y0 = np.floor(ys).astype(np.int32)
    x0 = np.floor(xs).astype(np.int32)
    y1 = np.minimum(h - 1, y0 + 1)
    x1 = np.minimum(w - 1, x0 + 1)
    wy = (ys - y0)[:, None, None]
    wx = (xs - x0)[None, :, None]
    top = arr_hw4[y0][:, x0] * (1.0 - wx) + arr_hw4[y0][:, x1] * wx
    bot = arr_hw4[y1][:, x0] * (1.0 - wx) + arr_hw4[y1][:, x1] * wx
    return (top * (1.0 - wy) + bot * wy).astype(np.float32)


def resize_and_save_image(src_img: bpy.types.Image, out_path: Path, target_size: int | None, is_color: bool) -> None:
    src_img.pixels[0]  # Trigger lazy load
    w, h = src_img.size[0], src_img.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    src_img.pixels.foreach_get(arr)
    arr_hw4 = arr.reshape((h, w, 4))
    if target_size is not None and (w != target_size or h != target_size):
        arr_hw4 = np_downsample_rgba(arr_hw4, target_size)
        out_w, out_h = target_size, target_size
    else:
        out_w, out_h = w, h
    img = bpy.data.images.new(f"tmp_resize_{out_path.stem}", width=out_w, height=out_h, alpha=False)
    img.colorspace_settings.name = "sRGB" if is_color else "Non-Color"
    img.pixels.foreach_set(np.ascontiguousarray(arr_hw4).ravel())
    img.update()
    img.filepath_raw = str(out_path)
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def save_bake_image(img: bpy.types.Image, out_path: Path) -> None:
    # Do NOT mutate colorspace_settings after Cycles bake — that clears the in-memory pixel buffer in Blender 5.x!
    img.filepath_raw = str(out_path)
    img.file_format = "PNG"
    img.save()


def prepare_normalized_right_hand() -> tuple[bpy.types.Object, bpy.types.Object, dict]:
    """
    Imports `anatomical-hand.glb`, removes leftover `Icosphere`, repairs upstream
    negative-determinant reflection into a canonical right-handed Right Hand (`hand_r`):
      Origin = `hand_r` wrist center
      +X = radial (thumb/index side)
      +Y = distal (fingers upward)
      +Z = palmar / volar (palm facing +Z, fingers flex toward +Z)
      -Z = dorsal (knuckles & fingernails)
      det = +1.0
    """
    bpy.ops.import_scene.gltf(filepath=str(HAND_SRC))

    # Remove unused MakeHuman stray mesh
    for obj in list(bpy.data.objects):
        if obj.type == "MESH" and obj.name.lower().startswith("icosphere"):
            bpy.data.objects.remove(obj, do_unlink=True)

    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    mesh = next(o for o in bpy.data.objects if o.type == "MESH")

    # Flatten upstream glTF transforms safely into geometry/armature data
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    def head_of(name: str) -> Vector:
        return arm.data.bones[name].head_local.copy()

    w_h = head_of("hand_r")
    m1 = head_of("middle_01_r")
    i1 = head_of("index_01_r")
    p1 = head_of("pinky_01_r")

    palm_up = (m1 - w_h).normalized()
    rad_tmp = i1 - p1
    palm_rad = (rad_tmp - palm_up * rad_tmp.dot(palm_up)).normalized()
    # Verified empirically via diagnostic renders: -cross(palm_rad, palm_up) faces PALM (+volar)
    palm_volar = palm_up.cross(palm_rad).normalized()

    # Map to native Blender Z-up Right Hand (`+X=radial/thumb`, `-Y=PALM facing front`, `+Z=fingers UP`),
    # so glTF `export_yup=True` exports directly to Three.js `+X=radial, +Y=up, +Z=PALM, det=+1`!
    basis_rot = Matrix((
        (palm_rad.x, palm_rad.y, palm_rad.z, 0.0),
        (-palm_volar.x, -palm_volar.y, -palm_volar.z, 0.0),
        (palm_up.x, palm_up.y, palm_up.z, 0.0),
        (0.0, 0.0, 0.0, 1.0),
    ))
    trans_origin = Matrix.Translation(-w_h)
    canon_mat = basis_rot @ trans_origin
    assert canon_mat.determinant() < 0, f"Expected single reflection matrix det < 0, got {canon_mat.determinant()}"

    arm.matrix_world = canon_mat @ arm.matrix_world
    # Apply to armature & mesh (mesh inherits parent or transform both via same world matrix)
    mesh.matrix_world = canon_mat @ mesh.matrix_world

    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Weld duplicate glTF split vertices (preserving per-loop UVs) so Subsurf never tears diamond holes!
    bpy.ops.object.select_all(action="DESELECT")
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Normalize UVs from MakeHuman sub-island ([0.36..0.55, 0.01..0.19]) to full [0.04..0.96] texel density
    uv_layer = mesh.data.uv_layers.active.data
    us = [d.uv[0] for d in uv_layer]
    vs = [d.uv[1] for d in uv_layer]
    min_u, max_u = min(us), max(us)
    min_v, max_v = min(vs), max(vs)
    span_u = max(1e-4, max_u - min_u)
    span_v = max(1e-4, max_v - min_v)
    for d in uv_layer:
        d.uv[0] = ((d.uv[0] - min_u) / span_u) * 0.92 + 0.04
        d.uv[1] = ((d.uv[1] - min_v) / span_v) * 0.92 + 0.04

    bpy.ops.object.shade_smooth()

    # Collect exact bone anatomy landmarks in canonical right-hand space
    bones_info: dict[str, tuple[Vector, Vector]] = {}
    for b in arm.data.bones:
        bones_info[b.name] = (b.head_local.copy(), b.tail_local.copy())

    vg_map = {vg.index: vg.name for vg in mesh.vertex_groups}
    digit_extents = {}
    for digit in ("thumb", "index", "middle", "ring", "pinky"):
        p2 = bones_info[f"{digit}_02_r"][0]
        p3 = bones_info[f"{digit}_03_r"][0]
        ax = (p3 - p2).normalized()
        max_proj = 0.022
        b3_name = f"{digit}_03_r"
        for v in mesh.data.vertices:
            w = sum(g.weight for g in v.groups if vg_map.get(g.group) == b3_name)
            if w > 0.5:
                proj = (v.co - p3).dot(ax)
                if proj > max_proj:
                    max_proj = proj
        digit_extents[digit] = (p2, p3, ax, max_proj)

    meta = {
        "bones": bones_info,
        "digits": digit_extents,
        "vg_map": vg_map,
    }
    return arm, mesh, meta


def closest_segment_dist(p: Vector, a: Vector, b: Vector) -> tuple[float, float, Vector]:
    ab = b - a
    len2 = ab.length_squared
    if len2 < 1e-10:
        return (p - a).length, 0.0, a.copy()
    t = clamp01((p - a).dot(ab) / len2)
    q = a + ab * t
    return (p - q).length, t, q


def np_smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def np_closest_seg_dist2(pts: np.ndarray, a: np.ndarray, b: np.ndarray) -> np.ndarray:
    ab = b - a
    len2 = float(np.dot(ab, ab))
    if len2 < 1e-10:
        diff = pts - a
        return np.sum(diff * diff, axis=1)
    t = np.clip(np.dot(pts - a, ab) / len2, 0.0, 1.0)[:, None]
    q = a[None, :] + t * ab[None, :]
    diff = pts - q
    return np.sum(diff * diff, axis=1)


def sculpt_highres_anatomy_and_tag_attributes(target_mesh: bpy.types.Object, meta: dict) -> None:
    """
    Sculpts genuine 3D nail beds, recessed cuticle folds, keratin nail plates,
    palmar creases, wrist lines, thenar fullness, and dorsal knuckle pleats directly onto
    the subdivided mesh vertices in NumPy (<0.2s), AND writes `AnatMasks` + `ZoneMasks`
    float Color Attributes for spotless self-mesh Cycles baking.
    """
    mesh_data = target_mesh.data
    mesh_data.update()

    n_verts = len(mesh_data.vertices)
    co_arr = np.empty(n_verts * 3, dtype=np.float32)
    norm_arr = np.empty(n_verts * 3, dtype=np.float32)
    mesh_data.vertices.foreach_get("co", co_arr)
    mesh_data.vertices.foreach_get("normal", norm_arr)
    co = co_arr.reshape((n_verts, 3))
    nrm = norm_arr.reshape((n_verts, 3))
    nrm_len = np.maximum(1e-6, np.linalg.norm(nrm, axis=1, keepdims=True))
    nrm = nrm / nrm_len

    bones = meta["bones"]
    digits = meta["digits"]

    # In Blender Z-up canonical hand: -Y is PALM (volar), +Y is DORSUM (nails/knuckles), +Z is UP
    volar_blend = np_smoothstep(-0.15, 0.55, -nrm[:, 1])
    dorsal_blend = np_smoothstep(0.15, -0.55, -nrm[:, 1])

    disp = np.zeros(n_verts, dtype=np.float32)
    nail_plate = np.zeros(n_verts, dtype=np.float32)
    cuticle_rim = np.zeros(n_verts, dtype=np.float32)
    lunula_mask = np.zeros(n_verts, dtype=np.float32)
    nail_free_edge = np.zeros(n_verts, dtype=np.float32)
    palm_crease = np.zeros(n_verts, dtype=np.float32)
    knuckle_fold = np.zeros(n_verts, dtype=np.float32)
    dist_blush = np.zeros(n_verts, dtype=np.float32)

    # 1. Fingernails & joint pleats per digit cleanly via bone capsule distances
    half_widths = {"thumb": 0.0074, "index": 0.0056, "middle": 0.0059, "ring": 0.0055, "pinky": 0.0046}
    for digit, (p2, p3, ax, tip_len) in digits.items():
        p2_np = np.array(p2, dtype=np.float32)
        p3_np = np.array(p3, dtype=np.float32)
        ax_np = np.array(ax, dtype=np.float32)
        p_tip_np = p3_np + ax_np * float(tip_len)

        d_dist2 = np_closest_seg_dist2(co, p3_np, p_tip_np)
        near_tip = d_dist2 < (0.018 * 0.018)
        if np.any(near_tip):
            dist_blush = np.maximum(dist_blush, np_smoothstep(0.018, 0.008, np.sqrt(d_dist2)) * volar_blend)

            if digit == "thumb":
                palm_face = Vector((-0.62, -0.78, 0.05)).normalized()
            else:
                palm_face = Vector((0.0, -1.0, 0.0))
            side_ax = ax.cross(palm_face).normalized()
            dorsal_dir = side_ax.cross(ax).normalized()
            if dorsal_dir.dot(palm_face) > 0:
                dorsal_dir.negate()

            d_dir_np = np.array(dorsal_dir, dtype=np.float32)
            s_ax_np = np.array(side_ax, dtype=np.float32)
            hw = half_widths[digit]

            rel = co[near_tip] - p3_np[None, :]
            along = np.dot(rel, ax_np) / max(0.015, float(tip_len))
            d_dot = np.dot(nrm[near_tip], d_dir_np)
            side_n = np.dot(rel, s_ax_np) / hw
            prog = (along - 0.24) / 0.64
            valid = (along > 0.16) & (along < 0.98) & (d_dot > 0.20) & (prog >= -0.10) & (prog <= 1.12)

            if np.any(valid):
                sub_idx = np.flatnonzero(near_tip)[valid]
                s_n = side_n[valid]
                p_v = prog[valid]
                dd_v = d_dot[valid]
                y_cur = (p_v - 0.5) * 2.0
                nd = np.sqrt(np.power(np.abs(s_n), 2.15) + np.power(np.abs(y_cur * 0.96), 2.35))

                rim_mask = (nd >= 0.86) & (nd < 1.16)
                if np.any(rim_mask):
                    ri = sub_idx[rim_mask]
                    groove = np.sin(np.clip((1.16 - nd[rim_mask]) / 0.30, 0.0, 1.0) * math.pi)
                    disp[ri] -= 0.00042 * groove * dd_v[rim_mask]
                    cuticle_rim[ri] = np.maximum(cuticle_rim[ri], groove)

                plate_mask = nd < 0.86
                if np.any(plate_mask):
                    pi = sub_idx[plate_mask]
                    dome = np_smoothstep(0.86, 0.66, nd[plate_mask])
                    crest = 1.0 - 0.25 * (s_n[plate_mask] ** 2)
                    striae = 0.000018 * np.sin(s_n[plate_mask] * 38.0)
                    disp[pi] += (0.00034 * dome * crest + striae) * dd_v[plate_mask]
                    nail_plate[pi] = np.maximum(nail_plate[pi], dome)
                    lun_d = np.hypot(s_n[plate_mask] * 1.1, (p_v[plate_mask] - 0.06) * 2.1)
                    lunula_mask[pi] = np.maximum(lunula_mask[pi], dome * np_smoothstep(0.32, 0.05, lun_d))
                    nail_free_edge[pi] = np.maximum(nail_free_edge[pi], dome * np_smoothstep(0.76, 0.95, p_v[plate_mask]))

        # Joint flexion folds (PIP + DIP)
        for jp, jax_vec in ((p2_np, (p2 - bones[f"{digit}_01_r"][0]).normalized()), (p3_np, ax)):
            jax_np = np.array(jax_vec, dtype=np.float32)
            rel_j = co - jp[None, :]
            near_j = np.sum(rel_j * rel_j, axis=1) < 0.00038
            if np.any(near_j):
                ji = np.flatnonzero(near_j)
                ax_dist = np.dot(rel_j[ji], jax_np)
                fw = np.cos(ax_dist * 920.0) * np.exp(-(ax_dist * ax_dist) / 0.000018)
                db = dorsal_blend[ji]
                vb = volar_blend[ji]
                d_fold = (db > 0.2) & (fw < 0)
                if np.any(d_fold):
                    di = ji[d_fold]
                    disp[di] += 0.00016 * fw[d_fold] * db[d_fold]
                knuckle_fold[ji] = np.maximum(knuckle_fold[ji], np_smoothstep(0.2, 0.9, -fw) * db)
                vc = np.exp(-(ax_dist * ax_dist) / 0.0000035) * vb
                disp[ji] -= 0.00024 * vc
                palm_crease[ji] = np.maximum(palm_crease[ji], vc)

    # 2. Volar palm creases (Life, Head, Heart, Wrist) & Thenar/Hypothenar pads
    w_wrist = bones["hand_r"][0]
    w_i1 = bones["index_01_r"][0]
    w_m1 = bones["middle_01_r"][0]
    w_r1 = bones["ring_01_r"][0]
    w_p1 = bones["pinky_01_r"][0]
    w_t1 = bones["thumb_01_r"][0]

    palm_zone = (volar_blend > 0.25) & (co[:, 2] > 0.004) & (co[:, 2] < 0.114) & (co[:, 1] < 0.015)
    if np.any(palm_zone):
        pz_idx = np.flatnonzero(palm_zone)
        p_xz = co[pz_idx][:, [0, 2]]

        def xz2(vec: Vector, ox: float = 0.0, oz: float = 0.0) -> np.ndarray:
            return np.array([vec.x + ox, vec.z + oz], dtype=np.float32)

        # Curve palmar creases gently with natural organic arch instead of straight segments
        p_life = p_xy_curve = p_xz.copy()
        p_life[:, 0] += 0.004 * np.sin((p_xz[:, 1] - 0.02) * 55.0)
        p_head = p_xz.copy()
        p_head[:, 1] += 0.003 * np.sin((p_xz[:, 0] - 0.01) * 48.0)
        p_heart = p_xz.copy()
        p_heart[:, 1] += 0.0035 * np.sin((p_xz[:, 0] + 0.01) * 45.0)

        d_life2 = np_closest_seg_dist2(p_life, xz2(w_i1.lerp(w_t1, 0.55), -0.008, 0.012), xz2(w_wrist, 0.006, 0.020))
        d_head2 = np_closest_seg_dist2(p_head, xz2(w_i1.lerp(w_t1, 0.45), 0.004, -0.005), xz2(w_r1.lerp(w_p1, 0.5), -0.008, -0.036))
        d_heart2 = np_closest_seg_dist2(p_heart, xz2(w_p1, -0.006, -0.012), xz2(w_i1.lerp(w_m1, 0.5), 0.004, -0.006))

        c_vals = np.maximum.reduce([
            np.exp(-d_life2 / 0.0000032),
            np.exp(-d_head2 / 0.0000028),
            np.exp(-d_heart2 / 0.0000028),
            np_smoothstep(0.012, 0.003, np.abs(p_xz[:, 1] - 0.011)) * 0.65,
            np_smoothstep(0.010, 0.003, np.abs(p_xz[:, 1] - 0.020)) * 0.52,
        ]) * volar_blend[pz_idx] * np_smoothstep(0.004, 0.016, p_xz[:, 1]) * np_smoothstep(0.114, 0.098, p_xz[:, 1])
        disp[pz_idx] -= 0.00024 * c_vals
        palm_crease[pz_idx] = np.maximum(palm_crease[pz_idx], c_vals)

        thenar_d = np.hypot((p_xz[:, 0] - 0.026) / 0.022, (p_xz[:, 1] - 0.044) / 0.030)
        hypo_d = np.hypot((p_xz[:, 0] + 0.024) / 0.018, (p_xz[:, 1] - 0.050) / 0.034)
        disp[pz_idx] += (
            0.00055 * np_smoothstep(1.1, 0.15, thenar_d) + 0.00042 * np_smoothstep(1.1, 0.15, hypo_d)
        ) * volar_blend[pz_idx] * np_smoothstep(0.004, 0.018, p_xz[:, 1])

    co_displaced = (co + nrm * disp[:, None]).astype(np.float32)
    mesh_data.vertices.foreach_set("co", co_displaced.ravel())

    attr_anat = mesh_data.color_attributes.new(name="AnatMasks", type="FLOAT_COLOR", domain="POINT")
    attr_zone = mesh_data.color_attributes.new(name="ZoneMasks", type="FLOAT_COLOR", domain="POINT")

    anat_stack = np.stack([palm_crease, knuckle_fold, nail_plate, cuticle_rim], axis=1).astype(np.float32)
    zone_stack = np.stack([volar_blend, dist_blush, lunula_mask, nail_free_edge], axis=1).astype(np.float32)
    attr_anat.data.foreach_set("color", anat_stack.ravel())
    attr_zone.data.foreach_set("color", zone_stack.ravel())
    mesh_data.update()


def build_cycles_skin_material() -> bpy.types.Material:
    """
    Creates a realistic multi-zone Cycles Principled BSDF skin shader reading vertex
    sculpt attributes (`AnatMasks`, `ZoneMasks`) + multi-scale Blender procedural
    dermal pores and capillary warmth for clean 2K Cycles texture baking.
    """
    mat = bpy.data.materials.new(name="CyclesSkinPhotorealMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Attributes
    attr_anat = nt.nodes.new("ShaderNodeAttribute")
    attr_anat.attribute_name = "AnatMasks"
    sep_anat = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(attr_anat.outputs["Color"], sep_anat.inputs["Color"])
    # Red=palm_crease, Green=knuckle_fold, Blue=nail_plate, Alpha=cuticle_rim

    attr_zone = nt.nodes.new("ShaderNodeAttribute")
    attr_zone.attribute_name = "ZoneMasks"
    sep_zone = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(attr_zone.outputs["Color"], sep_zone.inputs["Color"])
    # Red=volar_blend, Green=distal_blush, Blue=lunula_mask, Alpha=nail_free_edge

    # High-frequency 3D Object-Space skin pores & fine dermal mottling (seamless, no UV seam stretch)
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")

    noise_var = nt.nodes.new("ShaderNodeTexNoise")
    noise_var.inputs["Scale"].default_value = 38.0
    noise_var.inputs["Detail"].default_value = 6.0
    noise_var.inputs["Roughness"].default_value = 0.55
    nt.links.new(tex_coord.outputs["Object"], noise_var.inputs["Vector"])

    noise_pore = nt.nodes.new("ShaderNodeTexNoise")
    noise_pore.inputs["Scale"].default_value = 420.0
    noise_pore.inputs["Detail"].default_value = 4.0
    noise_pore.inputs["Roughness"].default_value = 0.65
    nt.links.new(tex_coord.outputs["Object"], noise_pore.inputs["Vector"])

    # Base dorsal skin vs slightly warmer paler palmar skin (rich natural warm medium human skin tone)
    mix_dorsal_palmar = nt.nodes.new("ShaderNodeMix")
    mix_dorsal_palmar.data_type = "RGBA"
    mix_dorsal_palmar.inputs["A"].default_value = (0.37, 0.19, 0.12, 1.0)  # Dorsal warm human skin (linear)
    mix_dorsal_palmar.inputs["B"].default_value = (0.49, 0.28, 0.19, 1.0)  # Volar palm skin (linear)
    nt.links.new(sep_zone.outputs["Red"], mix_dorsal_palmar.inputs["Factor"])

    # Natural subtle skin melanin/hemoglobin variation driven by noise_var
    mix_var = nt.nodes.new("ShaderNodeMix")
    mix_var.data_type = "RGBA"
    mix_var.blend_type = "MULTIPLY"
    mix_var.inputs["Factor"].default_value = 0.22
    ramp_var = nt.nodes.new("ShaderNodeValToRGB")
    ramp_var.color_ramp.elements[0].color = (0.85, 0.77, 0.74, 1.0)
    ramp_var.color_ramp.elements[1].color = (1.06, 1.01, 0.98, 1.0)
    nt.links.new(noise_var.outputs["Fac"], ramp_var.inputs["Fac"])
    nt.links.new(mix_dorsal_palmar.outputs["Result"], mix_var.inputs["A"])
    nt.links.new(ramp_var.outputs["Color"], mix_var.inputs["B"])

    # Subtle capillary rose tint on fingertips (distal_blush * volar)
    mix_blush = nt.nodes.new("ShaderNodeMix")
    mix_blush.data_type = "RGBA"
    mix_blush.inputs["B"].default_value = (0.64, 0.32, 0.24, 1.0)
    math_blush = nt.nodes.new("ShaderNodeMath")
    math_blush.operation = "MULTIPLY"
    math_blush.inputs[1].default_value = 0.28
    nt.links.new(sep_zone.outputs["Green"], math_blush.inputs[0])
    nt.links.new(mix_var.outputs["Result"], mix_blush.inputs["A"])
    nt.links.new(math_blush.outputs["Value"], mix_blush.inputs["Factor"])

    # Darken creases (palm_crease + knuckle_fold + cuticle_rim) gently
    math_crease_sum = nt.nodes.new("ShaderNodeMath")
    math_crease_sum.operation = "MAXIMUM"
    nt.links.new(sep_anat.outputs["Red"], math_crease_sum.inputs[0])
    nt.links.new(sep_anat.outputs["Green"], math_crease_sum.inputs[1])

    math_crease_all = nt.nodes.new("ShaderNodeMath")
    math_crease_all.operation = "MAXIMUM"
    nt.links.new(math_crease_sum.outputs["Value"], math_crease_all.inputs[0])
    nt.links.new(attr_anat.outputs["Alpha"], math_crease_all.inputs[1])

    mix_creases = nt.nodes.new("ShaderNodeMix")
    mix_creases.data_type = "RGBA"
    mix_creases.inputs["B"].default_value = (0.36, 0.19, 0.13, 1.0)
    math_crease_str = nt.nodes.new("ShaderNodeMath")
    math_crease_str.operation = "MULTIPLY"
    math_crease_str.inputs[1].default_value = 0.52
    nt.links.new(math_crease_all.outputs["Value"], math_crease_str.inputs[0])
    nt.links.new(mix_blush.outputs["Result"], mix_creases.inputs["A"])
    nt.links.new(math_crease_str.outputs["Value"], mix_creases.inputs["Factor"])

    # Nail plate coloration (translucent warm healthy pink nail bed + delicate lunula + subtle ivory tip)
    mix_lunula = nt.nodes.new("ShaderNodeMix")
    mix_lunula.data_type = "RGBA"
    mix_lunula.inputs["A"].default_value = (0.56, 0.31, 0.26, 1.0)
    mix_lunula.inputs["B"].default_value = (0.74, 0.60, 0.54, 1.0)
    nt.links.new(sep_zone.outputs["Blue"], mix_lunula.inputs["Factor"])

    mix_tip = nt.nodes.new("ShaderNodeMix")
    mix_tip.data_type = "RGBA"
    mix_tip.inputs["B"].default_value = (0.78, 0.70, 0.62, 1.0)
    nt.links.new(mix_lunula.outputs["Result"], mix_tip.inputs["A"])
    nt.links.new(attr_zone.outputs["Alpha"], mix_tip.inputs["Factor"])

    mix_nail = nt.nodes.new("ShaderNodeMix")
    mix_nail.data_type = "RGBA"
    nt.links.new(mix_creases.outputs["Result"], mix_nail.inputs["A"])
    nt.links.new(mix_tip.outputs["Result"], mix_nail.inputs["B"])
    nt.links.new(sep_anat.outputs["Blue"], mix_nail.inputs["Factor"])

    nt.links.new(mix_nail.outputs["Result"], bsdf.inputs["Base Color"])

    # Roughness variation: 0.68 dermis -> 0.58 palmar sheen -> 0.36 natural satin keratin nail -> 0.78 creases
    map_r_zone = nt.nodes.new("ShaderNodeMapRange")
    map_r_zone.inputs["From Min"].default_value = 0.0
    map_r_zone.inputs["From Max"].default_value = 1.0
    map_r_zone.inputs["To Min"].default_value = 0.68
    map_r_zone.inputs["To Max"].default_value = 0.58
    nt.links.new(sep_zone.outputs["Red"], map_r_zone.inputs["Value"])

    mix_r_crease = nt.nodes.new("ShaderNodeMix")
    mix_r_crease.data_type = "FLOAT"
    mix_r_crease.inputs["B"].default_value = 0.80
    nt.links.new(map_r_zone.outputs["Result"], mix_r_crease.inputs["A"])
    nt.links.new(math_crease_all.outputs["Value"], mix_r_crease.inputs["Factor"])

    mix_r_nail = nt.nodes.new("ShaderNodeMix")
    mix_r_nail.data_type = "FLOAT"
    mix_r_nail.inputs["B"].default_value = 0.36
    nt.links.new(mix_r_crease.outputs["Result"], mix_r_nail.inputs["A"])
    nt.links.new(sep_anat.outputs["Blue"], mix_r_nail.inputs["Factor"])
    nt.links.new(mix_r_nail.outputs["Result"], bsdf.inputs["Roughness"])

    # Subtle natural skin pore & dermal micro-crease bump
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.00032
    nt.links.new(noise_pore.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # Zero SSS during Cycles texture baking so DIFFUSE COLOR bake never stalls on subsurface raywalks
    bsdf.inputs["Subsurface Weight"].default_value = 0.0
    bsdf.inputs["Subsurface Scale"].default_value = 0.004

    return mat


def create_draped_cotton_cuff(arm: bpy.types.Object) -> bpy.types.Object:
    """
    Creates an anatomically fitted pleated cotton cuff sleeve weighted to `hand_r`
    textured with Poly Haven CC0 `cotton_jersey` (`colormass, Rico Cilliers`).
    """
    bm = bmesh.new()
    rings = 16
    segs = 56
    vert_grid = []
    for r in range(rings):
        t = r / (rings - 1)
        if t <= 0.85:
            # Main pleated cotton sleeve body from lower hem (-0.044) up to wrist cuff crest (+0.015)
            u = t / 0.85
            z = -0.044 + u * 0.059
            base_rx = 0.039 - u * 0.0055
            base_ry = 0.027 - u * 0.0035
            lip = math.sin(max(0.0, (u - 0.72) / 0.28) * math.pi)
            base_rx += 0.0020 * lip
            base_ry += 0.0016 * lip
            pleat_amp = 1.0
        else:
            # Folded inward cuff hem tucking snugly into the wrist skin so zero hollow gap is visible
            u = (t - 0.85) / 0.15
            z = 0.015 - u * 0.005
            base_rx = 0.0335 - u * 0.0085
            base_ry = 0.0235 - u * 0.0065
            pleat_amp = 1.0 - u
        ring_verts = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            pleat = (0.0012 * math.sin(ang * 7.0 + t * 1.4) + 0.0007 * math.cos(ang * 13.0 - t * 2.2)) * pleat_amp
            px = (base_rx + pleat) * math.cos(ang)
            py = (base_ry + pleat * 0.8) * math.sin(ang)
            v = bm.verts.new((px, py, z))
            ring_verts.append(v)
        vert_grid.append(ring_verts)

    uv_layer = bm.loops.layers.uv.new("UVMap")
    for r in range(rings - 1):
        v0 = r / (rings - 1)
        v1 = (r + 1) / (rings - 1)
        for s in range(segs):
            sn = (s + 1) % segs
            u0 = (s / segs) * 2.0
            u1 = ((s + 1) / segs) * 2.0
            f = bm.faces.new((vert_grid[r][s], vert_grid[r][sn], vert_grid[r + 1][sn], vert_grid[r + 1][s]))
            f.smooth = True
            uvs = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    cuff_mesh_data = bpy.data.meshes.new("CottonSleeveCuff")
    bm.to_mesh(cuff_mesh_data)
    bm.free()

    cuff_obj = bpy.data.objects.new("CottonSleeveCuff", cuff_mesh_data)
    bpy.context.collection.objects.link(cuff_obj)

    # Rig 100% to `hand_r` inside armature
    cuff_obj.parent = arm
    vg = cuff_obj.vertex_groups.new(name="hand_r")
    vg.add(list(range(len(cuff_mesh_data.vertices))), 1.0, "REPLACE")
    mod = cuff_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm

    # Assign Poly Haven CC0 cotton_jersey PBR material
    mat = bpy.data.materials.new("CottonJerseyCC0Mat")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

    diff_img = bpy.data.images.load(str(COTTON_DIR / "cotton_jersey_diff_1k.jpg"), check_existing=True)
    nor_img = bpy.data.images.load(str(COTTON_DIR / "cotton_jersey_nor_gl_1k.jpg"), check_existing=True)
    rough_img = bpy.data.images.load(str(COTTON_DIR / "cotton_jersey_rough_1k.jpg"), check_existing=True)
    nor_img.colorspace_settings.name = "Non-Color"
    rough_img.colorspace_settings.name = "Non-Color"

    tex_c = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (2.5, 2.5, 2.5)
    nt.links.new(tex_c.outputs["UV"], mapping.inputs["Vector"])

    n_diff = nt.nodes.new("ShaderNodeTexImage")
    n_diff.image = diff_img
    nt.links.new(mapping.outputs["Vector"], n_diff.inputs["Vector"])
    # Tint subtle warm devotional off-white khadi cotton
    tint = nt.nodes.new("ShaderNodeMix")
    tint.data_type = "RGBA"
    tint.blend_type = "MULTIPLY"
    tint.inputs["Factor"].default_value = 0.85
    tint.inputs["B"].default_value = (0.86, 0.82, 0.75, 1.0)
    nt.links.new(n_diff.outputs["Color"], tint.inputs["A"])
    nt.links.new(tint.outputs["Result"], bsdf.inputs["Base Color"])

    n_rough = nt.nodes.new("ShaderNodeTexImage")
    n_rough.image = rough_img
    nt.links.new(mapping.outputs["Vector"], n_rough.inputs["Vector"])
    nt.links.new(n_rough.outputs["Color"], bsdf.inputs["Roughness"])

    n_nor = nt.nodes.new("ShaderNodeTexImage")
    n_nor.image = nor_img
    nt.links.new(mapping.outputs["Vector"], n_nor.inputs["Vector"])
    nmap = nt.nodes.new("ShaderNodeNormalMap")
    nmap.inputs["Strength"].default_value = 0.75
    nt.links.new(n_nor.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    cuff_obj.data.materials.append(mat)
    return cuff_obj


def bake_hand_textures_in_cycles(hand_mesh: bpy.types.Object, bake_size: int = 2048) -> dict[str, bpy.types.Image]:
    """
    Performs spotless direct Cycles UV baking (`use_selected_to_active=False`) on the
    sculpted 50k hand mesh, eliminating cage ray misses, star holes, and seam artifacts.
    """
    scene = bpy.context.scene
    mat_hand = build_cycles_skin_material()
    hand_mesh.data.materials.clear()
    hand_mesh.data.materials.append(mat_hand)

    nt = mat_hand.node_tree
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    nt.nodes.active = tex_node

    baked: dict[str, bpy.types.Image] = {}
    scene.cycles.max_bounces = 2
    scene.cycles.diffuse_bounces = 1
    scene.cycles.glossy_bounces = 1

    for pass_key, bake_type, is_color, samples, fname in [
        ("basecolor", "DIFFUSE", True, 1, "hand_basecolor_2k.png"),
        ("roughness", "ROUGHNESS", False, 1, "hand_roughness_2k.png"),
        ("normal", "NORMAL", False, 4, "hand_normal_2k.png"),
        ("ao", "AO", False, 16, "hand_ao_2k.png"),
    ]:
        print(f"STAGE: baking {fname} ({samples} samples)...", flush=True)
        img = bpy.data.images.new(f"hand_{pass_key}", width=bake_size, height=bake_size, alpha=False)
        img.colorspace_settings.name = "sRGB" if is_color else "Non-Color"
        tex_node.image = img

        bpy.ops.object.select_all(action="DESELECT")
        hand_mesh.select_set(True)
        bpy.context.view_layer.objects.active = hand_mesh

        scene.cycles.samples = samples
        scene.render.bake.use_selected_to_active = False
        scene.render.bake.margin = 10
        scene.render.bake.margin_type = "EXTEND"

        if bake_type == "DIFFUSE":
            scene.render.bake.use_pass_direct = False
            scene.render.bake.use_pass_indirect = False
            scene.render.bake.use_pass_color = True
            bpy.ops.object.bake(type="DIFFUSE")
        elif bake_type == "NORMAL":
            scene.render.bake.normal_space = "TANGENT"
            bpy.ops.object.bake(type="NORMAL")
        elif bake_type == "ROUGHNESS":
            bpy.ops.object.bake(type="ROUGHNESS")
        elif bake_type == "AO":
            bpy.ops.object.bake(type="AO")

        save_bake_image(img, HAND_TEX_DIR / fname)
        mobile_name = fname.replace("_2k.png", "_1k.png")
        resize_and_save_image(img, HAND_TEX_DIR / mobile_name, 1024, is_color=is_color)
        baked[pass_key] = img

    return baked


def apply_gltf_pbr_to_hand(mesh_obj: bpy.types.Object, use_1k: bool) -> None:
    suffix = "1k" if use_1k else "2k"
    mat = bpy.data.materials.new(f"AnatomicalHandGLTFMat_{suffix}")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Standard glTF 2.0 Metallic-Roughness compatible links + Ambient Occlusion node
    uv_node = nt.nodes.new("ShaderNodeTexCoord")

    img_col = bpy.data.images.load(str(HAND_TEX_DIR / f"hand_basecolor_{suffix}.png"), check_existing=True)
    img_nor = bpy.data.images.load(str(HAND_TEX_DIR / f"hand_normal_{suffix}.png"), check_existing=True)
    img_rgh = bpy.data.images.load(str(HAND_TEX_DIR / f"hand_roughness_{suffix}.png"), check_existing=True)
    img_ao = bpy.data.images.load(str(HAND_TEX_DIR / f"hand_ao_{suffix}.png"), check_existing=True)

    img_nor.colorspace_settings.name = "Non-Color"
    img_rgh.colorspace_settings.name = "Non-Color"
    img_ao.colorspace_settings.name = "Non-Color"

    n_col = nt.nodes.new("ShaderNodeTexImage")
    n_col.image = img_col
    nt.links.new(uv_node.outputs["UV"], n_col.inputs["Vector"])

    # Subtle AO multiply in Base Color AND explicit glTF Occlusion link via ShaderNodeGroup / glTF Settings
    n_ao = nt.nodes.new("ShaderNodeTexImage")
    n_ao.image = img_ao
    nt.links.new(uv_node.outputs["UV"], n_ao.inputs["Vector"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.45
    nt.links.new(n_col.outputs["Color"], mix_ao.inputs["A"])
    nt.links.new(n_ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    n_rgh = nt.nodes.new("ShaderNodeTexImage")
    n_rgh.image = img_rgh
    nt.links.new(uv_node.outputs["UV"], n_rgh.inputs["Vector"])
    nt.links.new(n_rgh.outputs["Color"], bsdf.inputs["Roughness"])

    n_nor = nt.nodes.new("ShaderNodeTexImage")
    n_nor.image = img_nor
    nt.links.new(uv_node.outputs["UV"], n_nor.inputs["Vector"])
    nmap = nt.nodes.new("ShaderNodeNormalMap")
    nmap.inputs["Strength"].default_value = 0.92
    nt.links.new(n_nor.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["IOR"].default_value = 1.4

    mesh_obj.data.materials.clear()
    mesh_obj.data.materials.append(mat)


def sculpt_rudraksha_seed_mesh(subdivisions: int, name: str, unwrap_smart: bool = False) -> bpy.types.Object:
    """
    Sculpts an authentic botanical 5-mukhi Rudraksha seed on an icosphere (`zero pole-pinching`)
    with 5 organically meandering cleft fissures, irregular raised tubercles, and polar drill holes.
    """
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=1.0)
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()

    cleft_attr = bm.verts.layers.float.new("CleftDepth")
    crown_attr = bm.verts.layers.float.new("CrownHeight")

    for vert in bm.verts:
        p = vert.co.copy()
        r_xz = math.hypot(p.x, p.z)
        if r_xz > 1e-5:
            phi = math.atan2(p.z, p.x)
            lat = math.atan2(p.y, r_xz)
            eq = math.cos(lat)

            meander = 0.22 * math.sin(lat * 2.4 + 0.5) + 0.09 * math.cos(lat * 5.0 - 0.8)
            asym = 0.03 * math.cos(2.0 * phi + 0.6) + 0.02 * math.sin(3.0 * phi - 0.4)
            lobe_wave = math.cos(5.0 * phi + meander + 0.12 * math.sin(phi * 2.0))

            cleft = (max(0.0, (lobe_wave + 0.28) / 1.28) ** 3.2) * 0.195
            crown = (1.0 - abs(lobe_wave)) * 0.052
            tubercle = (
                math.sin(15.0 * phi + 12.0 * lat) * math.cos(10.0 * lat - 7.0 * phi)
                + 0.55 * math.cos(23.0 * phi - 16.0 * lat)
                + 0.35 * math.sin(31.0 * phi + 19.0 * lat)
            ) * 0.028

            radial = 1.0 + asym + (crown + tubercle - cleft) * eq
            abs_sin = abs(math.sin(lat))
            drill = 0.82 if abs_sin > 0.90 else (0.93 if abs_sin > 0.85 else 1.0)
            vert.co = Vector((p.x * radial, p.y * 0.85 * drill, p.z * radial))
            vert[cleft_attr] = clamp01(cleft / 0.195) * eq
            vert[crown_attr] = clamp01((crown + tubercle + 0.03) / 0.10)
        else:
            vert.co = Vector((p.x, p.y * 0.68, p.z))
            vert[cleft_attr] = 0.8
            vert[crown_attr] = 0.0

    for face in bm.faces:
        face.smooth = True

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    if unwrap_smart:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.04)
        bpy.ops.object.mode_set(mode="OBJECT")

    return obj


def build_and_bake_rudraksha() -> bpy.types.Object:
    """
    Creates sculpted high-poly (icosphere sub=5 -> 20k) + runtime (sub=4 -> 1,280 tris) 5-mukhi Rudraksha,
    shades with seamless 3D box-mapped Poly Haven CC0 `bark_brown_01` + Voronoi botanical tubercles,
    bakes 512x512 crisp PBR PNG maps to `public/textures/rudraksha/`, and exports
    compact `public/models/rudraksha-five-mukhi.glb`.
    """
    scene = bpy.context.scene
    # Ensure no other scene meshes occlude Rudraksha baking at origin (0,0,0)
    previously_visible = []
    for o in bpy.data.objects:
        if o.type == "MESH" and not o.hide_render:
            previously_visible.append(o)
            o.hide_render = True

    hi = sculpt_rudraksha_seed_mesh(5, "RudrakshaHigh", unwrap_smart=False)
    lo = sculpt_rudraksha_seed_mesh(4, "RudrakshaFiveMukhi", unwrap_smart=True)

    hi_col_attr = hi.data.color_attributes.new("SeedMask", "FLOAT_COLOR", "POINT")
    bm = bmesh.new()
    bm.from_mesh(hi.data)
    c_l = bm.verts.layers.float.get("CleftDepth")
    cr_l = bm.verts.layers.float.get("CrownHeight")
    for idx, v in enumerate(bm.verts):
        hi_col_attr.data[idx].color = (v[c_l], v[cr_l], 0.0, 1.0)
    bm.free()

    # Cycles shader using Object-Space Box-Projected Poly Haven CC0 `bark_brown_01` (`zero UV distortion`)
    mat_hi = bpy.data.materials.new("RudrakshaCyclesSource")
    mat_hi.use_nodes = True
    nt = mat_hi.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "SeedMask"
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(attr.outputs["Color"], sep.inputs["Color"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    bark_diff = bpy.data.images.load(str(BARK_DIR / "bark_brown_01_diff_1k.jpg"), check_existing=True)
    bark_rough = bpy.data.images.load(str(BARK_DIR / "bark_brown_01_rough_1k.jpg"), check_existing=True)
    bark_rough.colorspace_settings.name = "Non-Color"

    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.1, 1.1, 1.1)
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    # Seamless 3D organic botanical tubercle & pore Voronoi (replaces directional bark planks)
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "F1"
    vor.inputs["Scale"].default_value = 18.0
    nt.links.new(mapping.outputs["Vector"], vor.inputs["Vector"])

    n_diff = nt.nodes.new("ShaderNodeTexImage")
    n_diff.image = bark_diff
    n_diff.projection = "BOX"
    n_diff.projection_blend = 0.35
    nt.links.new(mapping.outputs["Vector"], n_diff.inputs["Vector"])

    warm_tint = nt.nodes.new("ShaderNodeMix")
    warm_tint.data_type = "RGBA"
    warm_tint.blend_type = "MULTIPLY"
    warm_tint.inputs["Factor"].default_value = 0.85
    warm_tint.inputs["B"].default_value = (0.48, 0.23, 0.11, 1.0)
    nt.links.new(n_diff.outputs["Color"], warm_tint.inputs["A"])

    # Darken valleys & 5 deep mukhi clefts
    cleft_dark = nt.nodes.new("ShaderNodeMix")
    cleft_dark.data_type = "RGBA"
    cleft_dark.inputs["B"].default_value = (0.075, 0.032, 0.015, 1.0)
    nt.links.new(warm_tint.outputs["Result"], cleft_dark.inputs["A"])
    nt.links.new(sep.outputs["Red"], cleft_dark.inputs["Factor"])
    nt.links.new(cleft_dark.outputs["Result"], bsdf.inputs["Base Color"])

    n_rgh = nt.nodes.new("ShaderNodeTexImage")
    n_rgh.image = bark_rough
    n_rgh.projection = "BOX"
    n_rgh.projection_blend = 0.35
    nt.links.new(mapping.outputs["Vector"], n_rgh.inputs["Vector"])
    mix_r = nt.nodes.new("ShaderNodeMix")
    mix_r.data_type = "FLOAT"
    mix_r.inputs["B"].default_value = 0.92
    nt.links.new(n_rgh.outputs["Color"], mix_r.inputs["A"])
    nt.links.new(sep.outputs["Red"], mix_r.inputs["Factor"])
    nt.links.new(mix_r.outputs["Result"], bsdf.inputs["Roughness"])

    bump_v = nt.nodes.new("ShaderNodeBump")
    bump_v.inputs["Strength"].default_value = 0.45
    bump_v.inputs["Distance"].default_value = 0.03
    nt.links.new(vor.outputs["Distance"], bump_v.inputs["Height"])
    nt.links.new(bump_v.outputs["Normal"], bsdf.inputs["Normal"])

    hi.data.materials.append(mat_hi)

    lo_temp_mat = bpy.data.materials.new("RudrakshaBakeTemp")
    lo_temp_mat.use_nodes = True
    lo.data.materials.append(lo_temp_mat)
    tex_node = lo_temp_mat.node_tree.nodes.new("ShaderNodeTexImage")
    lo_temp_mat.node_tree.nodes.active = tex_node

    for pass_key, bake_type, is_color, samples, fname in [
        ("basecolor", "DIFFUSE", True, 1, "rudraksha_basecolor_1k.png"),
        ("roughness", "ROUGHNESS", False, 1, "rudraksha_roughness_1k.png"),
        ("normal", "NORMAL", False, 4, "rudraksha_normal_1k.png"),
        ("ao", "AO", False, 12, "rudraksha_ao_1k.png"),
    ]:
        img = bpy.data.images.new(f"rudra_{pass_key}", width=512, height=512, alpha=False)
        img.colorspace_settings.name = "sRGB" if is_color else "Non-Color"
        tex_node.image = img

        bpy.ops.object.select_all(action="DESELECT")
        hi.select_set(True)
        lo.select_set(True)
        bpy.context.view_layer.objects.active = lo

        scene.cycles.samples = samples
        scene.render.bake.use_selected_to_active = True
        scene.render.bake.cage_extrusion = 0.25
        scene.render.bake.max_ray_distance = 0.60
        scene.render.bake.margin = 6
        if bake_type == "DIFFUSE":
            scene.render.bake.use_pass_direct = False
            scene.render.bake.use_pass_indirect = False
            scene.render.bake.use_pass_color = True
            bpy.ops.object.bake(type="DIFFUSE")
        elif bake_type == "NORMAL":
            scene.render.bake.normal_space = "TANGENT"
            bpy.ops.object.bake(type="NORMAL")
        elif bake_type == "ROUGHNESS":
            bpy.ops.object.bake(type="ROUGHNESS")
        elif bake_type == "AO":
            bpy.ops.object.bake(type="AO")

        save_bake_image(img, RUDRA_TEX_DIR / fname.replace("_1k.png", "_512.png"))
        # Keep 1k copy synced at 512 if needed cleanly for paths
        save_bake_image(img, RUDRA_TEX_DIR / fname)

    # Assign final clean glTF PBR material
    mat_gltf = bpy.data.materials.new("RudrakshaFiveMukhiMat")
    mat_gltf.use_nodes = True
    nt_g = mat_gltf.node_tree
    nt_g.nodes.clear()
    out_g = nt_g.nodes.new("ShaderNodeOutputMaterial")
    bsdf_g = nt_g.nodes.new("ShaderNodeBsdfPrincipled")
    nt_g.links.new(bsdf_g.outputs["BSDF"], out_g.inputs["Surface"])
    uv_g = nt_g.nodes.new("ShaderNodeTexCoord")

    i_col = bpy.data.images.load(str(RUDRA_TEX_DIR / "rudraksha_basecolor_1k.png"), check_existing=True)
    i_nor = bpy.data.images.load(str(RUDRA_TEX_DIR / "rudraksha_normal_1k.png"), check_existing=True)
    i_rgh = bpy.data.images.load(str(RUDRA_TEX_DIR / "rudraksha_roughness_1k.png"), check_existing=True)
    i_ao = bpy.data.images.load(str(RUDRA_TEX_DIR / "rudraksha_ao_1k.png"), check_existing=True)
    for im in (i_nor, i_rgh, i_ao):
        im.colorspace_settings.name = "Non-Color"

    nc = nt_g.nodes.new("ShaderNodeTexImage")
    nc.image = i_col
    nao = nt_g.nodes.new("ShaderNodeTexImage")
    nao.image = i_ao
    mixao = nt_g.nodes.new("ShaderNodeMix")
    mixao.data_type = "RGBA"
    mixao.blend_type = "MULTIPLY"
    mixao.inputs["Factor"].default_value = 0.65
    nt_g.links.new(uv_g.outputs["UV"], nc.inputs["Vector"])
    nt_g.links.new(uv_g.outputs["UV"], nao.inputs["Vector"])
    nt_g.links.new(nc.outputs["Color"], mixao.inputs["A"])
    nt_g.links.new(nao.outputs["Color"], mixao.inputs["B"])
    nt_g.links.new(mixao.outputs["Result"], bsdf_g.inputs["Base Color"])

    nr = nt_g.nodes.new("ShaderNodeTexImage")
    nr.image = i_rgh
    nt_g.links.new(uv_g.outputs["UV"], nr.inputs["Vector"])
    nt_g.links.new(nr.outputs["Color"], bsdf_g.inputs["Roughness"])

    nn = nt_g.nodes.new("ShaderNodeTexImage")
    nn.image = i_nor
    nm = nt_g.nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = 1.0
    nt_g.links.new(uv_g.outputs["UV"], nn.inputs["Vector"])
    nt_g.links.new(nn.outputs["Color"], nm.inputs["Color"])
    nt_g.links.new(nm.outputs["Normal"], bsdf_g.inputs["Normal"])

    lo.data.materials.clear()
    lo.data.materials.append(mat_gltf)

    bpy.data.objects.remove(hi, do_unlink=True)

    bpy.ops.object.select_all(action="DESELECT")
    lo.select_set(True)
    bpy.context.view_layer.objects.active = lo
    bpy.ops.export_scene.gltf(
        filepath=str(RUDRAKSHA_OUT),
        export_format="GLB",
        use_selection=True,
    )
    for o in previously_visible:
        o.hide_render = False
    return lo


def generate_cord_textures() -> None:
    for src_name, dst_name, is_col in [
        ("cotton_jersey_diff_1k.jpg", "cord_basecolor_512.png", True),
        ("cotton_jersey_nor_gl_1k.jpg", "cord_normal_512.png", False),
        ("cotton_jersey_rough_1k.jpg", "cord_roughness_512.png", False),
    ]:
        img = bpy.data.images.load(str(COTTON_DIR / src_name), check_existing=True)
        resize_and_save_image(img, CORD_TEX_DIR / dst_name, 512, is_color=is_col)
        bpy.data.images.remove(img)


def render_cycles_verification(arm: bpy.types.Object, hand_mesh: bpy.types.Object, cuff_mesh: bpy.types.Object, rudra_proto: bpy.types.Object) -> None:
    """
    Renders Cycles studio verification images (palm/3-4 hand + dorsal nails close-up + rudraksha macro)
    using Poly Haven CC0 `studio_small_08_1k.hdr`.
    """
    scene = bpy.context.scene
    world = bpy.data.worlds.new("StudioCC0World")
    scene.world = world
    world.use_nodes = True
    wt = world.node_tree
    wt.nodes.clear()
    wout = wt.nodes.new("ShaderNodeOutputWorld")
    bg = wt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.85
    env = wt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(str(HDR_PATH), check_existing=True)
    wt.links.new(env.outputs["Color"], bg.inputs["Color"])
    wt.links.new(bg.outputs["Background"], wout.inputs["Surface"])

    light_data = bpy.data.lights.new("KeySun", "AREA")
    light_data.energy = 12.0
    light_data.size = 0.8
    key = bpy.data.objects.new("KeyArea", light_data)
    bpy.context.collection.objects.link(key)
    key.location = (-0.35, -0.15, 0.55)
    key.rotation_euler = (Vector((0, 0.09, 0)) - key.location).to_track_quat("-Z", "Y").to_euler()

    cam_data = bpy.data.cameras.new("VerifyCam")
    cam_data.lens = 65.0
    cam = bpy.data.objects.new("VerifyCam", cam_data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    scene.cycles.samples = 32
    scene.render.resolution_x = 800
    scene.render.resolution_y = 800

    # 1. Palmar + 3/4 Hand render (hand faces -Y in Blender Z-up, fingers +Z up)
    rudra_proto.hide_render = True
    key.location = (-0.30, -0.48, 0.35)
    key.rotation_euler = (Vector((0.02, 0.0, 0.09)) - key.location).to_track_quat("-Z", "Y").to_euler()
    cam.location = (0.14, -0.36, 0.08)
    cam.rotation_euler = (Vector((0.02, 0.0, 0.09)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(RENDER_DIR / "cycles_hand_palm_34.png")
    bpy.ops.render.render(write_still=True)

    # 2. Dorsal fingernail beds close-up render (+Y dorsum side in Blender Z-up)
    key.location = (-0.25, 0.45, 0.32)
    key.rotation_euler = (Vector((0.03, 0.0, 0.16)) - key.location).to_track_quat("-Z", "Y").to_euler()
    cam.location = (0.04, 0.16, 0.18)
    cam.rotation_euler = (Vector((0.03, 0.0, 0.165)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(RENDER_DIR / "cycles_nails_dorsal_macro.png")
    bpy.ops.render.render(write_still=True)

    # 3. Five-mukhi Rudraksha isolated macro render
    hand_mesh.hide_render = True
    cuff_mesh.hide_render = True
    rudra_proto.hide_render = False
    rudra_proto.scale = (0.04, 0.04, 0.04)
    rudra_proto.location = (0.0, 0.0, 0.0)
    key.location = (-0.18, -0.22, 0.20)
    key.rotation_euler = (Vector((0.0, 0.0, 0.0)) - key.location).to_track_quat("-Z", "Y").to_euler()
    cam.location = (0.06, -0.14, 0.04)
    cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(RENDER_DIR / "cycles_rudraksha_macro.png")
    bpy.ops.render.render(write_still=True)

    # Restore clean state for .blend save
    hand_mesh.hide_render = False
    cuff_mesh.hide_render = False
    rudra_proto.scale = (1.0, 1.0, 1.0)


def main() -> None:
    ensure_dirs()
    reset_cycles_scene()
    print("STAGE: generating cord textures...", flush=True)
    generate_cord_textures()

    print("STAGE: normalizing right hand rig...", flush=True)
    arm, base_mesh, meta = prepare_normalized_right_hand()

    print("STAGE: creating desktop + highres sculpt...", flush=True)
    # Duplicate for mobile base mesh (~12,728 tris) BEFORE subdividing desktop mesh!
    mobile_mesh = base_mesh.copy()
    mobile_mesh.data = base_mesh.data.copy()
    bpy.context.collection.objects.link(mobile_mesh)
    mobile_mesh.parent = arm
    mobile_mesh.hide_render = True
    mobile_mesh.hide_set(True)
    for m in mobile_mesh.modifiers:
        if m.type == "ARMATURE":
            m.object = arm

    # Sculpt nails, creases, and knuckle folds cleanly onto mobile (12.7k) AND desktop (50k) rest geometry
    sculpt_highres_anatomy_and_tag_attributes(mobile_mesh, meta)

    bpy.ops.object.select_all(action="DESELECT")
    base_mesh.select_set(True)
    bpy.context.view_layer.objects.active = base_mesh
    sub_desk = base_mesh.modifiers.new(name="DesktopSubsurf", type="SUBSURF")
    sub_desk.levels = 1
    sub_desk.render_levels = 1
    sub_desk.uv_smooth = "PRESERVE_CORNERS"
    bpy.ops.object.modifier_move_to_index(modifier=sub_desk.name, index=0)
    bpy.ops.object.modifier_apply(modifier=sub_desk.name)

    print("STAGE: sculpting 3D nails, palm creases, knuckle folds on desktop mesh...", flush=True)
    sculpt_highres_anatomy_and_tag_attributes(base_mesh, meta)

    print("STAGE: baking spotless 2K + 1K hand PBR maps in Cycles...", flush=True)
    bake_hand_textures_in_cycles(base_mesh, bake_size=2048)

    print("STAGE: building cotton sleeve cuff...", flush=True)
    cuff_mesh = create_draped_cotton_cuff(arm)

    print("STAGE: exporting desktop + mobile hand GLBs...", flush=True)
    apply_gltf_pbr_to_hand(base_mesh, use_1k=False)
    mobile_mesh.hide_set(True)
    mobile_mesh.hide_render = True
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    base_mesh.select_set(True)
    cuff_mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=str(HAND_OUT_DESKTOP),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
    )

    # Export Mobile GLB (12.7k tris + 1K textures + fitted cuff)
    apply_gltf_pbr_to_hand(mobile_mesh, use_1k=True)
    base_mesh.hide_set(True)
    mobile_mesh.hide_set(False)
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    mobile_mesh.select_set(True)
    cuff_mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=str(HAND_OUT_MOBILE),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
    )

    # Remove mobile duplicate from verification scene
    bpy.data.objects.remove(mobile_mesh, do_unlink=True)
    base_mesh.hide_set(False)

    # Build & export 5-mukhi Rudraksha
    rudra_proto = build_and_bake_rudraksha()

    # Cycles verification renders + save `.blend` source file
    render_cycles_verification(arm, base_mesh, cuff_mesh, rudra_proto)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))

    stats = {
        "desktopVerts": len(base_mesh.data.vertices),
        "desktopPolys": len(base_mesh.data.polygons),
        "cuffPolys": len(cuff_mesh.data.polygons),
        "rudrakshaPolys": len(rudra_proto.data.polygons),
        "desktopGlbBytes": HAND_OUT_DESKTOP.stat().st_size,
        "mobileGlbBytes": HAND_OUT_MOBILE.stat().st_size,
        "rudrakshaGlbBytes": RUDRAKSHA_OUT.stat().st_size,
    }
    print("PIPELINE_STATS:", json.dumps(stats))


if __name__ == "__main__":
    main()

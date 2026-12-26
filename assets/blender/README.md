# Blender Asset Pipeline (`Phase 17A.50`)

This folder contains the reproducible Blender Python build script for sculpting,
shader setup, texture baking, and GLB export of:

- `public/models/maharaj-japa-hand.glb` (anatomical right hand preserving bone hierarchy `hand_r -> {thumb,index,middle,ring,pinky}_01..03_r`)
- `public/models/rudraksha-five-mukhi.glb` (sculpted 5-mukhi Rudraksha seed)
- `public/textures/hand/` (2K skin/nail PBR maps)
- `public/textures/rudraksha/` (1K botanical seed PBR maps)

## Running Locally

Requires Blender 4.0+ installed locally:

```powershell
blender --background --python assets/blender/build_maharaj_japa_assets.py
```

Note: Do not replace `public/models/anatomical-hand.glb` in runtime components
until the exported Blender models pass full visual & regression inspection.

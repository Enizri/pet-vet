# 015 — Source & host realistic dog/cat 3D models (GLB)

- Status: solved 2026-07-07 — realistic Labrador from the user-purchased pack `uploads_files_6303711_Labrador` (glTF v1 variant, harness mesh stripped, vertex-color game data removed, Draco+WebP optimized to 2.8MB) uploaded as dog.glb; placeholder cat.glb deleted by user decision — 3D is dog-only until a cat model is sourced (petModels.ts has no Cat entry). See CREDITS.md.
- Goal: one realistic dog GLB + one realistic cat GLB, hosted at public URLs, for the 3D home hero card (016). Real sourced assets only — no self-made geometry.
- Selection criteria: downloadable glTF/GLB, ≤ ~15MB / ≤ ~200k tris (WebView-friendly), CC0 or CC-BY, realistic look, ideally with embedded idle animation (needed by 017).
- Candidates (Sketchfab, free account needed to download):
  - Cat: "Realistic Cat 3D Model" (picanco.felipe) — https://sketchfab.com/3d-models/realistic-cat-3d-model-9cf0d4d9c380433e9ae04b05d2397368
  - Cat (animated, CC-BY): "An Animated Cat" (Evil_Katz) — https://sketchfab.com/3d-models/an-animated-cat-aec25699660043a29595f9572149d1e8
  - Cat (animated, CC-BY): "Bicolor Cat" (kenchoo) — https://sketchfab.com/3d-models/bicolor-cat-e623a618ca344a8393d7ba4d63ec23cf
  - Dog: pick from https://sketchfab.com/tags/dog with downloadable + animated + CC filters
- How to test: `curl -I <hosted-url>` returns 200 with model/gltf-binary or octet-stream; file opens in https://gltf-viewer.donmccurdy.com/ and looks right.
- Fix: download chosen GLBs, upload as `dog.glb` / `cat.glb` to public Supabase Storage bucket `pet-models`, record author + model URL + license in CREDITS.md (CC-BY requires attribution).
- Files: CREDITS.md, src/lib/petModels.ts (URL constants)

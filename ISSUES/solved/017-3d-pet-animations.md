# 017 — Animations for 3D pet hero

- Status: open (do after 015 + 016)
- Goal: bring the 3D pet to life — idle animation playing on the model, subtle card entrance, gentle auto-rotate until first touch.
- How to test: home hero cat/dog visibly idles (breathing/tail); card fades/slides in on first render; model slowly rotates until user touches it, then user controls.
- Fix: model-viewer `autoplay` + `animation-name` for embedded GLB animation (015 must pick animated models); `auto-rotate auto-rotate-delay` built-ins; entrance via existing react-native-reanimated 4.3.1 (FadeInDown or similar) — no new deps.
- Files: src/components/PetModel3D.tsx, src/app/(tabs)/home.tsx

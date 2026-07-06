# 003 — Tab slide animation can flash blank screens

- Status: solved 2026-07-06
- Symptom: swapping tabs quickly sometimes flashes a fully blank screen during the slide.
- Cause: custom `sceneStyleInterpolator` translates scenes by ±full screen width with no clamp and no opacity (stock `shift` is ±50px + fade), so interrupted-transition jank parks/flashes a scene off-screen. `WIDTH` also captured once at module load via `Dimensions.get`.
- Fix: keep the slide feel; move config into component, use `useWindowDimensions()`, add `extrapolate: 'clamp'`. Fallback if blanks persist: delete the custom interpolator and keep stock `animation: 'shift'` (one-line revert).
- Files: src/app/(tabs)/_layout.tsx

# 003 — Tab slide animation can flash blank screens

- Status: solved 2026-07-06; recurred, re-solved 2026-07-08 via documented fallback
- Symptom: swapping tabs quickly sometimes flashes a fully blank screen during the slide.
- Cause: custom `sceneStyleInterpolator` translates scenes by ±full screen width with no clamp and no opacity (stock `shift` is ±50px + fade), so interrupted-transition jank parks/flashes a scene off-screen. `WIDTH` also captured once at module load via `Dimensions.get`. Clamp proved insufficient: interrupted transitions park the focused scene's progress at ±1 (per-route Animated.Values in useAnimatedHashMap are never reset; native-driven, only re-driven on the next index change) — at ±width that is a fully blank tab until the next navigation.
- Fix: keep the slide feel; move config into component, use `useWindowDimensions()`, add `extrapolate: 'clamp'`. Fallback if blanks persist: delete the custom interpolator and keep stock `animation: 'shift'` (one-line revert). Recurrence fix: took the fallback — deleted custom sceneStyleInterpolator + transitionSpec, stock animation: 'shift' (150ms, ±50px + cross-fade). 004's 350ms fling debounce stays.
- Files: src/app/(tabs)/_layout.tsx

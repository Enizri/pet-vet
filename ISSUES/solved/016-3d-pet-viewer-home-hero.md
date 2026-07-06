# 016 — 3D pet viewer replaces photo on home hero card

- Status: solved (2026-07-06) — verified in Expo Go on iPhone 17 Pro Max sim: 3D dog renders in hero, drag orbits, overlay intact. Model files come from 015 (currently placeholders; swapping bucket files needs no code change).
- Goal: when pet species is Dog or Cat, home hero card shows an interactive 3D model (press-drag orbit 360°, inertia) instead of the photo. Species Other / missing model keeps the old photo/paw card.
- Approach: Google `<model-viewer>` inside `react-native-webview` (works in Expo Go; expo-gl+r3f flaky on SDK 56, filament needs dev builds).
- How to test: Expo Go → pet with species Cat shows 3D cat, drag rotates smoothly; switch to Dog shows dog; Other shows old card; tapping VIEW PROFILE navigates while dragging the model does not; airplane mode falls back gracefully (no white WebView).
- Fix: `npx expo install react-native-webview`; new `src/components/PetModel3D.tsx` rendering inline HTML with model-viewer CDN script (`camera-controls disable-zoom interaction-prompt="none"`, transparent bg, scrollEnabled=false); in home.tsx move navigation from the whole-card Pressable to the VIEW PROFILE pill so the WebView owns drag gestures.
- Files: src/components/PetModel3D.tsx, src/app/(tabs)/home.tsx, src/lib/petModels.ts, package.json

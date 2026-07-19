# 014 — Tab fling may conflict with horizontal scrollers

- Status: open (needs on-device repro — deliberately not fixed blind)
- Symptom: swiping the time-slot row in Appointments might trigger a tab change instead of (or as well as) scrolling.
- Cause: `Gesture.Fling` wraps the whole tab navigator; RNGH fling recognizes independently of a native ScrollView's pan, so a fast horizontal drag can fire both.
- How to test: on a device/simulator, open Appointments and flick the time-slot row fast left/right several times. Bug = tab changes. Note: the 350ms debounce from ticket 004 already softens repeated firing.
- Fix (ready if reproduced): give the time-slot ScrollView an RNGH native gesture (`Gesture.Native()` via a shared ref or use RNGH's ScrollView export) and chain the fling with `.requireExternalGestureToFail(...)` so scrolling wins; requires passing a gesture ref from the tabs layout into the screen (context or module-level ref).
- Files: src/app/(tabs)/_layout.tsx, src/app/(tabs)/appointments.tsx

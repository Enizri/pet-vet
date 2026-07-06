# 014 — Tab fling may conflict with horizontal scrollers

- Status: open (needs repro after 004 lands)
- Symptom: swiping the time-slot row in Appointments might trigger a tab change instead of scrolling.
- Cause: `Gesture.Fling` wraps the whole tab navigator; RNGH fling is non-blocking but fast swipes may fire both.
- Fix (planned): re-test after 003/004; if reproducible, make the fling `requireExternalGestureToFail` or raise its velocity threshold.
- Files: src/app/(tabs)/_layout.tsx

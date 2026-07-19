# 004 — Fling gesture uses stale tab index

- Status: solved 2026-07-06
- Symptom: rapid swipes can navigate to the wrong tab or double-navigate mid-animation (amplifies 003).
- Cause: current index derived from `useSegments()` at render time — stale during transitions and `-1` on unknown segments; no guard against firing while a 300ms transition is in flight.
- Fix: compute index inside `go()` at fire time, guard `-1`, debounce ~350ms between navigations.
- Files: src/app/(tabs)/_layout.tsx

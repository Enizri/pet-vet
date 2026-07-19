# 002 — Fake pull-to-refresh

- Status: solved 2026-07-06
- Symptom: pulling to refresh never shows a spinner; no feedback that a refresh happened.
- Cause: every tab passes `refreshing={false}` hardcoded to `RefreshControl`.
- Fix: `useLoad` gains `refreshing` state + `refresh()` wrapper; screens pass `refreshing={refreshing} onRefresh={refresh}`.
- Files: src/lib/useLoad.ts, src/app/(tabs)/home.tsx, pets.tsx, appointments.tsx, more.tsx

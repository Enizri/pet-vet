# 001 — useLoad swallows loader errors

- Status: solved 2026-07-06
- Symptom: tab sometimes renders its empty state ("Add your first pet", empty chat, "Good morning, there") instead of data — looks like the screen "didn't load". Primary cause of the blank-tab complaint.
- Cause: `useLoad` sets `error` on loader rejection but no screen renders it; `data` stays null and screens gate only on `loading && !data`, so a failed first load falls through to the empty-state body. `pet/[id].tsx` load effect is an unhandled rejection (spinner forever).
- Fix: add `ErrorView` component with retry; gate `error && !data` in all 5 tab screens; try/catch the pet form load effect.
- Files: src/lib/useLoad.ts, src/components/ErrorView.tsx, src/app/(tabs)/*.tsx, src/app/pet/[id].tsx

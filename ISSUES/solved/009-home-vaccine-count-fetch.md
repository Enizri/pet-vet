# 009 — Home fetches full care events for a boolean

- Status: solved 2026-07-06
- Symptom: none visible; wasted fetch + misleading `vaccineCount` name (used only as > 0).
- Cause: Home loads all care events to compute a count rendered as "Current"/"—".
- Fix: rename to `hasVaccines: boolean` (`events.some`); keep the fetch with a `ponytail:` note (head-count query not worth an api fn for one cell).
- Files: src/app/(tabs)/home.tsx

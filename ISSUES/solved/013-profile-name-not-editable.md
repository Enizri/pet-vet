# 013 — Profile name not editable

- Status: solved 2026-07-06
- Symptom: More tab shows the profile row read-only; no way to fix a typo in your name.
- Cause: no edit UI. Note: `updateProfile()` already exists unused in src/lib/api.ts.
- Fix (planned): simple edit-name screen or inline alert-prompt from the profile row.
- Files: src/app/(tabs)/more.tsx, src/lib/api.ts

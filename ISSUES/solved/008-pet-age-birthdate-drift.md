# 008 — Pet birthdate drifts on every save

- Status: solved 2026-07-06
- Symptom: editing a pet without touching Age (e.g. only weight) shifts the stored birthdate each save.
- Cause: form derives whole-year Age from birthdate on load, then re-derives birthdate from that truncated Age on save — lossy roundtrip.
- Fix: remember seeded age+birthdate; keep the exact stored birthdate when Age untouched, recompute only when edited.
- Files: src/app/pet/[id].tsx

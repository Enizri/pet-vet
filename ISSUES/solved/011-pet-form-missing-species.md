# 011 — Pet form has no Species field

- Status: solved 2026-07-06
- Symptom: cat/bird owners can't record species; every pet is a Dog.
- Cause: form never exposes the `species` column.
- Fix (planned): species selector in the pet form (reuse the Sex-style pill pattern).
- Files: src/app/pet/[id].tsx

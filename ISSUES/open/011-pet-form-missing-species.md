# 011 — Pet form has no Species field

- Status: open (feature, not a bug — DB defaults `species='Dog'`, nothing broken)
- Symptom: cat/bird owners can't record species; every pet is a Dog.
- Cause: form never exposes the `species` column.
- Fix (planned): species selector in the pet form (reuse the Sex-style pill pattern).
- Files: src/app/pet/[id].tsx

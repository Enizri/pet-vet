# 012 — Cannot change the primary pet

- Status: open (feature — multi-pet management borders deferred scope, VISION §6)
- Symptom: first pet created is primary forever; Home hero and Pets tab always lead with it.
- Cause: `is_primary` set only on first create; no UI to move it.
- Fix (planned): "Make primary" action on pet profile; unset old primary + set new (needs a small api fn or transaction-ish two updates).
- Files: src/app/pet/[id].tsx, src/lib/api.ts

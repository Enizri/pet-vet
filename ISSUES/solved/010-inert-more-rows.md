# 010 — More tab has inert controls

- Status: solved 2026-07-06
- Symptom: Notifications switch toggles but persists nowhere and controls nothing; Help & Support row has a chevron but does nothing.
- Cause: placeholder UI shipped as if functional.
- Fix: delete the Notifications switch (push notifications are explicitly deferred — a fake toggle is worse than absence); wire Help & Support to a contact alert. Profile row stays read-only (see 013).
- Files: src/app/(tabs)/more.tsx

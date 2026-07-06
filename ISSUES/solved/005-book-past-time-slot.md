# 005 — Can book past time slots

- Status: solved 2026-07-06
- Symptom: booking today at 9:00 AM in the afternoon succeeds; default selected slot may already be in the past.
- Cause: date/time pickers never compare against now; default `timeIdx=1` is static.
- Fix: disable past pills, hard guard in `onRequest()` (alert + return), default `timeIdx` = first future slot today.
- Files: src/app/(tabs)/appointments.tsx

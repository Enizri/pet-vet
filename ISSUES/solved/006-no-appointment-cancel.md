# 006 — No way to cancel an appointment

- Status: solved 2026-07-06
- Symptom: a booked visit can never be backed out of; a cancelled row (if one existed) would show a "Completed" badge in Recent Visits.
- Cause: schema has `status='cancelled'` but no API function or UI path sets it; `recent` filter doesn't exclude cancelled.
- Fix: `cancelAppointment(id)` in api.ts; tap upcoming row → destructive confirm → cancel + reload; exclude cancelled from Recent.
- Files: src/lib/api.ts, src/app/(tabs)/appointments.tsx

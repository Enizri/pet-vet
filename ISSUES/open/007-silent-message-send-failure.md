# 007 — Message send failure is silent

- Status: open
- Symptom: send fails (offline) → the optimistic bubble silently vanishes; message text is lost with no feedback.
- Cause: `send()` catch only removes the optimistic bubble.
- Fix: also restore the draft and show "Message not sent" alert. (ScrollView vs FlatList judged fine for the MVP-sized thread — no change.)
- Files: src/app/(tabs)/messages.tsx

# Changelog

## 2026-07-17 — role-based appointments (client + vet)

Split the app into two role-based experiences focused on appointments. Role is
chosen at signup (`profiles.role`) and `app/index.tsx` routes to the matching UI.

### Backend (`supabase/migrations/0002_roles_slots.sql`)

- `profiles.role` (`client` | `vet`) + vet fields (`specialty`, `clinic_name`);
  `handle_new_user` now reads the role from signup metadata
- New `availability_slots` table (vet-owned open/booked/blocked times)
- `appointments` gains `vet_id` + `slot_id`; status adds `no_show`
- `messages` reworked into a client↔vet thread (`vet_id`, sender `client`/`vet`)
- `book_appointment()` RPC (security definer) claims an open slot atomically
- Cross-role RLS: a vet reads only the appointments/pets/clients tied to their bookings

### App

- New `(client)` (Book / My Visits / Messages / More) and `(vet)`
  (Appointments / Schedule / Messages / Profile) route groups, each with its own tab bar
- Client books against real vet availability; vet manages slots, sets visit outcome +
  note, and messages the client; shared `chat/[peerId]` used by both sides
- Removed the old single-role `(tabs)` app (Home dashboard, canned care-team replies)

### Responsive web

- `web.output` set to `single` (SPA) — `static` server-rendered routes in Node and
  crashed on the Supabase client's `window`/AsyncStorage access at import.
- Responsive layout (`src/lib/responsive.ts`, 820px breakpoint): desktop web gets a
  left sidebar nav + centered max-width content; narrow widths keep the phone bottom-tab
  layout. `TabBar` renders sidebar-vs-bottom; `Screen` handles the offset + centering.

### Notes

- Run `0002_roles_slots.sql` after `0001_init.sql`, then re-seed with two demo users
  (`demo@preferredpaws.app` + `vet@preferredpaws.app`). See README.

## 2026-07-15 — 3D pet viewer moved off main

The interactive 3D pet viewer is no longer on `main`. It now lives on a separate
testing branch so production stays photo-only and 3D isn't exposed to clients.

### main (production) — 3D removed

- Deleted 3D components: `PetModel3D`, `PetHero3D`, `PetModelFullscreen`, `CtrlPill`
- Removed `src/lib/petModels.ts` and Supabase migration `0002_pet_models_bucket.sql`
- Unwired 3D from `home.tsx` and `PetHeroPhoto.tsx` (no more "3D" toggle / fullscreen)
- Dropped the `react-native-webview` dependency
- Cleaned 3D docs (`CREDITS.md`, `ISSUES/solved/015-017`, README/AGENTS notes)

### feat/3d-lab — testing branch

- Full 3D pet viewer preserved here for experiments and new examples
- Not exposed to clients; base 3D work off this branch

### Notes

- After pulling `main`, run `npm install` (webview was removed) and restart Metro
  with `npx expo start -c`.

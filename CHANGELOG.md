# Changelog

## 2026-07-17 — vet 6-digit code gate on first app open

New clients now enter their vet's unique 6-digit code the first time they
open the app, before signing in, which pre-selects that vet as their default
in the booking flow.

- Every vet profile gets a permanent `vet_code`, generated at signup
  (`supabase/migrations/0006_vet_code.sql`); backfills existing vet rows
  (including the seed vet, now `482910`).
- New `(auth)/vet-code` screen + `VetSelectionProvider` (`src/lib/vetSelection.tsx`)
  remembers the choice locally and gates `src/app/index.tsx` ahead of the
  existing session check.
- `useClientBooking` pre-selects the gate's vet in `book.tsx`, but the client
  can still browse and book with any other vet exactly as before.
- Login screen adds a "Not your vet? Change code" link back to `vet-code`,
  which now shows a "Cancel" option (`router.back()`) once the gate has
  already been completed once.
- `(auth)/_layout` now redirects to `vet-code` whenever no vet is chosen yet,
  even if `login`/`signup` was reached directly, so the gate can't be skipped.

## 2026-07-17 — automatic version bump + tag on merge to main

Merging to `main` now releases itself instead of waiting on a manually pushed
tag.

- New `.github/workflows/version-bump.yml`: on push to `main`, reads
  Conventional Commit subjects (`feat`/`fix`/`perf`/breaking) since the last
  `v*` tag, computes the next semver, bumps `package.json` + `app.json`,
  commits (`chore(release): vX.Y.Z [skip ci]`), tags, and pushes.
- That tag push triggers the existing `.github/workflows/release.yml`
  unchanged — GitHub Release + Discord notification still come from the
  newest `CHANGELOG.md` section, verbatim.
- The bump step now hard-fails if `CHANGELOG.md` has no new section since the
  last tag, turning the changelog convention (rule 10) into an enforced
  release gate rather than a norm.
- A merge whose commits carry no recognized prefix bumps nothing and tags
  nothing — silent no-release is intentional for docs/chore-only merges.

### Notes

- Requires a repo secret `RELEASE_TOKEN` (PAT with push access to `main`) —
  `GITHUB_TOKEN` pushes don't trigger downstream workflows, so without it the
  tag would be pushed but `release.yml` would never fire.
- If `main` has branch protection, the PAT's account needs a bypass allowance
  for the push-restriction rule, or the auto-push will be rejected.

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

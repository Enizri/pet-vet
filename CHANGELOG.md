# Changelog

## [0.6.0](https://github.com/Enizri/pet-vet/compare/v0.5.1...v0.6.0) (2026-07-20)


### Features

* add English↔Hebrew language switcher with i18n + RTL ([5fc68ed](https://github.com/Enizri/pet-vet/commit/5fc68ed93ad49de377df44c4f389e733f7612cba))
* **client:** dial focus hierarchy with per-tab colors ([7208230](https://github.com/Enizri/pet-vet/commit/7208230ccad3bfa6142c2177c6042f1c45eec2ab))
* **client:** dial tab bar + full-bleed home hero ([3810a3c](https://github.com/Enizri/pet-vet/commit/3810a3cbf48255d302ee61a20df80d5c75879c0b))
* **client:** redesign client end — dial tab bar, glass background, booking wizard, i18n ([2b69c01](https://github.com/Enizri/pet-vet/commit/2b69c018fdd32a52d09c21973336554146c9769c))
* **client:** shared screen background with glass cards ([1c4b70d](https://github.com/Enizri/pet-vet/commit/1c4b70d83a145544479e341d7286735e0d8f2ee0))
* **client:** stage appointment booking into a wizard ([66b358d](https://github.com/Enizri/pet-vet/commit/66b358d8eb05326e24ca340dc0977ebb06a47da5))
* keep language switcher in settings only, drop from welcome ([c0562b5](https://github.com/Enizri/pet-vet/commit/c0562b562d2bf62a643d7994146aa3e8ef2bffcd))

## [0.5.1](https://github.com/Enizri/pet-vet/compare/v0.5.0...v0.5.1) (2026-07-20)


### Bug Fixes

* make release-please Discord notification best-effort ([f9d3002](https://github.com/Enizri/pet-vet/commit/f9d30026a789487e5584446f85c8110c3956c793))
* surface rejected vet code instead of silently routing to client app ([a4b9417](https://github.com/Enizri/pet-vet/commit/a4b94178b25683f97a34c323ebca23f5cfe8774e))
* surface rejected vet code instead of silently routing to client app ([d65cfc5](https://github.com/Enizri/pet-vet/commit/d65cfc50d59cabb42ee85a11d8a19e9118e0d183))

## [0.5.0](https://github.com/Enizri/pet-vet/compare/v0.4.0...v0.5.0) (2026-07-20)


### Features

* **auth:** light vet signup, sign-out to login, remember me, paw loader ([7827604](https://github.com/Enizri/pet-vet/commit/78276048a7104b6f2b2856cf96b287cfdddf6518))
* **auth:** luxe login crest + warm signup wash ([4bac956](https://github.com/Enizri/pet-vet/commit/4bac956d829dd79bb0b9607b5005a394d6bf6fae))
* **auth:** route login's create-account to welcome role chooser ([196dc71](https://github.com/Enizri/pet-vet/commit/196dc717f396a099f4dcc7a7154c1cde0ef4e044))
* onboarding v1 — welcome, role routing, auth polish ([e3c0a7a](https://github.com/Enizri/pet-vet/commit/e3c0a7ae203907aaf31f238bf5259cfb8b2563df))
* **onboarding:** editorial luxe welcome + role cards ([bc1dbc9](https://github.com/Enizri/pet-vet/commit/bc1dbc96ee532c1e6eacc09bd22525c49420fd86))
* **onboarding:** vet front door with pill sweep reveal ([adf3b6d](https://github.com/Enizri/pet-vet/commit/adf3b6d439d3c07d9a25650c3dee75b3b2dc62e4))
* **onboarding:** video background on welcome ([62c8aea](https://github.com/Enizri/pet-vet/commit/62c8aea6ed439285f1be9a1df35d0d44a20abd4c))
* welcome and route screens login changes ([20aa5c6](https://github.com/Enizri/pet-vet/commit/20aa5c6f4807b07eb47538e12a5e0918a5348352))

## [0.4.0](https://github.com/Enizri/pet-vet/compare/v0.3.1...v0.4.0) (2026-07-19)


### Features

* **auth:** role-based onboarding with 6-digit vet codes ([37bd982](https://github.com/Enizri/pet-vet/commit/37bd982eb5ec6be0fe63bb6429324f03e37e9c76))
* **booking:** double-book guard, taken-slot display, vet cancel/complete ([882c268](https://github.com/Enizri/pet-vet/commit/882c2682e57ce20001ccdfbabae8ed2c48759f8a))

## [0.3.1](https://github.com/Enizri/pet-vet/compare/v0.3.0...v0.3.1) (2026-07-19)

### Bug Fixes

- **ci:** set GH_REPO so Discord release notify resolves the repo ([c0862e3](https://github.com/Enizri/pet-vet/commit/c0862e3e0872fe110d5f771634667825f69bb88b))
- **ci:** set GH_REPO so Discord release notify resolves the repo ([55812da](https://github.com/Enizri/pet-vet/commit/55812da795871f034cdd543b8dce5744e6566d36))

## [0.3.0](https://github.com/Enizri/pet-vet/compare/v0.2.0...v0.3.0) (2026-07-19)

### Features

- bind clients to one vet via 6-digit code (issue [#8](https://github.com/Enizri/pet-vet/issues/8)) ([99c843e](https://github.com/Enizri/pet-vet/commit/99c843e1ea52240bfb6152e90a057756a66bc165))
- bind clients to one vet via 6-digit code (issue [#8](https://github.com/Enizri/pet-vet/issues/8)) ([d68e1d5](https://github.com/Enizri/pet-vet/commit/d68e1d56f04c9b7a0ea714bbea183f11a785cf20))

## 2026-07-19 — hard client↔vet binding via the 6-digit code (issue #8)

The 6-digit vet code stops being a cosmetic default and becomes the
authorization boundary. A client is now bound to exactly one vet
(`profiles.selected_vet_id`), enforced server-side by RLS — they can read only
that vet, see only that vet's open slots, and can only book with them.

- **Fixes the login lock-out.** The old flow walled off _login and signup_
  behind the code gate on first open, so a vet — whose code is generated at
  signup — could never get past it (chicken-and-egg), and code-less new clients
  were stuck too. The gate now runs _after_ login and _only_ for a client with
  no vet yet; vets and signup are never gated.
- New `supabase/migrations/0007_client_vet_binding.sql`:
  `profiles.selected_vet_id`; a `bind_vet(code)` security-definer RPC that
  validates the code and writes the caller's binding (clients no longer have
  blanket read on vet rows, so the lookup moved server-side); `my_vet_id()`
  helper; RLS so a client reads only their bound vet and that vet's open slots;
  and `book_appointment` now rejects any slot that isn't the bound vet's.
- Client app: `bindVet()` replaces `getVetByCode`/`listVets` (both removed);
  `book.tsx` shows the bound vet as a fixed card instead of a vet picker;
  `useClientBooking` takes the bound `vetId` instead of resolving a default.
- Removed `src/lib/vetSelection.tsx` (the AsyncStorage gate) and its provider —
  the binding lives on the profile now. Dropped the pre-auth "Change code" link
  on the login screen (it required a session to work).

### Notes

- **Run `supabase/migrations/0007_client_vet_binding.sql` against the DB**
  before shipping — the app reads `selected_vet_id` and calls `bind_vet`, both
  of which it creates. Re-run `seed.sql` to bind the demo client to the demo vet.
- Existing clients created before this migration have `selected_vet_id = null`
  and will hit the code gate on next open — expected.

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

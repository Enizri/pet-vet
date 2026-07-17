# Changelog

## 2026-07-17 — client / vet role split (`feat/onboarding-role-split`)

Two audiences behind one role gate. `profiles.role` is `client` or `vet`; the
pre-login welcome screen swaps copy and CTAs per audience but never sets a role.

### App

- `(auth)/welcome.tsx` — new front door. Pet Owner / Veterinary segment: owners
  get Create Account + Sign In, vets get Sign In only.
- `(vet)/` — new tab group: Schedule, Clients, Account. `(tabs)/` stays the
  client app; `index.tsx` routes by role and waits for it to resolve.
- Booking now has a vet picker and **refuses when no vet exists** — an
  appointment with no `vet_id` is invisible to every vet.
- `errorMessage()` reads `.message` off supabase's plain error objects instead
  of rendering them "[object Object]".

### Database — `0002_roles.sql`

- `profiles.role`, `appointments.vet_id`, vet **read-only** policies (additive;
  the 0001 owner policies are untouched and OR with them).
- A vet's clients are derived from `appointments.vet_id` — no join table.
- Explicit grants so the migration stands on its own on a local stack.

### Provisioning — required before deploy

There is no self-serve vet signup: `handle_new_user` hardcodes `client`. Create
the vet, then promote by hand — **before** applying the migration to production,
or clients cannot book:

```sql
update public.profiles set role = 'vet' where id = '<uuid>';
```

### Notes

- `supabase start` now works (`supabase/config.toml` added). `db.seed` is off:
  `seed.sql` needs `demo@preferredpaws.app` to exist first.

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

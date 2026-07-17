.# AGENTS.md

Working guide for AI agents (Claude Code, Cursor, Codex) in this repo.
`CLAUDE.md` points here; this is the canonical instruction file.

## What this is

**Pet-vet** — a concierge veterinary care app. React Native + Expo
(TypeScript) client talking **directly** to Supabase (Postgres + Auth +
Storage). **No backend server.** Postgres Row-Level Security is the whole
authorization layer.

- Product vision & MVP scope → [`VISION.md`](VISION.md)
- System design & data flow → [`ARCHITECTURE.md`](ARCHITECTURE.md)
- Setup (Supabase + app) → [`README.md`](README.md)

## Stack

Expo SDK 56 · React 19 · React Native 0.85 · expo-router (file routes, typed) ·
`@supabase/supabase-js` · TypeScript `strict`. Fonts: Cormorant Garamond +
Mulish. Icons: lucide-react-native.

## Commands

```bash
npm run typecheck   # tsc --noEmit  — run before declaring done
npm run lint        # expo lint
npm start           # expo start  (npm run ios | android | web)
```

There is no test suite. `typecheck` is the gate.

## Repo map

```
src/
  app/            expo-router routes (thin screens — data via hooks, UI via components)
    index.tsx     the role gate: → (auth) | (tabs) | (vet)
    (auth)/       welcome (role-aware front door), login, signup
    (tabs)/       CLIENT app: home, pets, appointments, messages, more + custom TabBar
    (vet)/        VET app: schedule, clients, account
    pet/[id].tsx  pet create/edit (id="new" creates) with photo upload
    _layout.tsx   fonts + AuthProvider + Stack + splash gate
  components/
    ui/           presentational primitives (Card, Badge, Button, Screen, TabBar, …)
    home/ appointments/ pets/ pet-form/ messages/ more/ auth/   feature components
  hooks/          screen data + business logic (useHomeData, useAppointmentBooking, usePetForm, useChat)
  lib/
    api/          data-access gateway split by domain (index re-exports all)
    supabase, auth, useLoad, theme, icons, types, services, format,
    booking (slot/date + appt filters), photos, assets, errors
supabase/
  migrations/0001_init.sql   schema + RLS + handle_new_user trigger + storage bucket
  migrations/0002_roles.sql  profiles.role + appointments.vet_id + vet read policies
  seed.sql                   demo data (looks up demo user by email)
```

## Rules — follow these

1. **Data access goes through `src/lib/api/`.** Only `lib/` imports
   `supabase-js`. Screens/hooks import from `@/lib/api` (the barrel), never the
   client directly.
2. **Never send `owner_id`.** It defaults to `auth.uid()` in SQL; the RLS policy
   `owner_id = auth.uid()` enforces ownership. Don't add app-side authz — there's
   no server; SQL policies _are_ the boundary.
   **Never trust the client for role**, same reason. Two roles: `client` (pet
   owner) and `vet`. `profiles.role` is the only source — `handle_new_user`
   hardcodes `client`, and vets are promoted by hand in the dashboard, so there
   is no self-serve path to `vet`. Never read a role from session/user metadata
   (it's self-writable) and never accept one from a signup form. A vet's reach
   is derived from `appointments.vet_id`: no appointment, no access.
3. **Schema and types move together.** `supabase/migrations/0001_init.sql` and
   `src/lib/types.ts` mirror each other by hand — change both. Keep migrations
   re-runnable (guard tables, drop policies before recreate).
4. **Load data with `useLoad`** (`src/lib/useLoad.ts`) — refetch-on-focus. No
   realtime, no global store. Use `setData` for optimistic updates.
5. **Style from theme tokens** (`src/lib/theme.ts`): `colors`, `fonts`,
   `radius`, `sp()`. No new styling deps, no hardcoded hex/font names.
6. **Icons via the maps** in `src/lib/icons.tsx` (`ServiceIconMap`,
   `CareIconMap`, `ReminderIconMap`). Add the icon there, not inline.
7. **Components stay presentational.** Data fetching + business logic live in
   screens or `src/hooks/` (thin hooks that wrap `useLoad`/`api`); components
   take props in and callbacks out.
8. **Stay in MVP scope** (`VISION.md` §6). Deferred features (realtime, voice,
   multi-pet, billing, push) stay deferred unless asked.
9. **Be lazy on purpose.** Mark deliberate simplifications with a `ponytail:`
   comment naming the seam. Don't add abstractions, deps, or scaffolding for a
   need that isn't here yet.

## Conventions

- Path alias `@/*` → `src/*` (tsconfig) is used for all cross-directory imports;
  keep barrel-internal imports (e.g. inside `lib/api/`) relative.
- Env vars are `EXPO_PUBLIC_*` (public by design; RLS protects data). Read from
  `process.env` in `src/lib/supabase.ts`.
- Static product data (service menu, canned replies) lives in
  `src/lib/services.ts`, not the DB.
- Dates/age/duration → helpers in `src/lib/format.ts`.

## Known shortcuts (don't "fix" without intent)

- **Canned care-team replies** (`services.ts`) stand in for a vet client; chat is
  optimistic-append + refetch, not realtime.
- **Service menu is a code constant**; appointments store `service_name`/`price`
  as text.
- **Wellness score is static** ("96%") — post-MVP analytics.
- **Session in AsyncStorage**, not SecureStore (session JSON > 2 KB limit).

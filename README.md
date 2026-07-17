# Pet-Vet

Concierge veterinary care app — **React Native + Expo (TypeScript)** front end, **Supabase
Postgres** backend. Runs on **web, iOS, and Android** from one codebase.

The app is **two-sided**: a **pet owner (client)** books appointments with a vet, and a
**veterinarian (vet)** manages their availability, reviews appointments + dog details, sets the
visit outcome, and messages the client. Your role is chosen at signup and decides which UI loads.

There is **no custom backend server**: Supabase provides Postgres + Auth + Storage + Row-Level
Security, and the app talks to it directly with the public anon key (RLS protects the data).

## Stack

- Expo SDK 56, expo-router (file-based routing, custom tab bars per role)
- Supabase: email/password auth, Postgres (RLS), Storage (pet photos)
- Cormorant Garamond + Mulish (expo-google-fonts), lucide-react-native icons

## 1. Supabase setup (~10 min)

1. Create a free project at [supabase.com](https://supabase.com).
2. **Project Settings → API** → copy the **Project URL** and **anon public** key.
3. **SQL Editor** → run the migrations **in order**:
   - [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) — base schema, RLS, storage.
   - [`supabase/migrations/0002_roles_slots.sql`](supabase/migrations/0002_roles_slots.sql) — roles,
     availability slots, the cross-role RLS, and the `book_appointment()` RPC.
4. **Authentication → Sign In / Providers → Email** → turn **OFF "Confirm email"**
   (so signups can log in instantly for the demo).
5. _(optional, for demo data)_ **Authentication → Users → Add user** — create **two** users,
   both **Auto Confirm**:
   - client: `demo@preferredpaws.app`
   - vet: `vet@preferredpaws.app`

   Then run [`supabase/seed.sql`](supabase/seed.sql) in the SQL editor to set their roles and
   populate Luna, the vet's availability, a booked + a completed appointment, and a chat thread.

## 2. App setup

```bash
cp .env.example .env        # then paste your Supabase URL + anon key into .env
npm install                 # (already done if you cloned with node_modules)
npm run ios                 # or: npm run android / npm run web / npm start
```

Log in as the demo **client** (`demo@preferredpaws.app`) to see the owner side, or the demo
**vet** (`vet@preferredpaws.app`) to see the doctor side. Or create a new account and pick
**Pet owner** or **Veterinarian** at signup.

## Roles at a glance

**Client (pet owner)** — `Book` (choose a vet → an open slot → your dog + reason → confirm),
`My Visits` (upcoming/past, cancel), `Messages` (chat with your vet), `More` (pet profiles + account).

**Vet (doctor)** — `Appointments` (list → detail: dog details, set outcome, write a visit note,
message the client), `Schedule` (open/remove bookable time slots per day), `Messages`
(client threads), `Profile` (name, specialty, clinic).

## Project structure

Imports use the `@/*` alias (→ `src/*`) configured in `tsconfig.json`. After login,
`app/index.tsx` reads the profile's `role` and routes to `(client)` or `(vet)`.

```
src/
  app/                 # expo-router routes (thin screens; logic in hooks/components)
    (auth)/            # login, signup (with role toggle)
    (client)/          # book, visits, messages, more + client tab bar
    (vet)/             # appointments, schedule, messages, more + vet tab bar
    appointment/[id]   # vet appointment detail (dog details, status, note)
    chat/[peerId]      # shared client<->vet chat (role decides the side)
    pet/[id].tsx       # pet create/edit with photo upload
  components/          # ui/ primitives + feature components
  hooks/               # useClientBooking, useThread, usePetForm
  lib/
    api/               # data-access gateway split by domain (index re-exports)
                       #   slots.ts, appointments.ts (+ book_appointment RPC), messages.ts …
    supabase.ts auth.tsx theme.ts icons.tsx types.ts appt-status.ts booking.ts …
supabase/
  migrations/0001_init.sql        # base schema + RLS + storage bucket
  migrations/0002_roles_slots.sql # roles, availability_slots, cross-role RLS, booking RPC
  seed.sql                        # demo data for the client + vet users
```

## How booking works

- A vet opens **availability slots** (Schedule tab). Clients can only read a vet's **open** slots.
- Booking calls the `book_appointment()` RPC (security definer): it locks the slot, flips it to
  `booked`, and inserts the appointment as one atomic unit — so two clients can't claim the same slot.
- Cross-role RLS lets a vet read **only** the appointments, pets, and client profiles tied to their
  own bookings; a client only ever sees their own rows.

## MVP scope

**In:** role-based signup · client booking against real vet availability · vet availability
management · appointment list + detail with dog details · vet-set outcome (completed / no-show /
cancelled) + visit note · two-sided client↔vet messaging · pet profiles + photo upload.

**Deferred (post-MVP):** realtime chat/presence · multi-vet clinics & staff roles · treatment
plans · billing · **push reminders** (Expo Notifications + a scheduled Supabase Edge Function —
the one piece that would need server-side code) · a future migration to Firebase.

## Notes & known shortcuts

- **No realtime.** Screens refetch on focus (`src/lib/useLoad.ts`); a sent message is
  optimistic-append + refetch. The schema is realtime-ready.
- **Service menu is a TypeScript constant** (`src/lib/services.ts`), not a DB table —
  appointments store `service_name`/`price` as text.
- **Auth session uses AsyncStorage** (not SecureStore — the session JSON exceeds SecureStore's
  2 KB limit).

## Troubleshooting

- _"Missing Supabase env" warning_ → fill `.env` and restart Expo with `npx expo start -c`.
- _Signup says "Email not confirmed"_ → you skipped step 4 (disable Confirm email).
- _Signup says "Database error saving new user"_ → the `handle_new_user` trigger didn't install.
  Re-run `0001_init.sql` **and** `0002_roles_slots.sql` (the trigger is redefined there to set the role).
- _Demo data missing / seed errored_ → create **both** demo users (step 5) before running `seed.sql`.
- _Client sees no vets to book_ → no vet accounts exist yet. Create one (sign up as Veterinarian)
  or run the seed, then have the vet open some slots in Schedule.

`0001_init.sql`, `0002_roles_slots.sql`, and `seed.sql` are all safe to re-run.

# Preferred Paws

Concierge veterinary care app — **React Native + Expo (TypeScript)** front end, **Supabase
Postgres** backend. Built from the `Preferred Paws.dc.html` design + `VISION.md` (§6 MVP scope).

There is **no custom backend server**: Supabase provides Postgres + Auth + Storage + Row-Level
Security, and the app talks to it directly with the public anon key (RLS protects the data).

## Stack

- Expo SDK 56, expo-router (file-based routing, custom tab bar)
- Supabase: email/password auth, Postgres (RLS), Storage (pet photos)
- Cormorant Garamond + Mulish (expo-google-fonts), lucide-react-native icons

## 1. Supabase setup (~10 min)

1. Create a free project at [supabase.com](https://supabase.com).
2. **Project Settings → API** → copy the **Project URL** and **anon public** key.
3. **SQL Editor** → paste and run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
4. **Authentication → Sign In / Providers → Email** → turn **OFF "Confirm email"**
   (so signups can log in instantly for the demo).
5. **Authentication → Users → Add user** → email `demo@preferredpaws.app`, set any password,
   **Auto Confirm User**. Then run [`supabase/seed.sql`](supabase/seed.sql) in the SQL editor to
   populate Luna + appointments + timeline + a care-team chat thread.

## 2. App setup

```bash
cp .env.example .env        # then paste your Supabase URL + anon key into .env
npm install                 # (already done if you cloned with node_modules)
npm run ios                 # or: npm run android / npm start
```

Open in the iOS simulator or **Expo Go** on a device. Log in as the demo user (step 5) to see
the app populated like the design, or create a new account (starts empty).

## Project structure

Imports use the `@/*` alias (→ `src/*`) configured in `tsconfig.json`.

```
src/
  app/                 # expo-router routes (thin screens; logic lives in hooks/components)
    (auth)/            # login, signup
    (tabs)/            # home, pets, appointments, messages, more + custom tab bar
    pet/[id].tsx       # pet create/edit (id="new" creates) with photo upload
  components/
    ui/                # presentational primitives (Card, Badge, Button, Screen, TabBar, …)
    home/ appointments/ pets/ pet-form/ messages/ more/ auth/   # feature components
  hooks/               # useHomeData, useAppointmentBooking, usePetForm, useChat
  lib/
    api/               # data-access gateway split by domain (index re-exports)
    supabase.ts auth.tsx theme.ts icons.tsx types.ts services.ts
    format.ts booking.ts photos.ts assets.ts errors.ts useLoad.ts petModels.ts
supabase/
  migrations/0001_init.sql   # schema + RLS + handle_new_user trigger + storage bucket
  seed.sql                   # demo data (looks up demo user by email)
```

## MVP scope

**In:** email/password auth · single pet profile + photo upload · Home snapshot · My Pets +
read-only care timeline · Appointments (visit type, service menu, date/time, request,
upcoming/past) · Messages (text chat with canned care-team replies) · More (reminders, settings,
sign out).

**Deferred (post-MVP):** consultation calls / voice notes / smart replies · realtime presence ·
multi-pet & family access · treatment plans · billing · wellness analytics · document uploads ·
**push reminders** (Expo Notifications + a scheduled Supabase Edge Function — the one piece that
would need server-side code).

## Notes & known shortcuts

- **No realtime chat.** No vet client exists to post live, so the owner's sends are
  optimistic-append + refetch-on-focus, and the care-team "reply" is a canned client-side
  message (`src/lib/services.ts`). The `messages` table is realtime-ready for when a vet app exists.
- **Service menu is a TypeScript constant** (`src/lib/services.ts`), not a DB table —
  appointments store `service_name`/`price` as text.
- **Auth session uses AsyncStorage** (not SecureStore — the session JSON exceeds SecureStore's
  2 KB limit).

## Troubleshooting

- *"Missing Supabase env" warning* → fill `.env` and restart Expo with `npx expo start -c`.
- *Signup says "Email not confirmed"* → you skipped step 4 (disable Confirm email).
- *Signup says "Database error saving new user"* → the `handle_new_user` trigger (in
  `0001_init.sql`) didn't install or errored. Re-run the migration; the trigger is what creates
  each `profiles` row on signup.
- *Demo account is empty* → you ran `seed.sql` before creating the demo user (step 5 order).

`0001_init.sql` and `seed.sql` are both safe to re-run.

# Architecture — Preferred Paws

How the app is put together. For _what_ and _why_ see [`VISION.md`](VISION.md);
for setup see [`README.md`](README.md); for agent working rules see
[`AGENTS.md`](AGENTS.md).

## 1. Shape in one line

A React Native (Expo) client talks **directly** to Supabase (Postgres + Auth +
Storage) over the public anon key. There is **no application server** — Postgres
Row-Level Security is the entire authorization layer.

```
┌─────────────────────────────────────────┐        ┌──────────────────────────┐
│  Expo app  (iOS / Android / web)          │        │  Supabase                │
│                                           │        │                          │
│  src/app/      expo-router screens        │        │  Auth   (email/password) │
│  src/components/  presentational UI        │  HTTPS │  Postgres + RLS          │
│  src/lib/      data + state + theme  ──────┼───────▶│  Storage (pet-photos)    │
│      api.ts        supabase-js calls       │  anon  │                          │
│      auth.tsx      session context         │  key   │  RLS rule everywhere:    │
│      supabase.ts   client (AsyncStorage)   │        │   owner_id = auth.uid()  │
└─────────────────────────────────────────┘        └──────────────────────────┘
```

The anon key ships in the bundle on purpose — it grants nothing on its own.
Every owner-scoped table and the storage bucket enforce `auth.uid()`, so a
user's JWT is what unlocks _their_ rows and nothing else.

## 2. Layers

| Layer            | Path              | Responsibility                                                                   |
| ---------------- | ----------------- | -------------------------------------------------------------------------------- |
| Routes / screens | `src/app/`        | expo-router file routes; compose components, call `lib/api` via `useLoad`        |
| Components       | `src/components/` | Presentational, theme-driven; no data fetching                                   |
| Data + state     | `src/lib/`        | supabase client, auth context, CRUD, data-loading hook, formatters, static menus |
| Database         | `supabase/`       | schema, RLS, trigger, storage bucket (`0001_init.sql`) + demo data (`seed.sql`)  |

`src/lib/` is the only place that imports `supabase-js`. Screens import from
`lib/api`, never the client directly — keep it that way.

## 3. Routing & navigation

expo-router, file-based, typed routes on (`app.json` → `experiments.typedRoutes`).

```
src/app/
  _layout.tsx        root: fonts, AuthProvider, gesture/safe-area, Stack, splash gate
  index.tsx          redirect → /(tabs)/home if session else /(auth)/login
  (auth)/            login, signup  (_layout)
  (tabs)/            home, pets, appointments, messages, more
    _layout.tsx      Tabs with a custom <TabBar/>; redirects to login if no session
  pet/[id].tsx       pet create/edit; id="new" creates, otherwise edits; photo upload
```

Auth gating is done twice on purpose: `index.tsx` routes the cold start, and
`(tabs)/_layout.tsx` guards against landing in the tab group without a session.
`_layout.tsx` holds the splash screen until fonts **and** the initial session
check resolve (`initializing`), so the app never flashes the wrong screen.

## 4. Auth flow

`src/lib/auth.tsx` wraps the tree in an `AuthProvider` exposing
`{ session, user, initializing, signIn, signUp, signOut }`.

- On mount: `getSession()` once, then subscribe to `onAuthStateChange`.
- Session persists in **AsyncStorage** (`src/lib/supabase.ts`) — _not_ SecureStore:
  the session JSON (two JWTs) exceeds SecureStore's 2 KB-per-key limit, and
  AsyncStorage is the canonical Supabase + Expo adapter.
- Token auto-refresh runs only while the app is foregrounded (`AppState` listener).
- Signup passes `full_name` in user metadata; a Postgres trigger
  (`handle_new_user`) creates the matching `profiles` row — the app never inserts
  a profile itself.

## 5. Data-loading pattern

There is **no realtime and no global store**. The whole app runs on one hook:

`src/lib/useLoad.ts` — `useLoad(loader)` runs `loader()` on **screen focus**
(`useFocusEffect`) and returns `{ data, loading, error, reload, setData }`.

Why focus-based refetch: a write on one tab (book an appointment, send a
message) must show when you return to another. Refetch-on-focus is the MVP
stand-in for realtime. `setData` is exposed for optimistic updates (e.g. the
chat appends the owner's message before the refetch lands).

Screens own their query shape — e.g. `home.tsx` `Promise.all`s profile + primary
pet + appointments, then derives the next visit and vaccine count client-side.
Reads are simple `select`s ordered in `api.ts`; there are no joins (each table is
queried on its own and stitched in the screen).

## 6. Database & authorization

Schema lives in [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
(re-runnable: guarded tables, policies dropped before recreate). Row types are
mirrored by hand in `src/lib/types.ts` — **edit both together**.

| Table          | Purpose                   | Notes                                                                      |
| -------------- | ------------------------- | -------------------------------------------------------------------------- |
| `profiles`     | 1 row/user                | created by `handle_new_user` trigger, `id = auth.users.id`                 |
| `pets`         | pet profiles              | `is_primary` flags the Home hero; `owner_id default auth.uid()`            |
| `appointments` | bookings                  | `visit_type` + `status` CHECK-constrained; `service_name`/`price` are text |
| `care_events`  | read-only care timeline   | `type`/`icon` drive the UI icon maps                                       |
| `messages`     | one care-team thread/user | `sender in ('owner','care_team')`                                          |
| `reminders`    | More-tab reminders        | `status in ('upcoming','completed')`                                       |

**Authorization model:** every owner-scoped table has the identical RLS policy
`owner_id = auth.uid()` (for all / using + with check). `owner_id` defaults to
`auth.uid()` on insert, so the client never sends it. This single rule _is_ the
security boundary — there is no server to re-check it.

**Storage:** `pet-photos` bucket, public read, owner-folder write. Photos are
written to `{userId}/<timestamp>.<ext>` and the folder-name RLS policy ties the
first path segment to `auth.uid()`. Public URLs are stored on `pets.photo_url`.

## 7. UI system

- **Theme tokens** in `src/lib/theme.ts`: `colors`, `fonts`, `radius`, `sp(n)`
  (4 pt scale). Extracted from the prototype; no styling library — plain
  `StyleSheet`/inline styles referencing tokens.
- **Fonts:** Cormorant Garamond (serif headings) + Mulish (sans body), loaded via
  `expo-font` in the root layout; the app renders nothing until they load.
- **Icons:** `src/lib/icons.tsx` re-exports lucide-react-native icons plus a
  bespoke `Paw` SVG, and maps DB string fields (`service.icon`, `care_event.icon`,
  `reminder.icon`) to components via `*IconMap` records.
- **Components** (`src/components/`) are presentational and stateless: `Screen`
  (safe-area scroll frame), `Card`, `Badge`, `Button`, `Field`, `IconChip`,
  `Avatar`, `SegmentedControl`, `TabBar`, etc. Data flows in as props.
- **Formatting** date/age/duration helpers live in `src/lib/format.ts`.

## 8. Deliberate shortcuts (and their seams)

These are intentional MVP simplifications, marked `ponytail:` in code where they live.

- **No realtime chat.** No vet client exists to post live, so the care-team reply
  is a canned client-side message picked in rotation (`src/lib/services.ts`), and
  owner sends are optimistic-append + refetch-on-focus. The `messages` table is
  already realtime-ready for when a vet app exists.
- **Service menu is a code constant** (`src/lib/services.ts`), not a table — it
  never changes at runtime. Appointments persist `service_name`/`price` as text.
- **Wellness score is static** ("96%") — post-MVP analytics, shown not computed.
- **Push reminders are out** — the one feature needing server code (Expo
  Notifications + a scheduled Supabase Edge Function). See `VISION.md` §6.

## 9. 3D dog on the home hero

A dog's home hero can swap between the pet's photo and a 3D view, and back.
The viewer is Google `<model-viewer>` in a WebView (an iframe on web). The
model is a CC0 Siberian Husky, a still pose with no skeleton
(`src/lib/petModels.ts`). The line under the hero says whether a vaccine date
is missing or up to date. Cats stay on the photo.

## 10. Key decisions, recapped

- **Direct-to-Supabase, RLS-as-authz** — no backend to run, deploy, or secure;
  the trade is that all authorization logic lives in SQL policies.
- **Focus-refetch over realtime/global-state** — smallest thing that keeps tabs
  consistent for a single-user MVP.
- **Hand-mirrored types** over generated ones — one migration, low churn; revisit
  with `supabase gen types` if the schema grows.
- **AsyncStorage session** — forced by SecureStore's size limit.

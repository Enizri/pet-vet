-- Preferred Paws — roles: 'client' (pet owner) and 'vet'.
-- Run after 0001_init.sql. Re-runnable: columns/indexes are guarded and every
-- policy is dropped before being (re)created.
--
-- Provisioning (pilot): there is no self-serve vet signup. Every account created
-- through the app is role='client' — handle_new_user never reads a role claim,
-- so a caller hitting the Supabase API directly cannot mint themselves a vet.
-- To make someone a vet, flip the column by hand:
--   update public.profiles set role = 'vet' where id = '<uuid>';
--
-- A vet's clients are DERIVED from appointments.vet_id — there is no join table.
-- Book an appointment with a vet and that vet can read the pet, its care events,
-- and the owner's profile. No appointment, no access.

-- ─────────────────────────────────────────────────────────────────────────────
-- grants
--
-- Grants and RLS answer different questions: a grant says whether the role may
-- touch the table at all, RLS says which rows it then sees. Hosted Supabase adds
-- these for you, so 0001 never needed them — but a local `supabase start`
-- registers its default privileges for supabase_admin while migrations run as
-- postgres, so the tables come out ungranted and every query fails 42501
-- ("permission denied for table profiles") no matter how correct the policies
-- are. Spelled out here so the migration stands on its own anywhere. Idempotent:
-- re-granting an existing privilege is a no-op, including on the hosted project.
--
-- No table grants for `anon`: every policy below is keyed to auth.uid() or
-- `to authenticated`, so a signed-out caller has nothing to read.
-- ─────────────────────────────────────────────────────────────────────────────
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- columns
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists role text not null default 'client';

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('client', 'vet'));

-- The vet who owns the visit. Null = unassigned (pre-0002 rows); vet_name stays
-- as the denormalized display string the client already reads.
alter table public.appointments
  add column if not exists vet_id uuid references auth.users (id) on delete set null;

create index if not exists appointments_vet_idx on public.appointments (vet_id, scheduled_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- helpers
--
-- SECURITY DEFINER so the inner read of appointments happens directly, not
-- through appointments' own RLS. Without it these still work today — but only
-- because the "appointments: vet read" policy happens to let a vet see the rows
-- being counted. That makes the pets/care_events/profiles rules quietly depend
-- on another table's policy set: narrow the appointments policy later and a
-- vet's access to pets changes with it. Definer rights cut that coupling (and
-- head off real recursion if a future appointments policy ever reads back into
-- these tables). Each function is scoped to auth.uid() and returns only a
-- boolean, so it exposes nothing the caller couldn't already ask for.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.is_my_patient(p_pet_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.appointments a
    where a.pet_id = p_pet_id and a.vet_id = auth.uid()
  );
$$;

create or replace function public.is_my_client(p_owner_id uuid)
returns boolean
language sql stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.appointments a
    where a.owner_id = p_owner_id and a.vet_id = auth.uid()
  );
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- vet read policies
--
-- Additive: the "<table>: owner all" policies from 0001 are untouched. Postgres
-- ORs permissive policies together, so an owner keeps full read/write on their
-- own rows and a vet gains read-only on their patients'. Vets get no write path
-- — replying as care_team / editing visits is deferred.
-- ─────────────────────────────────────────────────────────────────────────────
drop policy if exists "appointments: vet read" on public.appointments;
create policy "appointments: vet read" on public.appointments
  for select using (vet_id = auth.uid());

drop policy if exists "pets: vet read" on public.pets;
create policy "pets: vet read" on public.pets
  for select using (public.is_my_patient(id));

drop policy if exists "care_events: vet read" on public.care_events;
create policy "care_events: vet read" on public.care_events
  for select using (public.is_my_patient(pet_id));

drop policy if exists "profiles: vet read client" on public.profiles;
create policy "profiles: vet read client" on public.profiles
  for select using (public.is_my_client(id));

-- The vet directory: clients must see vets to pick one at booking. Only vet rows,
-- only for signed-in users — `to authenticated` matters here, since unlike the
-- auth.uid() rules this predicate would otherwise be true for anon.
drop policy if exists "profiles: vet directory" on public.profiles;
create policy "profiles: vet directory" on public.profiles
  for select to authenticated using (role = 'vet');

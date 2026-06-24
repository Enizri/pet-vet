-- Preferred Paws — initial schema
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Re-runnable: tables/indexes are guarded and every policy is dropped before
-- being (re)created (Postgres has no CREATE POLICY IF NOT EXISTS).
-- Every owner-scoped table uses the same RLS rule: owner_id = auth.uid().

-- ─────────────────────────────────────────────────────────────────────────────
-- profiles  (1 row per auth user, created by trigger on signup)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: owner read"   on public.profiles;
drop policy if exists "profiles: owner insert" on public.profiles;
drop policy if exists "profiles: owner update" on public.profiles;
create policy "profiles: owner read"   on public.profiles for select using (id = auth.uid());
create policy "profiles: owner insert" on public.profiles for insert with check (id = auth.uid());
create policy "profiles: owner update" on public.profiles for update using (id = auth.uid());

-- create a profile row automatically for every new auth user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────────────────────
-- pets
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.pets (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null,
  species       text not null default 'Dog',
  breed         text,
  sex           text,                       -- 'Male' | 'Female'
  spayed        boolean,
  birthdate     date,                        -- age is derived from this
  weight_lbs    numeric,
  allergies     text[] not null default '{}',
  medical_notes text,
  photo_url     text,
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now()
);

alter table public.pets enable row level security;
drop policy if exists "pets: owner all" on public.pets;
create policy "pets: owner all" on public.pets
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists pets_owner_idx on public.pets (owner_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- appointments
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.appointments (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pet_id        uuid references public.pets (id) on delete set null,
  service_name  text not null,
  price         text,
  visit_type    text not null default 'In-Clinic'
                  check (visit_type in ('In-Clinic', 'Home Visit', 'Virtual')),
  scheduled_at  timestamptz not null,
  vet_name      text,
  status        text not null default 'scheduled'
                  check (status in ('scheduled', 'completed', 'cancelled')),
  notes         text,
  created_at    timestamptz not null default now()
);

alter table public.appointments enable row level security;
drop policy if exists "appointments: owner all" on public.appointments;
create policy "appointments: owner all" on public.appointments
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists appointments_owner_idx on public.appointments (owner_id, scheduled_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- care_events  (the read-only care timeline)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.care_events (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pet_id      uuid not null references public.pets (id) on delete cascade,
  type        text not null check (type in ('vaccine', 'treatment', 'visit', 'test')),
  title       text not null,
  subtitle    text,
  icon        text not null default 'star',  -- shieldcheck | syringe | pill | star
  occurred_at date not null default current_date,
  created_at  timestamptz not null default now()
);

alter table public.care_events enable row level security;
drop policy if exists "care_events: owner all" on public.care_events;
create policy "care_events: owner all" on public.care_events
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists care_events_pet_idx on public.care_events (pet_id, occurred_at desc);

-- ─────────────────────────────────────────────────────────────────────────────
-- messages  (one care-team thread per owner)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sender      text not null check (sender in ('owner', 'care_team')),
  body        text not null,
  created_at  timestamptz not null default now()
);

alter table public.messages enable row level security;
drop policy if exists "messages: owner all" on public.messages;
create policy "messages: owner all" on public.messages
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists messages_owner_idx on public.messages (owner_id, created_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- reminders
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.reminders (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pet_id      uuid references public.pets (id) on delete cascade,
  type        text,
  title       text not null,
  subtitle    text,
  icon        text not null default 'calendar',  -- shield | heart | calendar
  due_at      timestamptz,
  status      text not null default 'upcoming' check (status in ('upcoming', 'completed')),
  created_at  timestamptz not null default now()
);

alter table public.reminders enable row level security;
drop policy if exists "reminders: owner all" on public.reminders;
create policy "reminders: owner all" on public.reminders
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists reminders_owner_idx on public.reminders (owner_id, due_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- Storage: pet photos (public read, owner-folder write)
-- ─────────────────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('pet-photos', 'pet-photos', true)
on conflict (id) do nothing;

drop policy if exists "pet-photos: public read" on storage.objects;
drop policy if exists "pet-photos: owner upload" on storage.objects;
drop policy if exists "pet-photos: owner update" on storage.objects;
drop policy if exists "pet-photos: owner delete" on storage.objects;

create policy "pet-photos: public read" on storage.objects
  for select using (bucket_id = 'pet-photos');

create policy "pet-photos: owner upload" on storage.objects
  for insert with check (
    bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "pet-photos: owner update" on storage.objects
  for update using (
    bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "pet-photos: owner delete" on storage.objects
  for delete using (
    bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );

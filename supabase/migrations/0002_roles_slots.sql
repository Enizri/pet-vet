-- Preferred Paws — role-based appointments (client + vet)
-- Run AFTER 0001_init.sql. Re-runnable: guarded adds, policies dropped before
-- (re)create, constraints dropped-if-exists before being set.
--
-- Adds: profiles.role (+ vet fields), availability_slots, appointments.vet_id/
-- slot_id, messages.vet_id, book/cancel RPCs, and cross-role RLS so a vet can
-- read ONLY the appointments/pets/clients tied to their own bookings.
--
-- ORDER MATTERS: columns are added before any policy that references them
-- (e.g. the cross-role policies below all reference appointments.vet_id, so the
--  appointments columns are added first).

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. profiles: role + vet-facing fields (+ signup trigger)
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.profiles add column if not exists role        text not null default 'client';
alter table public.profiles add column if not exists specialty   text;
alter table public.profiles add column if not exists clinic_name text;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add  constraint profiles_role_check check (role in ('client', 'vet'));

-- signup metadata now carries full_name + role; default to client if absent.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta_role text := coalesce(new.raw_user_meta_data ->> 'role', 'client');
begin
  if meta_role not in ('client', 'vet') then
    meta_role := 'client';
  end if;
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), meta_role);
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. availability_slots  (a vet's bookable calendar)
--    Created before appointments.slot_id, which references it.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.availability_slots (
  id           uuid primary key default gen_random_uuid(),
  vet_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  starts_at    timestamptz not null,
  duration_min int not null default 30,
  status       text not null default 'open' check (status in ('open', 'booked', 'blocked')),
  created_at   timestamptz not null default now(),
  unique (vet_id, starts_at)
);

alter table public.availability_slots enable row level security;
drop policy if exists "slots: vet manage"   on public.availability_slots;
drop policy if exists "slots: read bookable" on public.availability_slots;
-- The owning vet does everything to their own slots…
create policy "slots: vet manage" on public.availability_slots
  for all using (vet_id = auth.uid()) with check (vet_id = auth.uid());
-- …and any signed-in client may read OPEN slots to book them.
create policy "slots: read bookable" on public.availability_slots
  for select using (status = 'open' or vet_id = auth.uid());
create index if not exists slots_vet_idx on public.availability_slots (vet_id, starts_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. appointments: link to a vet + the claimed slot; allow 'no_show'
--    Columns added HERE, before the cross-role policies that reference vet_id.
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.appointments add column if not exists vet_id  uuid references auth.users (id) on delete set null;
alter table public.appointments add column if not exists slot_id uuid references public.availability_slots (id) on delete set null;

alter table public.appointments drop constraint if exists appointments_status_check;
alter table public.appointments add  constraint appointments_status_check
  check (status in ('scheduled', 'completed', 'cancelled', 'no_show'));

create index if not exists appointments_vet_idx on public.appointments (vet_id, scheduled_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. cross-role READ policies (all depend on appointments.vet_id existing)
-- ─────────────────────────────────────────────────────────────────────────────
-- profiles: clients browse vets; a vet reads each booking client's name.
drop policy if exists "profiles: read vets"         on public.profiles;
drop policy if exists "profiles: vet reads clients" on public.profiles;
create policy "profiles: read vets" on public.profiles
  for select using (role = 'vet');
create policy "profiles: vet reads clients" on public.profiles
  for select using (
    exists (select 1 from public.appointments a where a.owner_id = profiles.id and a.vet_id = auth.uid())
  );

-- pets: a vet reads the dog on any appointment booked with them.
drop policy if exists "pets: vet reads appt pets" on public.pets;
create policy "pets: vet reads appt pets" on public.pets
  for select using (
    exists (select 1 from public.appointments a where a.pet_id = pets.id and a.vet_id = auth.uid())
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. appointments policies: client owns their rows; vet reads/updates theirs
-- ─────────────────────────────────────────────────────────────────────────────
drop policy if exists "appointments: owner all"   on public.appointments;
drop policy if exists "appointments: client all"  on public.appointments;
drop policy if exists "appointments: vet read"    on public.appointments;
drop policy if exists "appointments: vet update"  on public.appointments;
create policy "appointments: client all" on public.appointments
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "appointments: vet read" on public.appointments
  for select using (vet_id = auth.uid());
create policy "appointments: vet update" on public.appointments
  for update using (vet_id = auth.uid()) with check (vet_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. messages: a client<->vet thread (was a client-only canned thread)
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.messages add column if not exists vet_id uuid references auth.users (id) on delete cascade;

-- Drop the old constraint FIRST, then migrate legacy sender values (owner→client,
-- care_team→vet), then add the new constraint. Order matters: updating a row to
-- 'client' while the old check (owner/care_team) is still active would fail.
-- (Old rows have vet_id = null; they belong to no thread and won't surface.)
alter table public.messages drop constraint if exists messages_sender_check;
update public.messages set sender = 'client' where sender = 'owner';
update public.messages set sender = 'vet'    where sender = 'care_team';
-- Safety net: drop any row still outside the new set so ADD CONSTRAINT can't fail.
delete from public.messages where sender not in ('client', 'vet');
alter table public.messages add  constraint messages_sender_check check (sender in ('client', 'vet'));

drop policy if exists "messages: owner all"       on public.messages;
drop policy if exists "messages: participant all" on public.messages;
-- Either participant (the client via owner_id, the vet via vet_id) reads & writes.
create policy "messages: participant all" on public.messages
  for all using (owner_id = auth.uid() or vet_id = auth.uid())
  with check (owner_id = auth.uid() or vet_id = auth.uid());
create index if not exists messages_thread_idx on public.messages (owner_id, vet_id, created_at);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. book_appointment(): atomically claim an OPEN slot and create the appointment.
-- security definer so the slot flip + insert happen as one privileged unit; we
-- still gate on auth.uid() and only ever write the caller as owner.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.book_appointment(
  p_slot_id      uuid,
  p_pet_id       uuid,
  p_service_name text,
  p_price        text default null,
  p_visit_type   text default 'In-Clinic',
  p_notes        text default null
)
returns public.appointments
language plpgsql
security definer set search_path = public
as $$
declare
  v_slot     public.availability_slots;
  v_uid      uuid := auth.uid();
  v_appt     public.appointments;
  v_vet_name text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  -- Lock the slot row so two clients can't claim it at once.
  select * into v_slot from public.availability_slots where id = p_slot_id for update;
  if not found then
    raise exception 'Slot not found';
  end if;
  if v_slot.status <> 'open' then
    raise exception 'Slot is no longer available';
  end if;

  -- Caller must own the pet they're booking for.
  if not exists (select 1 from public.pets where id = p_pet_id and owner_id = v_uid) then
    raise exception 'Pet not found';
  end if;

  update public.availability_slots set status = 'booked' where id = p_slot_id;

  -- Denormalize the vet's display name onto the appointment so summary rows
  -- render it without a join.
  select full_name into v_vet_name from public.profiles where id = v_slot.vet_id;

  insert into public.appointments
    (owner_id, vet_id, pet_id, slot_id, service_name, price, visit_type, scheduled_at, vet_name, status)
  values
    (v_uid, v_slot.vet_id, p_pet_id, p_slot_id, p_service_name, p_price, p_visit_type, v_slot.starts_at, v_vet_name, 'scheduled')
  returning * into v_appt;

  return v_appt;
end;
$$;

grant execute on function public.book_appointment(uuid, uuid, text, text, text, text) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. cancel_appointment(): mark an appointment cancelled AND free its slot back
-- to 'open'. Either participant (client or vet) may cancel. security definer so
-- the client can reopen the vet's slot, which plain RLS forbids.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.cancel_appointment(p_appt_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_appt public.appointments;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_appt from public.appointments where id = p_appt_id for update;
  if not found then
    raise exception 'Appointment not found';
  end if;
  if v_appt.owner_id <> v_uid and v_appt.vet_id is distinct from v_uid then
    raise exception 'Not allowed';
  end if;

  update public.appointments set status = 'cancelled' where id = p_appt_id;

  -- Reopen the slot if it's still in the future so it can be rebooked.
  if v_appt.slot_id is not null then
    update public.availability_slots
       set status = 'open'
     where id = v_appt.slot_id and starts_at > now();
  end if;
end;
$$;

grant execute on function public.cancel_appointment(uuid) to authenticated;

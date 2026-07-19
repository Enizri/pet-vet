-- Preferred Paws — hard client↔vet binding (issue #8)
-- Run AFTER 0006_vet_code.sql. Re-runnable: guarded add, functions replaced,
-- policies dropped before (re)create.
--
-- A client now picks ONE vet by entering that vet's 6-digit code (post-login,
-- see src/app/(auth)/vet-code.tsx). The choice is persisted server-side on
-- profiles.selected_vet_id and is the authorization boundary — a client may
-- read only their bound vet, sees only that vet's open slots, and can only book
-- with them. RLS + book_appointment enforce it; the app UI just follows.

alter table public.profiles
  add column if not exists selected_vet_id uuid references auth.users (id) on delete set null;

-- Caller's bound vet, as a security-definer helper so RLS policies on profiles
-- can reference the column without recursively triggering profiles' own RLS.
create or replace function public.my_vet_id()
returns uuid
language sql
stable
security definer set search_path = public
as $$
  select selected_vet_id from public.profiles where id = auth.uid();
$$;

grant execute on function public.my_vet_id() to authenticated;

-- Bind the caller to a vet by their 6-digit code. security definer so it can
-- look the vet up (clients no longer have blanket read on vet rows) and write
-- the caller's own selected_vet_id. Only ever binds the caller to a real vet.
create or replace function public.bind_vet(p_code text)
returns public.profiles
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_vet uuid;
  v_me  public.profiles;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select id into v_vet
    from public.profiles
   where role = 'vet' and vet_code = trim(p_code);
  if v_vet is null then
    raise exception 'That code does not match a vet';
  end if;

  update public.profiles set selected_vet_id = v_vet
   where id = v_uid
   returning * into v_me;

  return v_me;
end;
$$;

grant execute on function public.bind_vet(text) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- RLS: restrict a client to their bound vet.
-- ─────────────────────────────────────────────────────────────────────────────
-- profiles: a client reads ONLY their bound vet (was: any vet, to anyone).
drop policy if exists "profiles: read vets"          on public.profiles;
drop policy if exists "profiles: read my vet"        on public.profiles;
drop policy if exists "profiles: vet reads bound"    on public.profiles;
create policy "profiles: read my vet" on public.profiles
  for select using (id = public.my_vet_id());
-- vet reads the profile of any client bound to them.
create policy "profiles: vet reads bound" on public.profiles
  for select using (selected_vet_id = auth.uid());

-- slots: a client reads only their bound vet's OPEN slots (was: any vet's).
drop policy if exists "slots: read bookable" on public.availability_slots;
create policy "slots: read bookable" on public.availability_slots
  for select using (
    vet_id = auth.uid() or (status = 'open' and vet_id = public.my_vet_id())
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- book_appointment(): same as 0002, plus a guard that the slot belongs to the
-- caller's bound vet. Redefined whole (Postgres can't patch a function body).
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

  select * into v_slot from public.availability_slots where id = p_slot_id for update;
  if not found then
    raise exception 'Slot not found';
  end if;
  if v_slot.status <> 'open' then
    raise exception 'Slot is no longer available';
  end if;

  -- You may only book with the vet you're bound to.
  if v_slot.vet_id is distinct from public.my_vet_id() then
    raise exception 'You can only book with your selected vet';
  end if;

  if not exists (select 1 from public.pets where id = p_pet_id and owner_id = v_uid) then
    raise exception 'Pet not found';
  end if;

  update public.availability_slots set status = 'booked' where id = p_slot_id;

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

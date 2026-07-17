-- Per-visit-type availability. A slot now carries WHICH visit type it's for, so a
-- vet can offer different amounts of each (e.g. only 1h/day of Home Visits). The
-- client picks a visit type first, then sees only that type's open slots.
-- Run AFTER 0002_roles_slots.sql. Re-runnable.

alter table public.availability_slots
  add column if not exists visit_type text not null default 'In-Clinic';

alter table public.availability_slots drop constraint if exists availability_slots_visit_type_check;
alter table public.availability_slots add constraint availability_slots_visit_type_check
  check (visit_type in ('In-Clinic', 'Home Visit', 'Virtual'));

create index if not exists slots_vet_type_idx on public.availability_slots (vet_id, visit_type, starts_at);

-- book_appointment now takes the visit type from the SLOT (not the caller), so the
-- appointment always matches the availability the vet published. Signature is
-- unchanged (p_visit_type kept for compat but ignored) so the grant still applies.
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
  if not exists (select 1 from public.pets where id = p_pet_id and owner_id = v_uid) then
    raise exception 'Pet not found';
  end if;

  update public.availability_slots set status = 'booked' where id = p_slot_id;

  select full_name into v_vet_name from public.profiles where id = v_slot.vet_id;

  insert into public.appointments
    (owner_id, vet_id, pet_id, slot_id, service_name, price, visit_type, scheduled_at, vet_name, status)
  values
    (v_uid, v_slot.vet_id, p_pet_id, p_slot_id, p_service_name, p_price, v_slot.visit_type, v_slot.starts_at, v_vet_name, 'scheduled')
  returning * into v_appt;

  return v_appt;
end;
$$;

grant execute on function public.book_appointment(uuid, uuid, text, text, text, text) to authenticated;

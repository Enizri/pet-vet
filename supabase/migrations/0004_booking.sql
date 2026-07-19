-- Preferred Paws — booking integrity: no double-booking, visible taken slots,
-- vet can cancel / complete. Run AFTER 0003_vet_codes.sql. Re-runnable:
-- guarded index, functions replaced, policy dropped/recreated.

-- ── one client per vet per slot ──────────────────────────────────────────────
-- Partial: cancelled/completed visits must not block the slot from being
-- re-booked. Rows with NULL vet_id never collide (NULLs are distinct).
create unique index if not exists appointments_vet_slot_idx
  on public.appointments (vet_id, scheduled_at)
  where status = 'scheduled';

-- ── book_appointment: insert that turns the booking race into a clean message ─
-- security definer bypasses RLS, so re-check what the plain insert policy gave
-- for free: you can only book your own pet, and owner_id is pinned to the
-- caller rather than trusted from input.
create or replace function public.book_appointment(
  p_pet_id       uuid,
  p_service_name text,
  p_price        text,
  p_visit_type   text,
  p_scheduled_at timestamptz,
  p_vet_id       uuid,
  p_vet_name     text
) returns public.appointments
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
  if p_pet_id is not null and not exists
     (select 1 from public.pets where id = p_pet_id and owner_id = v_uid) then
    raise exception 'Not your pet';
  end if;

  begin
    insert into public.appointments
      (owner_id, pet_id, service_name, price, visit_type, scheduled_at, vet_id, vet_name)
    values
      (v_uid, p_pet_id, p_service_name, p_price, p_visit_type, p_scheduled_at, p_vet_id, p_vet_name)
    returning * into v_appt;
  exception when unique_violation then
    raise exception 'That time was just taken — pick another.';
  end;

  return v_appt;
end;
$$;

revoke execute on function public.book_appointment(uuid, text, text, text, timestamptz, uuid, text) from public;
grant execute on function public.book_appointment(uuid, text, text, text, timestamptz, uuid, text) to authenticated;

-- ── get_booked_slots: which of a vet's times are taken, and nothing else ─────
-- Clients can only SELECT their own appointments ("appointments: owner all"),
-- so the slot grid can't see other clients' bookings. This definer function
-- leaks only timestamps — no pet, owner, or service.
create or replace function public.get_booked_slots(
  p_vet_id uuid,
  p_from   timestamptz,
  p_to     timestamptz
) returns setof timestamptz
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  return query
    select scheduled_at from public.appointments
     where vet_id = p_vet_id and status = 'scheduled'
       and scheduled_at >= p_from and scheduled_at < p_to;
end;
$$;

revoke execute on function public.get_booked_slots(uuid, timestamptz, timestamptz) from public;
grant execute on function public.get_booked_slots(uuid, timestamptz, timestamptz) to authenticated;

-- ── close anon's default execute grant on every definer function ─────────────
-- Hosted Supabase's default privileges grant EXECUTE on new functions to anon
-- directly, so 0002/0003's `revoke ... from public` never touched it. Every one
-- of these already refuses when auth.uid() is null; this just stops anon from
-- reaching them at all (and clears the security advisor warnings).
revoke execute on function public.handle_new_user() from anon;
revoke execute on function public.is_my_patient(uuid) from anon;
revoke execute on function public.is_my_client(uuid) from anon;
revoke execute on function public.claim_vet(text) from anon;
revoke execute on function public.bind_vet(text) from anon;
revoke execute on function public.book_appointment(uuid, text, text, text, timestamptz, uuid, text) from anon;
revoke execute on function public.get_booked_slots(uuid, timestamptz, timestamptz) from anon;

-- ── vet can update their own appointments (cancel / mark completed) ──────────
-- ponytail: row-scoped, not column-scoped — the app only ever sends { status };
-- a status-only RPC is the upgrade path if vets ever get a richer edit surface.
drop policy if exists "appointments: vet update" on public.appointments;
create policy "appointments: vet update" on public.appointments
  for update using (vet_id = auth.uid()) with check (vet_id = auth.uid());

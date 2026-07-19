-- Preferred Paws — demo seed data (role-based: one client + one vet).
-- Prereq: create BOTH demo users first (Auth → Users → Add user, Auto Confirm):
--   client: demo@preferredpaws.app
--   vet:    vet@preferredpaws.app
-- Then run this file. Re-runnable: it clears the demo data and re-inserts.
-- Runs privileged in the SQL editor, so it writes owner_id/vet_id directly.
--
-- Variables are v_-prefixed so they never collide with column names (a plain
-- `vet_id` variable would shadow the vet_id column in WHERE clauses).

do $$
declare
  v_client uuid;
  v_vet    uuid;
  v_luna   uuid;
  -- concrete times so the booked slot and its appointment line up
  t_upcoming  timestamptz := date_trunc('day', now()) + interval '5 days'  + interval '10 hours';
  t_past      timestamptz := date_trunc('day', now()) - interval '42 days' + interval '10 hours';
  v_booked uuid;
  v_past   uuid;
begin
  select id into v_client from auth.users where email = 'demo@preferredpaws.app';
  select id into v_vet    from auth.users where email = 'vet@preferredpaws.app';
  if v_client is null then
    raise exception 'Client demo@preferredpaws.app not found. Create it in Auth → Users first.';
  end if;
  if v_vet is null then
    raise exception 'Vet vet@preferredpaws.app not found. Create it in Auth → Users first.';
  end if;

  -- roles + profiles (the client is bound to the demo vet — see 0007_client_vet_binding.sql)
  update public.profiles
     set full_name = 'Alex Morgan', role = 'client', selected_vet_id = v_vet
   where id = v_client;
  update public.profiles
     set full_name = 'Dr. Sophia Harper', role = 'vet',
         specialty = 'Internal Medicine', clinic_name = 'Preferred Paws Clinic',
         vet_code = '482910'
   where id = v_vet;

  -- clean slate
  delete from public.messages           where owner_id = v_client;  -- clears legacy + thread msgs
  delete from public.appointments       where owner_id = v_client;
  delete from public.availability_slots where vet_id   = v_vet;
  delete from public.pets               where owner_id = v_client;  -- cascades care_events

  -- Luna (the client's dog) --------------------------------------------------
  insert into public.pets (owner_id, name, species, breed, sex, spayed, birthdate,
                           weight_lbs, allergies, medical_notes, photo_url, is_primary)
  values (v_client, 'Luna', 'Dog', 'Golden Retriever', 'Female', true,
          (current_date - interval '3 years')::date, 62,
          array['Chicken', 'Pollen'],
          'Mild seasonal skin sensitivity. Otherwise healthy and active.',
          'https://images.unsplash.com/photo-1552053831-71594a27632d?w=800&q=80', true)
  returning id into v_luna;

  -- vet availability: OPEN slots per visit type (In-Clinic has the most; only a
  -- little Home Visit time; a couple of Virtual slots).
  insert into public.availability_slots (vet_id, starts_at, duration_min, visit_type, status)
  values
    (v_vet, date_trunc('day', now()) + interval '1 day'  + interval '9 hours',  30, 'In-Clinic',  'open'),
    (v_vet, date_trunc('day', now()) + interval '1 day'  + interval '11 hours', 30, 'In-Clinic',  'open'),
    (v_vet, date_trunc('day', now()) + interval '2 days' + interval '14 hours', 30, 'In-Clinic',  'open'),
    (v_vet, date_trunc('day', now()) + interval '1 day'  + interval '16 hours', 30, 'Home Visit', 'open'),
    (v_vet, date_trunc('day', now()) + interval '2 days' + interval '10 hours', 30, 'Virtual',    'open'),
    (v_vet, date_trunc('day', now()) + interval '3 days' + interval '15 hours', 30, 'Virtual',    'open');

  -- one BOOKED slot for the upcoming appointment (In-Clinic)
  insert into public.availability_slots (vet_id, starts_at, duration_min, visit_type, status)
  values (v_vet, t_upcoming, 30, 'In-Clinic', 'booked') returning id into v_booked;

  -- a past slot (also booked) for the completed visit
  insert into public.availability_slots (vet_id, starts_at, duration_min, visit_type, status)
  values (v_vet, t_past, 30, 'In-Clinic', 'booked') returning id into v_past;

  -- appointments ------------------------------------------------------------
  insert into public.appointments
    (owner_id, vet_id, pet_id, slot_id, service_name, price, visit_type, scheduled_at, vet_name, status)
  values
    (v_client, v_vet, v_luna, v_booked, 'Wellness Check',       '$250', 'In-Clinic', t_upcoming, 'Dr. Sophia Harper', 'scheduled'),
    (v_client, v_vet, v_luna, v_past,   'Vaccine & Prevention', '$275', 'In-Clinic', t_past,     'Dr. Sophia Harper', 'completed');

  -- care-team message thread (client <-> vet). Seeded as fully read so the demo
  -- doesn't start with phantom unread badges.
  insert into public.messages (owner_id, vet_id, sender, body, read_by_owner, read_by_vet, created_at) values
    (v_client, v_vet, 'vet',    'Hi Alex! 🐾 This is Dr. Harper. How is Luna doing today?', true, true, now() - interval '2 days'),
    (v_client, v_vet, 'client', 'She''s doing great, thank you! Just a little itchy lately.', true, true, now() - interval '2 days' + interval '6 minutes'),
    (v_client, v_vet, 'vet',    'Thanks for letting me know — likely seasonal with the pollen. We''ll take a closer look at her next visit. 💛', true, true, now() - interval '2 days' + interval '9 minutes');
end $$;

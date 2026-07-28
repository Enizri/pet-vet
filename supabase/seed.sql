-- Preferred Paws — demo seed data.
-- Prereq: create the demo user first (Auth → Users → Add user):
--   email: demo@preferredpaws.app   (set any password)
-- Optional, to demo the vet side (Auth → Users → Add user):
--   email: vet@preferredpaws.app    (set any password)
-- The vet is optional: if that user doesn't exist the seed still runs, and the
-- demo appointments are simply left unassigned (invisible to any vet).
-- Then run this file. Re-runnable: it clears the demo user's data and re-inserts.
-- Dates are relative to now() so the demo always looks current.

-- A spare clinic code a tester can redeem to sign up as a brand-new vet
-- (Veterinarian → Create Account → enter 482910). See 0003_vet_codes.sql.
-- Its created_by is null, so it belongs to no manager and won't appear on the
-- Team screen — that's correct, it predates managers entirely.
insert into public.vet_codes (code, label)
values ('482910', 'Demo Clinic — available to claim')
on conflict (code) do nothing;

-- The first manager is promoted by hand — there is deliberately no self-serve
-- path to the role. Fill in your own auth uid (Auth → Users) and uncomment. A
-- manager keeps their vet_code and roster, so promoting an existing vet costs
-- them nothing. See 0006_manager.sql.
-- update public.profiles set role = 'manager' where id = '00000000-0000-0000-0000-000000000000';

do $$
declare
  uid uuid;
  vet_uid uuid;
  luna_id uuid;
begin
  select id into uid from auth.users where email = 'demo@preferredpaws.app';
  if uid is null then
    raise exception 'Demo user demo@preferredpaws.app not found. Create it in Auth → Users first.';
  end if;

  -- Promote the demo vet directly (the by-hand path), and give them a vet_code so
  -- a demo client can bind to them: sign up as Pet Owner with code 550123, or open
  -- an invite link preferredpaws://invite?code=550123. (0003_vet_codes.sql)
  select id into vet_uid from auth.users where email = 'vet@preferredpaws.app';
  if vet_uid is not null then
    update public.profiles set full_name = 'Dr. Sophia Harper', role = 'vet', vet_code = '550123' where id = vet_uid;
  end if;

  -- clean slate for the demo account
  delete from public.appointments where owner_id = uid;
  delete from public.reminders    where owner_id = uid;
  delete from public.messages     where owner_id = uid;
  delete from public.pets         where owner_id = uid;  -- cascades care_events + reminders

  update public.profiles set full_name = 'Alex Morgan', role = 'client' where id = uid;

  -- Luna ------------------------------------------------------------------------
  insert into public.pets (owner_id, name, species, breed, sex, spayed, birthdate,
                           weight_lbs, allergies, medical_notes, photo_url, is_primary)
  values (uid, 'Luna', 'Dog', 'Golden Retriever', 'Female', true,
          (current_date - interval '3 years')::date, 62,
          array['Chicken', 'Pollen'],
          'Mild seasonal skin sensitivity. Otherwise healthy and active.',
          'https://images.unsplash.com/photo-1552053831-71594a27632d?w=800&q=80', true)
  returning id into luna_id;

  -- care timeline (matches prototype) -------------------------------------------
  insert into public.care_events (owner_id, pet_id, type, title, subtitle, icon, occurred_at) values
    (uid, luna_id, 'visit',     'Wellness Check',           'Routine exam • All good!', 'shieldcheck', (current_date - interval '1 month')::date),
    (uid, luna_id, 'vaccine',   'Rabies Vaccine',           '1-Year Vaccination',       'syringe',     (current_date - interval '1 month')::date),
    (uid, luna_id, 'treatment', 'Heartworm Prevention',     'Monthly Chewable',         'pill',        (current_date - interval '6 weeks')::date),
    (uid, luna_id, 'treatment', 'Skin Treatment Follow-Up', 'Topical Care',             'star',        (current_date - interval '7 weeks')::date);

  -- appointments ----------------------------------------------------------------
  -- vet_id is what puts Luna and Alex on the vet's roster; vet_name is only the
  -- string the client reads. With no demo vet, vet_uid is null and these visits
  -- stay owner-only.
  insert into public.appointments (owner_id, pet_id, service_name, price, visit_type, scheduled_at, vet_id, vet_name, status) values
    (uid, luna_id, 'Wellness Check',       '$250', 'In-Clinic', now() + interval '5 days',  vet_uid, 'Dr. Sophia Harper', 'scheduled'),
    (uid, luna_id, 'Vaccine & Prevention', '$275', 'In-Clinic', now() - interval '6 weeks', vet_uid, 'Dr. Sophia Harper', 'completed');

  -- care-team message thread ----------------------------------------------------
  insert into public.messages (owner_id, sender, body, created_at) values
    (uid, 'care_team', 'Hi Alex! 🐾 This is the Preferred Paws care team. We''re here whenever you need us — how is Luna doing today?', now() - interval '2 days'),
    (uid, 'owner',     'She''s doing great, thank you! Just a little itchy lately.', now() - interval '2 days' + interval '6 minutes'),
    (uid, 'care_team', 'Thanks for letting us know — it may be seasonal with the pollen. Keep an eye on it and we''ll take a closer look at her next visit. 💛', now() - interval '2 days' + interval '9 minutes');

  -- reminders -------------------------------------------------------------------
  insert into public.reminders (owner_id, pet_id, type, title, subtitle, icon, due_at, status) values
    (uid, luna_id, 'vaccine',    'Rabies Vaccine',       'Luna • Vaccination', 'shield',   now() + interval '21 days', 'upcoming'),
    (uid, luna_id, 'medication', 'Heartworm Prevention', 'Luna • Medication',  'heart',    now() + interval '26 days', 'upcoming'),
    (uid, luna_id, 'appointment','Wellness Check',       'Luna • Checkup',     'calendar', now() + interval '63 days', 'upcoming');
end $$;

-- Security check for 0008_vet_client_file.sql — the first vet WRITE path in the
-- app, so the properties below are the ones that matter. Self-contained:
-- creates its own ephemeral users and runs entirely inside a transaction that
-- is ROLLED BACK, so it changes nothing. Run as the service role (Supabase SQL
-- editor, or `psql "$DATABASE_URL" -f this` against a local `supabase start`)
-- AFTER the migrations are applied. It raises if any security property is
-- violated; otherwise it ends with "ALL SECURITY CHECKS PASSED".
--
-- Emulates an authenticated caller the way the app does: set role `authenticated`
-- + a request.jwt.claims sub, so auth.uid() resolves inside the RLS path.

begin;

do $$
declare
  vet_a_uid  uuid := gen_random_uuid();
  vet_b_uid  uuid := gen_random_uuid();
  client_uid uuid := gen_random_uuid();
  pet_id     uuid;
  ev_id      uuid;
  n          int;
  txt        text;
  ownr       uuid;
begin
  -- Ephemeral auth users; the on-signup trigger creates their (client) profiles.
  insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
  values (vet_a_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'file-vet-a@example.invalid',  now(), now()),
         (vet_b_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'file-vet-b@example.invalid',  now(), now()),
         (client_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'file-client@example.invalid', now(), now());

  update public.profiles set role = 'vet', full_name = 'Vet A' where id = vet_a_uid;
  update public.profiles set role = 'vet', full_name = 'Vet B' where id = vet_b_uid;
  update public.profiles set full_name = 'Client' where id = client_uid;

  insert into public.pets (owner_id, name, species, breed, allergies)
  values (client_uid, 'Luna', 'Dog', 'Beagle', '{}')
  returning id into pet_id;

  -- Only vet A has an appointment, so only vet A is the treating vet. This IS
  -- the whole authorization model (0002: "no appointment, no access").
  insert into public.appointments (owner_id, pet_id, service_name, visit_type, scheduled_at, vet_id, vet_name)
  values (client_uid, pet_id, 'Wellness Check', 'In-Clinic', now() + interval '1 day', vet_a_uid, 'Vet A');

  -- (a) the client owns their own city; nobody else writes it.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  update public.profiles set city = 'Omer' where id = client_uid;
  if not found then raise exception 'FAIL (a): client could not set their own city'; end if;
  reset role;
  select city into txt from public.profiles where id = client_uid;
  if txt <> 'Omer' then raise exception 'FAIL (a): city is %, expected Omer', txt; end if;
  raise notice 'OK (a): client sets their own city';

  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_a_uid, 'role', 'authenticated')::text, true);
  -- (b) …and their treating vet can READ it but not rewrite it.
  select city into txt from public.profiles where id = client_uid;
  if txt is distinct from 'Omer' then raise exception 'FAIL (b): treating vet cannot read client city (got %)', txt; end if;
  update public.profiles set city = 'Tel Aviv' where id = client_uid;
  if found then raise exception 'SECURITY FAIL (b): vet rewrote a client''s city'; end if;
  raise notice 'OK (b): vet reads client city, cannot write it';

  -- (c) the treating vet edits the medical columns through the RPC.
  perform public.vet_update_pet(pet_id, 'Golden Retriever', date '2020-04-01', 62.5,
                                array['Chicken', 'Pollen'], 'Mild hip dysplasia.');
  reset role;
  select name, owner_id into txt, ownr from public.pets where id = pet_id;
  if txt <> 'Luna' then raise exception 'SECURITY FAIL (c): vet_update_pet changed the pet name to %', txt; end if;
  if ownr <> client_uid then raise exception 'SECURITY FAIL (c): vet_update_pet moved the pet to owner %', ownr; end if;
  select breed into txt from public.pets where id = pet_id;
  if txt <> 'Golden Retriever' then raise exception 'FAIL (c): breed is %, expected Golden Retriever', txt; end if;
  raise notice 'OK (c): vet edits medical columns; name + owner_id untouched';

  -- (d) full replace, not coalesce-patch: a vet can CLEAR the allergy list.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_a_uid, 'role', 'authenticated')::text, true);
  perform public.vet_update_pet(pet_id, 'Golden Retriever', date '2020-04-01', 62.5, '{}', null);
  reset role;
  select cardinality(allergies) into n from public.pets where id = pet_id;
  if n <> 0 then raise exception 'FAIL (d): allergies not clearable (% left)', n; end if;
  raise notice 'OK (d): allergies clearable';

  -- (e) a vet with no appointment for this pet is rejected outright.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_b_uid, 'role', 'authenticated')::text, true);
  begin
    perform public.vet_update_pet(pet_id, 'Poodle', null, 1, '{}', 'planted');
    raise exception 'SECURITY FAIL (e): non-treating vet updated a pet';
  exception
    when insufficient_privilege then
      raise notice 'OK (e): non-treating vet rejected (42501)';
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      raise notice 'OK (e): non-treating vet rejected (%)', sqlerrm;
  end;
  begin
    perform public.vet_add_care_event(pet_id, 'vaccine', 'Planted rabies shot');
    raise exception 'SECURITY FAIL (e): non-treating vet added a care event';
  exception
    when insufficient_privilege then
      raise notice 'OK (e): non-treating vet care event rejected (42501)';
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      raise notice 'OK (e): non-treating vet care event rejected (%)', sqlerrm;
  end;
  reset role;

  -- (f) the client cannot call the vet RPCs on their own pet either — the
  --     is_vet_side() half of the guard, not just is_my_patient().
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  begin
    perform public.vet_update_pet(pet_id, 'Poodle', null, 1, '{}', null);
    raise exception 'SECURITY FAIL (f): a client called vet_update_pet';
  exception
    when insufficient_privilege then
      raise notice 'OK (f): client rejected from vet_update_pet (42501)';
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      raise notice 'OK (f): client rejected from vet_update_pet (%)', sqlerrm;
  end;
  reset role;

  -- (g) the vet's care event is filed under the CLIENT — which is what makes it
  --     show up on the client's own timeline with no further policy change.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_a_uid, 'role', 'authenticated')::text, true);
  select id into ev_id from public.vet_add_care_event(
    pet_id, 'vaccine', 'Rabies booster', 'Batch 44-B', current_date, 'syringe',
    array[pet_id::text || '/1700000000.pdf']);
  reset role;
  select owner_id into ownr from public.care_events where id = ev_id;
  if ownr <> client_uid then raise exception 'SECURITY FAIL (g): care event filed under % not the client', ownr; end if;

  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  select count(*) into n from public.care_events where id = ev_id;
  if n <> 1 then raise exception 'FAIL (g): the client cannot see the event their vet filed'; end if;
  select cardinality(attachment_paths) into n from public.care_events where id = ev_id;
  if n <> 1 then raise exception 'FAIL (g): attachment path did not persist'; end if;
  reset role;
  raise notice 'OK (g): vet-filed care event lands on the client timeline, with its attachment';

  -- (h) an empty title is refused (the one thing the table's CHECKs don't cover).
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_a_uid, 'role', 'authenticated')::text, true);
  begin
    perform public.vet_add_care_event(pet_id, 'visit', '   ');
    raise exception 'FAIL (h): blank title accepted';
  exception
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      raise notice 'OK (h): blank title rejected (%)', sqlerrm;
  end;
  reset role;

  raise notice 'ALL SECURITY CHECKS PASSED';
end $$;

rollback;

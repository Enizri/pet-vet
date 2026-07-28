-- Security check for 0007_vet_menu.sql. Self-contained: creates its own
-- ephemeral users and runs entirely inside a transaction that is ROLLED BACK,
-- so it changes nothing. Run as the service role (Supabase SQL editor, or
-- `psql "$DATABASE_URL" -f this` against a local `supabase start`) AFTER the
-- migrations are applied. It raises if any security property is violated;
-- otherwise it prints OK notices ending in "ALL SECURITY CHECKS PASSED".
--
-- Emulates an authenticated caller the way the app does: set role `authenticated`
-- + a request.jwt.claims sub, so auth.uid() resolves inside the RLS path.

begin;

insert into public.vet_codes (code, label) values ('900011', 'menu-rls A');

do $$
declare
  vet_uid    uuid := gen_random_uuid();
  vet_b_uid  uuid := gen_random_uuid();
  client_uid uuid := gen_random_uuid();
  mgr_uid    uuid := gen_random_uuid();
  n          int;
  svc_id     uuid;
begin
  -- Ephemeral auth users; the on-signup trigger creates their (client) profiles.
  insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
  values (vet_uid,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'menu-vet@example.invalid',    now(), now()),
         (vet_b_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'menu-vet-b@example.invalid',  now(), now()),
         (client_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'menu-client@example.invalid', now(), now()),
         (mgr_uid,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'menu-mgr@example.invalid',    now(), now());

  -- (a) claim_vet's role UPDATE fires the seed trigger: 12 services + 6 hours.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_uid, 'role', 'authenticated')::text, true);
  perform public.claim_vet('900011');
  reset role;
  select count(*) into n from public.vet_services where vet_id = vet_uid;
  if n <> 12 then raise exception 'FAIL (a): claim seeded % services, expected 12', n; end if;
  select count(*) into n from public.vet_hours where vet_id = vet_uid;
  if n <> 6 then raise exception 'FAIL (a): claim seeded % hours rows, expected 6', n; end if;
  raise notice 'OK (a): claim_vet promotion seeded 12 services + 6 hours rows';

  -- (b) a hand-promoted manager (service role, the only path there is) is seeded too.
  update public.profiles set role = 'manager' where id = mgr_uid;
  select count(*) into n from public.vet_services where vet_id = mgr_uid;
  if n <> 12 then raise exception 'FAIL (b): manager promotion seeded % services, expected 12', n; end if;
  raise notice 'OK (b): hand-promoted manager seeded';

  -- (c) re-seeding is a no-op — a vet's edits are never clobbered.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_uid, 'role', 'authenticated')::text, true);
  delete from public.vet_services where vet_id = vet_uid and visit_type = 'Virtual';
  reset role;
  perform public.seed_vet_defaults(vet_uid);
  select count(*) into n from public.vet_services where vet_id = vet_uid;
  if n <> 8 then raise exception 'FAIL (c): re-seed clobbered edits (% services)', n; end if;
  raise notice 'OK (c): re-seed is a no-op on a seeded vet';

  -- (d) a client can read a vet's menu and hours (the booking wizard path)…
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  select count(*) into n from public.vet_services where vet_id = vet_uid;
  if n <> 8 then raise exception 'SECURITY FAIL (d): client sees % services, expected 8', n; end if;
  select count(*) into n from public.vet_hours where vet_id = vet_uid;
  if n <> 6 then raise exception 'SECURITY FAIL (d): client sees % hours rows, expected 6', n; end if;
  raise notice 'OK (d): client can read menu + hours';

  -- (e) …but cannot write any of it.
  begin
    insert into public.vet_services (vet_id, visit_type, name, price)
    values (client_uid, 'In-Clinic', 'Rogue Service', 1);
    raise exception 'SECURITY FAIL (e): client INSERT into vet_services succeeded';
  exception
    when insufficient_privilege then
      raise notice 'OK (e): client vet_services INSERT rejected (42501)';
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      raise notice 'OK (e): client vet_services INSERT rejected (%)', sqlerrm;
  end;
  update public.vet_services set price = 0 where vet_id = vet_uid;
  if found then raise exception 'SECURITY FAIL (e): client UPDATE touched a vet''s services'; end if;
  delete from public.vet_hours where vet_id = vet_uid;
  if found then raise exception 'SECURITY FAIL (e): client DELETE touched a vet''s hours'; end if;
  raise notice 'OK (e): client UPDATE/DELETE affect no rows';
  reset role;

  -- (f) vet B cannot write vet A's rows (nor insert rows stamped with A's id).
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_b_uid, 'role', 'authenticated')::text, true);
  reset role;
  update public.profiles set role = 'vet' where id = vet_b_uid;  -- promote B (service role)
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_b_uid, 'role', 'authenticated')::text, true);
  update public.vet_services set price = 0 where vet_id = vet_uid;
  if found then raise exception 'SECURITY FAIL (f): vet B updated vet A''s services'; end if;
  begin
    insert into public.vet_services (vet_id, visit_type, name, price)
    values (vet_uid, 'In-Clinic', 'Planted Service', 1);
    raise exception 'SECURITY FAIL (f): vet B inserted a row as vet A';
  exception
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      raise notice 'OK (f): vet B blocked from inserting as vet A (%)', sqlerrm;
  end;
  raise notice 'OK (f): vet B cannot touch vet A''s rows';

  -- (g) a vet CAN manage their own menu and hours.
  insert into public.vet_services (vet_id, visit_type, name, description, price)
  values (vet_b_uid, 'In-Clinic', 'Dental Cleaning', 'Scale and polish under sedation.', 480)
  returning id into svc_id;
  update public.vet_services set price = 500 where id = svc_id;
  if not found then raise exception 'FAIL (g): vet could not update their own service'; end if;
  delete from public.vet_hours where vet_id = vet_b_uid and weekday = 5;
  if not found then raise exception 'FAIL (g): vet could not close their own Friday'; end if;
  raise notice 'OK (g): vet manages their own menu + hours';
  reset role;

  raise notice 'ALL SECURITY CHECKS PASSED';
end $$;

rollback;

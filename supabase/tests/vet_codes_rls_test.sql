-- Security check for 0003_vet_codes.sql and 0006_manager.sql. Self-contained: it creates its own
-- ephemeral users + codes and runs entirely inside a transaction that is ROLLED
-- BACK, so it changes nothing. Run as the service role (Supabase SQL editor, or
-- `psql "$DATABASE_URL" -f this` against a local `supabase start`) AFTER the
-- migrations are applied. It raises if any security property is violated;
-- otherwise it prints OK notices ending in "ALL SECURITY CHECKS PASSED".
--
-- Emulates an authenticated caller the way the app does: set role `authenticated`
-- + a request.jwt.claims sub, so auth.uid() resolves inside the RLS/RPC path.

begin;

-- Two claimable codes, rolled back with everything else.
insert into public.vet_codes (code, label) values ('900001', 'rls-test A'), ('900002', 'rls-test B');

do $$
declare
  vet_uid    uuid := gen_random_uuid();
  client_uid uuid := gen_random_uuid();
  fresh_uid  uuid := gen_random_uuid();
  mgr_uid    uuid := gen_random_uuid();
  r          text;
  bound      uuid;
  minted     text;
  seen       int;
begin
  -- Ephemeral auth users; the on-signup trigger creates their (client) profiles.
  insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
  values (vet_uid,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-vet@example.invalid',    now(), now()),
         (client_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-client@example.invalid', now(), now()),
         (fresh_uid,  '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-fresh@example.invalid',  now(), now()),
         (mgr_uid,    '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-mgr@example.invalid',    now(), now());

  -- The manager is promoted by hand, as service role — the only path there is.
  update public.profiles set role = 'manager' where id = mgr_uid;

  -- Promote vet_uid via the real path: claim 900001 → role=vet, vet_code=900001.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_uid, 'role', 'authenticated')::text, true);
  perform public.claim_vet('900001');
  reset role;
  select role into r from public.profiles where id = vet_uid;
  if r <> 'vet' then raise exception 'FAIL (claim): claim_vet did not promote the caller to vet'; end if;
  raise notice 'OK (claim): claim_vet promoted the caller to vet';

  -- (a) a client must NOT be able to self-promote to vet via a direct UPDATE.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  begin
    update public.profiles set role = 'vet' where id = client_uid;
    if found then raise exception 'SECURITY FAIL (a): client self-promoted to vet via direct UPDATE'; end if;
    raise notice 'OK (a): direct role UPDATE affected no rows';
  exception
    when insufficient_privilege then
      raise notice 'OK (a): direct role UPDATE rejected (42501, column not grantable)';
  end;
  reset role;

  -- (a2) a client must NOT be able to INSERT a profile row (INSERT revoked), so it
  -- can't sneak in a role='vet' row around the trigger.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  begin
    insert into public.profiles (id, full_name, role) values (gen_random_uuid(), 'x', 'vet');
    raise exception 'SECURITY FAIL (a2): client INSERT into profiles succeeded';
  exception
    when insufficient_privilege then
      raise notice 'OK (a2): profiles INSERT rejected (42501)';
  end;
  reset role;

  -- (b) bind_vet: a client binds to the vet by their code (900001).
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  perform public.bind_vet('900001');
  reset role;
  select selected_vet_id into bound from public.profiles where id = client_uid;
  if bound is distinct from vet_uid then raise exception 'FAIL (b): bind_vet did not bind the client to the vet'; end if;
  raise notice 'OK (b): bind_vet bound the client to the vet';

  -- (guard) an existing vet cannot claim another code (would orphan their vet_code).
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', vet_uid, 'role', 'authenticated')::text, true);
  begin
    perform public.claim_vet('900002');
    raise exception 'FAIL (guard): an existing vet claimed another code';
  exception
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      if sqlerrm <> 'You already have a vet account' then
        raise exception 'FAIL (guard): unexpected error: %', sqlerrm;
      end if;
      raise notice 'OK (guard): existing vet blocked from claiming (%)', sqlerrm;
  end;
  reset role;

  -- (c) reuse: a fresh client cannot claim the already-used code 900001.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', fresh_uid, 'role', 'authenticated')::text, true);
  begin
    perform public.claim_vet('900001');
    raise exception 'FAIL (c): an already-used code was accepted';
  exception
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      if sqlerrm <> 'That code has already been used' then
        raise exception 'FAIL (c): unexpected error: %', sqlerrm;
      end if;
      raise notice 'OK (c): reused code rejected (%)', sqlerrm;
  end;
  reset role;

  -- ── 0006_manager.sql ───────────────────────────────────────────────────────

  -- (d) a non-manager cannot mint an invite.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  begin
    perform public.create_vet_invite('should not happen');
    raise exception 'SECURITY FAIL (d): a client minted a vet invite';
  exception
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      if sqlerrm <> 'Only a manager can invite veterinarians' then
        raise exception 'FAIL (d): unexpected error: %', sqlerrm;
      end if;
      raise notice 'OK (d): client blocked from create_vet_invite (%)', sqlerrm;
  end;
  reset role;

  -- (e) a manager mints an invite, stamped with their id, and can read it back.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', mgr_uid, 'role', 'authenticated')::text, true);
  select code into minted from public.create_vet_invite('rls-test clinic');
  if minted !~ '^\d{6}$' then raise exception 'FAIL (e): create_vet_invite returned %', minted; end if;
  select count(*) into seen from public.vet_codes where code = minted and created_by = mgr_uid;
  if seen <> 1 then raise exception 'FAIL (e): manager cannot read back their own invite'; end if;
  raise notice 'OK (e): manager minted % and can read it', minted;

  -- (f) …but cannot write vet_codes directly (grants revoked, and no write policy).
  begin
    insert into public.vet_codes (code, label) values ('900003', 'hand-rolled');
    raise exception 'SECURITY FAIL (f): manager INSERT into vet_codes succeeded';
  exception
    when insufficient_privilege then
      raise notice 'OK (f): vet_codes INSERT rejected (42501)';
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      raise notice 'OK (f): vet_codes INSERT rejected (%)', sqlerrm;
  end;

  -- (g) a manager redeeming a vet code would silently demote themselves.
  begin
    perform public.claim_vet('900002');
    raise exception 'SECURITY FAIL (g): a manager claimed a vet code and lost the role';
  exception
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      if sqlerrm <> 'You already have a vet account' then
        raise exception 'FAIL (g): unexpected error: %', sqlerrm;
      end if;
      raise notice 'OK (g): manager blocked from claiming (%)', sqlerrm;
  end;
  reset role;
  select role into r from public.profiles where id = mgr_uid;
  if r <> 'manager' then raise exception 'SECURITY FAIL (g): manager role was overwritten with %', r; end if;

  -- (h) another manager's / a client's invites are invisible.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', client_uid, 'role', 'authenticated')::text, true);
  select count(*) into seen from public.vet_codes;
  if seen <> 0 then raise exception 'SECURITY FAIL (h): a client can see % vet_codes rows', seen; end if;
  raise notice 'OK (h): vet_codes invisible to a client';

  -- (i) …and a client cannot revoke a manager's invite.
  begin
    perform public.revoke_vet_invite(minted);
    raise exception 'SECURITY FAIL (i): a client revoked someone else''s invite';
  exception
    when others then
      if sqlerrm like 'FAIL%' or sqlerrm like 'SECURITY FAIL%' then raise; end if;
      raise notice 'OK (i): client blocked from revoking (%)', sqlerrm;
  end;
  reset role;
  select count(*) into seen from public.vet_codes where code = minted;
  if seen <> 1 then raise exception 'SECURITY FAIL (i): the invite was deleted anyway'; end if;

  -- (j) the manager can revoke their own unclaimed invite.
  set local role authenticated;
  perform set_config('request.jwt.claims',
                     json_build_object('sub', mgr_uid, 'role', 'authenticated')::text, true);
  perform public.revoke_vet_invite(minted);
  reset role;
  select count(*) into seen from public.vet_codes where code = minted;
  if seen <> 0 then raise exception 'FAIL (j): revoke_vet_invite left the code in place'; end if;
  raise notice 'OK (j): manager revoked their own unclaimed invite';

  raise notice 'ALL SECURITY CHECKS PASSED';
end $$;

rollback;

-- Preferred Paws — the manager role and in-app vet invites.
-- Run AFTER 0003_vet_codes.sql. Re-runnable: guarded adds, functions replaced,
-- policies and grants reapplied idempotently.
--
-- Adds a third role. Until now a vet could only exist because someone on our team
-- hand-seeded a code into vet_codes over SQL and passed it along out of band. A
-- manager mints those codes from inside the app instead; the redemption path is
-- unchanged (vet types the code at (auth)/vet → claim_vet).
--
-- A manager is a vet plus a team screen: same schedule, same client roster, same
-- policies. Seeing the whole practice's appointments/clients is deliberately NOT
-- part of this — the upgrade path is `or public.is_manager()` on 0002's
-- "appointments: vet read" and "profiles: vet read client".
--
-- ORDERING — two ways to break this chain by re-running an earlier file alone:
--   * 0002 after this: its check (role in ('client','vet')) can no longer be
--     validated once a manager row exists, so the ALTER fails outright. Loud.
--   * 0002 after 0003: re-grants blanket INSERT/UPDATE on profiles and silently
--     reopens the privilege-escalation hole 0003 closed. Silent, and worse.
-- Re-running the whole chain in order (0001→…→0006) is fine; the tail here
-- re-narrows the grants last.

-- ── role ─────────────────────────────────────────────────────────────────────
-- Still a text column + CHECK, not an enum (0002 chose it, nothing since needs
-- the enum's ordering or type safety). Widening is a constraint swap.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('client', 'vet', 'manager'));

-- ── who minted a code ────────────────────────────────────────────────────────
-- Null for the codes our team seeded by hand before managers existed; those
-- simply never show on anyone's team screen, which is correct — they predate
-- every manager.
alter table public.vet_codes
  add column if not exists created_by uuid references auth.users (id) on delete set null;

create index if not exists vet_codes_created_by_idx on public.vet_codes (created_by);

-- ── is_manager: the role test, in one place ──────────────────────────────────
-- security definer for the same reason as 0002's is_my_patient/is_my_client: a
-- policy that reads profiles inline is evaluated under profiles' own RLS and
-- re-planned per row.
create or replace function public.is_manager()
returns boolean
language sql
stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'manager');
$$;

revoke execute on function public.is_manager() from public, anon;
grant execute on function public.is_manager() to authenticated;

-- ── vet_codes: a manager reads the codes they minted ─────────────────────────
-- The table's RLS has had zero policies since 0003 (definer functions and the
-- service role only). This adds exactly one, for SELECT. No INSERT/UPDATE/DELETE
-- policy exists, so writes stay blocked for everyone including managers — they
-- go through the functions below, which validate.
drop policy if exists "vet_codes: manager read" on public.vet_codes;
create policy "vet_codes: manager read" on public.vet_codes
  for select to authenticated
  using (created_by = auth.uid() and public.is_manager());

-- ── create_vet_invite: a manager mints a code ────────────────────────────────
create or replace function public.create_vet_invite(p_label text default null)
returns public.vet_codes
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_try  text;
  v_code text;
  v_row  public.vet_codes;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid and role = 'manager') then
    raise exception 'Only a manager can invite veterinarians';
  end if;

  -- A 6-digit code lives in TWO namespaces: vet_codes.code (an unredeemed
  -- invite) and profiles.vet_code (a claimed vet's live client-referral code,
  -- which 0003 unique-indexed). Check only the first and a colliding code
  -- inserts happily here, then fails with a 23505 inside claim_vet — later, on
  -- someone else's device, as an opaque error. Check both.
  for i in 1..20 loop
    v_try := lpad((floor(random() * 1000000))::int::text, 6, '0');
    if not exists (select 1 from public.vet_codes where code = v_try)
       and not exists (select 1 from public.profiles where vet_code = v_try) then
      v_code := v_try;
      exit;
    end if;
  end loop;
  if v_code is null then
    raise exception 'Could not generate a free code, please try again';
  end if;

  insert into public.vet_codes (code, label, created_by)
  values (v_code, nullif(trim(p_label), ''), v_uid)
  returning * into v_row;

  return v_row;
end;
$$;

revoke execute on function public.create_vet_invite(text) from public, anon;
grant execute on function public.create_vet_invite(text) to authenticated;

-- ── revoke_vet_invite: take back a code nobody redeemed ──────────────────────
-- Unclaimed only. Deleting a claimed code would strand a working vet: their
-- profiles.vet_code stays, so clients can still bind, but the audit trail of who
-- let them in disappears.
create or replace function public.revoke_vet_invite(p_code text)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.vet_codes
   where code = trim(p_code) and created_by = v_uid and claimed_by is null;

  if not found then
    raise exception 'That invite is not yours to revoke, or it has already been used';
  end if;
end;
$$;

revoke execute on function public.revoke_vet_invite(text) from public, anon;
grant execute on function public.revoke_vet_invite(text) to authenticated;

-- ── widen the three places that hardcode role = 'vet' ────────────────────────
-- A manager practices like a vet, so anywhere "is this a vet?" really meant "is
-- this someone on the clinic side?" has to admit them.

-- 1. claim_vet's already-a-vet guard. WITHOUT the manager arm, a manager who
--    redeems an invite silently DEMOTES themselves to role = 'vet'.
--    (Otherwise identical to 0003's version.)
create or replace function public.claim_vet(p_code text)
returns public.profiles
language plpgsql
security definer set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_code    text := trim(p_code);
  v_claimed uuid;
  v_me      public.profiles;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  -- An existing vet re-claiming would overwrite their vet_code and orphan any
  -- clients bound to the old one; a manager would additionally lose the role.
  if exists (select 1 from public.profiles where id = v_uid and role in ('vet', 'manager')) then
    raise exception 'You already have a vet account';
  end if;

  -- Lock the code row so two racing signups can't both claim the same code.
  select claimed_by into v_claimed from public.vet_codes where code = v_code for update;
  if not found then
    raise exception 'That code is not valid';
  end if;
  if v_claimed is not null then
    raise exception 'That code has already been used';
  end if;

  update public.vet_codes
     set claimed_by = v_uid, claimed_at = now()
   where code = v_code;

  update public.profiles
     set role = 'vet', vet_code = v_code
   where id = v_uid
   returning * into v_me;

  return v_me;
end;
$$;

revoke execute on function public.claim_vet(text) from public;
grant execute on function public.claim_vet(text) to authenticated;

-- 2. bind_vet's lookup — otherwise a client can never bind to a manager who
--    sees patients. (Otherwise identical to 0003's version.)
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
   where role in ('vet', 'manager') and vet_code = trim(p_code);
  if v_vet is null then
    raise exception 'That code does not match a vet';
  end if;

  -- Attribution is first-touch: stamp the acquisition source only the first
  -- time, so a later re-bind can't rewrite how they originally arrived. (All SET
  -- expressions read the pre-update row.)
  update public.profiles
     set selected_vet_id    = v_vet,
         referred_by_vet_id = coalesce(referred_by_vet_id, v_vet),
         acquisition_source = case when referred_by_vet_id is null then 'vet_referral' else acquisition_source end
   where id = v_uid
   returning * into v_me;

  return v_me;
end;
$$;

revoke execute on function public.bind_vet(text) from public;
grant execute on function public.bind_vet(text) to authenticated;

-- 3. The booking directory. Also what lets the team screen read the name of a
--    vet who claimed one of the manager's invites.
drop policy if exists "profiles: vet directory" on public.profiles;
create policy "profiles: vet directory" on public.profiles
  for select to authenticated
  using (role in ('vet', 'manager'));

-- ── re-narrow the grants (must stay last) ────────────────────────────────────
-- Same lock 0003 ends with, repeated so applying the chain in order leaves the
-- narrow grants in force no matter which file ran last.
revoke insert, update on public.profiles from authenticated;
grant  update (full_name, avatar_url) on public.profiles to authenticated;

-- vet_codes came with full DML for `authenticated` from Supabase's default
-- privileges (not from 0002's one-time grant-on-all-tables, which predates the
-- table). Until now RLS-with-no-policies was the only thing standing between a
-- client and `insert into vet_codes`. The SELECT policy above doesn't change
-- that, but leaving the write privileges in place makes the block incidental —
-- revoke them so it's a lock.
revoke insert, update, delete on public.vet_codes from authenticated;
grant  select on public.vet_codes to authenticated;

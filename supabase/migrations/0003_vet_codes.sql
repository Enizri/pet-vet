-- Preferred Paws — vet access codes, client↔vet binding, acquisition tracking.
-- Run AFTER 0002_roles.sql. Re-runnable: guarded adds, functions replaced,
-- grants/policies reapplied idempotently.
--
-- Reintroduces a SAFE self-serve vet signup. 0002 removed self-serve vet signup
-- precisely because a client could otherwise mint themselves role='vet'. We let a
-- vet self-serve ONLY by redeeming a code we handed them out-of-band, and we close
-- the door 0002 left ajar: 0001's "profiles: owner update"/"owner insert" policies
-- + 0002's blanket column INSERT/UPDATE grant together let any client run
--   update profiles set role='vet' where id = auth.uid();
-- The grants are narrowed below so role / vet_code / selected_vet_id / referral
-- columns are writable ONLY through the security-definer functions here.
--
-- ORDERING: apply strictly after 0002. Do NOT re-run 0002 by itself afterwards —
-- 0002:31 re-grants blanket INSERT/UPDATE on all tables to `authenticated`, which
-- would silently reopen the escalation hole this migration closes. Re-running the
-- whole chain in order (0001→0002→0003) is fine; 0003 re-narrows the grant last.

-- ── columns ──────────────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists vet_code           text,
  add column if not exists selected_vet_id     uuid references auth.users (id) on delete set null,
  add column if not exists acquisition_source  text not null default 'organic',
  add column if not exists referred_by_vet_id  uuid references auth.users (id) on delete set null;

alter table public.profiles drop constraint if exists profiles_acq_source_check;
alter table public.profiles add constraint profiles_acq_source_check
  check (acquisition_source in ('organic', 'vet_referral'));

-- One vet per code; nulls (every client) are exempt from the uniqueness.
create unique index if not exists profiles_vet_code_idx
  on public.profiles (vet_code) where vet_code is not null;

-- ── vet_codes: the pool of codes we hand to clinics ──────────────────────────
create table if not exists public.vet_codes (
  code        text primary key,
  label       text,                       -- clinic / vet name, for our own reference
  claimed_by  uuid references auth.users (id) on delete set null,
  claimed_at  timestamptz,
  created_at  timestamptz not null default now()
);
-- RLS on with NO policies = no anon/authenticated access at all. Only the
-- security-definer functions below (which run as owner and bypass RLS) and the
-- service role ever touch this table. Codes are seeded by our team via SQL.
alter table public.vet_codes enable row level security;

-- ── claim_vet: a signed-in user redeems a code to become a vet ───────────────
-- security definer so it can write role / vet_code (the authenticated role can't,
-- see the grant narrowing at the bottom) and touch vet_codes (no client policy).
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
  -- clients bound to the old one — refuse.
  if exists (select 1 from public.profiles where id = v_uid and role = 'vet') then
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

-- ── bind_vet: a client binds to the vet whose code they entered ──────────────
-- Adapted from main's 0007_client_vet_binding.sql. security definer so the code
-- lookup and the client's own selected_vet_id write both happen as owner. Also
-- stamps the acquisition source for analytics.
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

  -- Bind (or re-bind) the caller to this vet. Attribution is first-touch: stamp
  -- the acquisition source only the first time, so a later re-bind (e.g. an
  -- already-referred or organic client who taps another vet's link) can't rewrite
  -- how they originally arrived. (All SET expressions read the pre-update row.)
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

-- ── lock down who can write the sensitive profile columns ────────────────────
-- Without this the code gate is theater (see header). Narrow the privileges so a
-- client can only edit their display fields; role / vet_code / selected_vet_id and
-- the referral columns are writable solely by the definer functions above.
--   UPDATE: the only app write is updateProfile({ full_name }) — still allowed.
--   INSERT: the app never inserts profile rows (the security-definer
--     handle_new_user trigger does), so revoke it outright. Otherwise a client
--     could attempt insert({ id: myUid, role: 'vet' }); that's blocked today only
--     incidentally (PK conflict with the trigger row + no DELETE policy) — a real
--     lock, not an accident, closes it for good.
revoke insert, update on public.profiles from authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;

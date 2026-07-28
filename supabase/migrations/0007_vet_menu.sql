-- Preferred Paws — per-vet service menus and working hours.
-- Run AFTER 0006_manager.sql. Re-runnable: guarded DDL, functions replaced,
-- policies dropped/recreated, seed is a no-op on already-seeded vets.
--
-- Until now the booking wizard ran on hardcoded data: a static service menu in
-- src/lib/services.ts and a fixed 5-slot TIMES list. These two tables move both
-- under each vet's control; the client wizard reads them for whichever vet was
-- picked. Prices become numeric (displayed as ₪ by the app); appointments keep
-- persisting service_name + price as snapshot text, so history shows what the
-- client agreed to even after the vet edits or deletes the service.
--
-- Ownership is per vet (managers included) — there is no clinic entity. Writes
-- are plain table CRUD under RLS, not RPCs: owned rows with no cross-row
-- invariant to defend.

-- ── vet_services: one row per offered treatment ──────────────────────────────
create table if not exists public.vet_services (
  id          uuid primary key default gen_random_uuid(),
  vet_id      uuid not null references public.profiles (id) on delete cascade,
  visit_type  text not null check (visit_type in ('In-Clinic', 'Home Visit', 'Virtual')),
  name        text not null check (length(trim(name)) > 0),
  description text,
  price       numeric(8,2) not null check (price >= 0),
  -- Matches the ServiceIcon union in src/lib/services.ts. Seeded rows carry the
  -- curated icons; the editor doesn't expose the column, so vet-created rows
  -- fall back to 'paw'.
  icon        text not null default 'paw'
              check (icon in ('heart', 'shield', 'cross', 'paw', 'brain', 'bowl')),
  position    int  not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists vet_services_vet_idx on public.vet_services (vet_id);

-- ── vet_hours: weekly opening hours, one row per open weekday ────────────────
-- Times are minutes since midnight (ints — trivial slot math, no time-string
-- parsing). weekday follows JS Date.getDay(): 0 = Sunday. A closed day simply
-- has no row.
create table if not exists public.vet_hours (
  vet_id    uuid not null references public.profiles (id) on delete cascade,
  weekday   int  not null check (weekday between 0 and 6),
  open_min  int  not null check (open_min  between 0 and 1439),
  close_min int  not null check (close_min between 1 and 1440),
  slot_min  int  not null default 60 check (slot_min between 5 and 480),
  primary key (vet_id, weekday),
  check (close_min > open_min)
);

-- ── is_vet_side: "is the caller a vet or manager?", in one place ─────────────
-- Same shape and rationale as 0006's is_manager: definer so policies don't
-- evaluate profiles under its own RLS per row.
create or replace function public.is_vet_side()
returns boolean
language sql
stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('vet', 'manager'));
$$;

revoke execute on function public.is_vet_side() from public, anon;
grant execute on function public.is_vet_side() to authenticated;

-- ── RLS ──────────────────────────────────────────────────────────────────────
-- Reads are open to every authenticated user: the booking directory already
-- shows every vet's name to any signed-in client (0006 "profiles: vet
-- directory"), and a price menu + opening hours are the public face of a
-- clinic, not sensitive data. Writes: only the owning vet/manager.
alter table public.vet_services enable row level security;
alter table public.vet_hours    enable row level security;

drop policy if exists "vet_services: read" on public.vet_services;
create policy "vet_services: read" on public.vet_services
  for select to authenticated using (true);

drop policy if exists "vet_services: owner write" on public.vet_services;
create policy "vet_services: owner write" on public.vet_services
  for all to authenticated
  using (vet_id = auth.uid() and public.is_vet_side())
  with check (vet_id = auth.uid() and public.is_vet_side());

drop policy if exists "vet_hours: read" on public.vet_hours;
create policy "vet_hours: read" on public.vet_hours
  for select to authenticated using (true);

drop policy if exists "vet_hours: owner write" on public.vet_hours;
create policy "vet_hours: owner write" on public.vet_hours
  for all to authenticated
  using (vet_id = auth.uid() and public.is_vet_side())
  with check (vet_id = auth.uid() and public.is_vet_side());

-- ── seed defaults: the old hardcoded menu + an Israeli clinic week ───────────
-- Exact rows from src/lib/services.ts (EN strings; same numerals, now ₪).
-- Hours: Sun–Thu 9:00–17:00, Fri 9:00–13:00, Sat closed, 60-minute slots. The
-- old 9/10/11/14/15:30 grid isn't representable as uniform slots, so seeded
-- vets get a plain hourly grid instead.
create or replace function public.seed_vet_defaults(p_vet uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  -- No-op once the vet has any menu or hours: keeps the backfill below
  -- re-runnable and the promotion trigger idempotent, and never clobbers a
  -- vet's own edits (including "I deleted everything on purpose" — deleting
  -- all services while keeping hours, or vice versa, stays deleted).
  if exists (select 1 from public.vet_services where vet_id = p_vet)
     or exists (select 1 from public.vet_hours where vet_id = p_vet) then
    return;
  end if;

  insert into public.vet_services (vet_id, visit_type, name, description, price, icon, position) values
    (p_vet, 'In-Clinic',  'Wellness Check',         'Routine exam and wellness review in the comfort of our clinic.', 250, 'heart',  0),
    (p_vet, 'In-Clinic',  'Vaccine & Prevention',   'Core vaccines and parasite prevention.',                         275, 'shield', 1),
    (p_vet, 'In-Clinic',  'Sick Visit',             'For new or existing health concerns.',                           300, 'cross',  2),
    (p_vet, 'In-Clinic',  'Senior Pet Care',        'Comprehensive senior wellness and diagnostics.',                 350, 'paw',    3),
    (p_vet, 'Home Visit', 'Wellness Check',         'Routine exam and wellness review in the comfort of your home.',  250, 'heart',  0),
    (p_vet, 'Home Visit', 'Vaccine & Prevention',   'Core vaccines and parasite prevention.',                         275, 'shield', 1),
    (p_vet, 'Home Visit', 'Sick Visit',             'For new or existing health concerns.',                           300, 'cross',  2),
    (p_vet, 'Home Visit', 'Senior Pet Care',        'Comprehensive senior wellness and diagnostics.',                 350, 'paw',    3),
    (p_vet, 'Virtual',    'Behavior Consultation',  'Anxiety, behavior changes, or training support.',                200, 'brain',  0),
    (p_vet, 'Virtual',    'Skin & Allergy Support', 'Itching, rashes, or skin irritations.',                          175, 'shield', 1),
    (p_vet, 'Virtual',    'Nutrition Guidance',     'Diet, weight management, or feeding questions.',                 150, 'bowl',   2),
    (p_vet, 'Virtual',    'General Wellness Check', 'General questions & wellness advice.',                           150, 'heart',  3);

  insert into public.vet_hours (vet_id, weekday, open_min, close_min, slot_min)
  select p_vet, d, 540, case when d = 5 then 780 else 1020 end, 60
    from generate_series(0, 5) as d;
end;
$$;

-- Only the trigger below and the service role call this; triggers on a definer
-- function run as its owner, so no authenticated grant is needed.
revoke execute on function public.seed_vet_defaults(uuid) from public, anon, authenticated;

-- ── seed on promotion into the clinic side ───────────────────────────────────
-- claim_vet promotes via `update profiles set role = 'vet'`, so this trigger
-- fires there without touching claim_vet. It also covers managers, who are
-- promoted by hand as service role — the only path there is. A profile
-- INSERTed directly with a vet/manager role would slip past, but no such path
-- exists (handle_new_user always creates clients).
create or replace function public.seed_on_promote()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  perform public.seed_vet_defaults(new.id);
  return new;
end;
$$;

revoke execute on function public.seed_on_promote() from public, anon, authenticated;

drop trigger if exists profiles_seed_vet_defaults on public.profiles;
create trigger profiles_seed_vet_defaults
  after update of role on public.profiles
  for each row
  when (new.role in ('vet', 'manager') and new.role is distinct from old.role)
  execute function public.seed_on_promote();

-- ── backfill every existing vet/manager ──────────────────────────────────────
select public.seed_vet_defaults(id) from public.profiles where role in ('vet', 'manager');

-- ── grants (must stay last) ──────────────────────────────────────────────────
-- New tables come out ungranted for `authenticated` on hosted Supabase (0002's
-- one-time grant-on-all-tables predates them) — without these every query
-- 42501s regardless of RLS.
grant select, insert, update, delete on public.vet_services to authenticated;
grant select, insert, update, delete on public.vet_hours    to authenticated;

-- Re-narrow profiles, same lock 0003/0006 end with, so applying the chain in
-- order leaves the narrow grants in force no matter which file ran last.
revoke insert, update on public.profiles from authenticated;
grant  update (full_name, avatar_url) on public.profiles to authenticated;

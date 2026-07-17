-- Preferred Paws — vet 6-digit codes
-- Run AFTER 0005_realtime.sql. Re-runnable: guarded add, partial unique index,
-- functions replaced, backfill only touches rows still missing a code.
--
-- Every vet gets a permanent 6-digit code, generated at signup, that a client
-- can enter on first app open to pick a default vet (see src/app/(auth)/vet-code.tsx).
-- No RLS changes: "profiles: read vets" (0002_roles_slots.sql) already exposes
-- all vet rows — including this new column — to any caller, anon or authenticated.

alter table public.profiles add column if not exists vet_code text;

create unique index if not exists profiles_vet_code_idx
  on public.profiles (vet_code) where vet_code is not null;

-- Generates a random 6-digit numeric code, retrying until it's unused.
create or replace function public.generate_vet_code()
returns text
language plpgsql
security definer set search_path = public
as $$
declare
  v_code text;
begin
  loop
    v_code := lpad(floor(random() * 1000000)::text, 6, '0');
    exit when not exists (select 1 from public.profiles where vet_code = v_code);
  end loop;
  return v_code;
end;
$$;

-- Redefine handle_new_user() (last defined in 0002_roles_slots.sql) to assign
-- a vet_code whenever the new profile is a vet.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta_role text := coalesce(new.raw_user_meta_data ->> 'role', 'client');
  v_code    text;
begin
  if meta_role not in ('client', 'vet') then
    meta_role := 'client';
  end if;
  if meta_role = 'vet' then
    v_code := public.generate_vet_code();
  end if;
  insert into public.profiles (id, full_name, role, vet_code)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), meta_role, v_code);
  return new;
end;
$$;

-- Backfill any pre-existing vet rows (e.g. the seed vet) that don't have a code yet.
update public.profiles set vet_code = public.generate_vet_code()
where role = 'vet' and vet_code is null;

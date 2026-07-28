-- Preferred Paws — client city, the vet's write path into a patient's file, and
-- record attachments.
-- Run AFTER 0007_vet_menu.sql. Re-runnable: guarded DDL, functions replaced,
-- policies dropped/recreated, bucket insert is on-conflict-do-nothing.
--
-- Three things land together because the vet's client screen needs all three.
--
-- 1. profiles.city — clients type their town in "Update my details"; the vet's
--    clients tab groups the roster by it (Omer, Be'er Sheva, …) instead of one
--    flat list. Free text, not an enum or a lookup table: the pilot serves one
--    town, and a table maintained for a string nobody validates buys nothing.
--
-- 2. The first vet WRITE path in this app. 0002 gave vets read-only on their
--    patients and said so out loud. Two definer RPCs open exactly two doors —
--    edit a patient's medical columns, and add an event to its care timeline —
--    and nothing wider. RPCs rather than UPDATE/INSERT policies because
--    `authenticated` already holds table-wide UPDATE on pets (0002's
--    grant-on-all-tables), so a policy cannot be column-scoped without
--    narrowing the OWNER too: a "pets: vet update" policy would also hand the
--    vet name, photos, is_primary and owner_id. A definer function's fixed
--    parameter list IS the column scope. Same reason 0003/0004/0006 use RPCs
--    for every other cross-owner write.
--
-- 3. care_events.attachment_paths + a PRIVATE care-files bucket. A lab result
--    is not a pet photo: pet-photos is public, so anyone holding the URL reads
--    it. This bucket stays private and rows store storage PATHS, not URLs —
--    the app mints a short-lived signed URL on tap.

-- ── profiles.city: where the client lives ────────────────────────────────────
-- Nullable, and it stays null until the client fills it in — the vet's roster
-- groups every cityless client under one "no city" heading rather than hiding
-- them. Vets cannot write it (see the grant at the bottom): it is the client's
-- own detail, same as their name.
alter table public.profiles add column if not exists city text;

-- ── care_events.attachment_paths: files hanging off one record ───────────────
-- Paths inside the care-files bucket, mirroring pets.photo_urls' array shape.
-- Named _paths, not _urls, precisely because these are NOT fetchable as-is.
alter table public.care_events
  add column if not exists attachment_paths text[] not null default '{}';

-- ── vet_update_pet: the medical columns of a patient's chart ─────────────────
-- Six columns, no more. Name, photos, is_primary and owner_id are the client's
-- to change — a vet editing the chart must not be able to rename the dog or
-- move it to another household.
create or replace function public.vet_update_pet(
  p_pet_id        uuid,
  p_breed         text,
  p_birthdate     date,
  p_weight_lbs    numeric,
  p_allergies     text[],
  p_medical_notes text
)
returns public.pets
language plpgsql
security definer set search_path = public
as $$
declare
  updated public.pets;
begin
  if not public.is_vet_side() or not public.is_my_patient(p_pet_id) then
    raise exception 'not your patient' using errcode = '42501';
  end if;

  -- Full replace, not a coalesce-patch: the vet's screen loads the chart and
  -- posts every field back, so clearing the allergy list has to be expressible.
  -- A coalesce here would make "no allergies after all" unsayable.
  update public.pets
     set breed         = nullif(btrim(p_breed), ''),
         birthdate     = p_birthdate,
         weight_lbs    = p_weight_lbs,
         allergies     = coalesce(p_allergies, '{}'),
         medical_notes = nullif(btrim(p_medical_notes), '')
   where id = p_pet_id
  returning * into updated;

  return updated;
end;
$$;

revoke execute on function public.vet_update_pet(uuid, text, date, numeric, text[], text) from public, anon;
grant  execute on function public.vet_update_pet(uuid, text, date, numeric, text[], text) to authenticated;

-- ── vet_add_care_event: a new line on the patient's timeline ─────────────────
-- owner_id is stamped from the pet, not from auth.uid() (whose default would
-- file the vet's own uid) — that is what puts the entry on the CLIENT's
-- timeline, where "care_events: owner all" already renders it with no further
-- change. type/icon are validated by the table's own CHECK constraints; no
-- point restating them here.
create or replace function public.vet_add_care_event(
  p_pet_id           uuid,
  p_type             text,
  p_title            text,
  p_subtitle         text    default null,
  p_occurred_at      date    default null,
  p_icon             text    default 'star',
  p_attachment_paths text[]  default '{}'
)
returns public.care_events
language plpgsql
security definer set search_path = public
as $$
declare
  v_owner uuid;
  created public.care_events;
begin
  if not public.is_vet_side() or not public.is_my_patient(p_pet_id) then
    raise exception 'not your patient' using errcode = '42501';
  end if;
  if coalesce(btrim(p_title), '') = '' then
    raise exception 'title is required' using errcode = '22023';
  end if;

  select owner_id into v_owner from public.pets where id = p_pet_id;

  insert into public.care_events (owner_id, pet_id, type, title, subtitle, icon, occurred_at, attachment_paths)
  values (
    v_owner,
    p_pet_id,
    p_type,
    btrim(p_title),
    nullif(btrim(p_subtitle), ''),
    coalesce(p_icon, 'star'),
    coalesce(p_occurred_at, current_date),
    coalesce(p_attachment_paths, '{}')
  )
  returning * into created;

  return created;
end;
$$;

revoke execute on function public.vet_add_care_event(uuid, text, text, text, date, text, text[]) from public, anon;
grant  execute on function public.vet_add_care_event(uuid, text, text, text, date, text, text[]) to authenticated;

-- ── care-files: private bucket for record attachments ────────────────────────
-- Objects live at {petId}/{timestamp}.{ext}, so the pet row is the access key.
insert into storage.buckets (id, name, public)
values ('care-files', 'care-files', false)
on conflict (id) do nothing;

-- Both policies reach into public.pets under the CALLER's rights, so the two
-- existing pets policies do the work: "pets: owner all" lets the household
-- read, "pets: vet read" (is_my_patient) lets the treating vet. Comparing
-- p.id::text rather than casting the path segment to uuid keeps a junk path
-- from raising instead of simply matching nothing.
drop policy if exists "care-files: pet circle read" on storage.objects;
create policy "care-files: pet circle read" on storage.objects
  for select to authenticated using (
    bucket_id = 'care-files'
    and exists (
      select 1 from public.pets p
       where p.id::text = (storage.foldername(name))[1]
         and (p.owner_id = auth.uid() or public.is_my_patient(p.id))
    )
  );

-- Upload is the vet's alone — the client attaching to their own medical file
-- isn't a flow that exists, and no UPDATE/DELETE policy means an attachment,
-- once filed, cannot be silently swapped or erased.
drop policy if exists "care-files: vet upload" on storage.objects;
create policy "care-files: vet upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'care-files'
    and public.is_vet_side()
    and exists (
      select 1 from public.pets p
       where p.id::text = (storage.foldername(name))[1]
         and public.is_my_patient(p.id)
    )
  );

-- ── grants (must stay last) ──────────────────────────────────────────────────
-- Re-narrow profiles, same lock 0003/0006/0007 end with — now with city, the
-- one column this migration adds to what a user may write about themselves.
revoke insert, update on public.profiles from authenticated;
grant  update (full_name, avatar_url, city) on public.profiles to authenticated;

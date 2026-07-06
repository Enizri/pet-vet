-- ─────────────────────────────────────────────────────────────────────────────
-- Storage: shared 3D pet models (public read only; uploads via service role)
-- Ticket 015. Bucket already created on the live project via storage API;
-- this migration keeps fresh environments reproducible.
-- ─────────────────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('pet-models', 'pet-models', true)
on conflict (id) do nothing;

drop policy if exists "pet-models: public read" on storage.objects;

create policy "pet-models: public read" on storage.objects
  for select using (bucket_id = 'pet-models');

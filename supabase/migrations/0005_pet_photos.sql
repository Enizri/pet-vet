-- Multi-photo pets: photo_urls holds the gallery in display order.
-- photo_url stays the cover (= photo_urls[1]) so list rows, avatars, and the
-- vet side keep reading a single url unchanged.
alter table public.pets
  add column if not exists photo_urls text[] not null default '{}';

update public.pets
  set photo_urls = array[photo_url]
  where photo_url is not null and photo_urls = '{}';

-- Unread tracking for the client<->vet message threads. Each message records
-- whether each side has read it; unread counts only ever look at messages from
-- the OTHER party. Run AFTER 0002. Re-runnable.

alter table public.messages add column if not exists read_by_owner boolean not null default false;
alter table public.messages add column if not exists read_by_vet   boolean not null default false;

-- A brand-new message is "read" for whoever sent it, unread for the other side.
-- (Existing rows: mark them all read so old demo threads don't show as unread.)
update public.messages set read_by_owner = true, read_by_vet = true
 where read_by_owner = false and read_by_vet = false;

create index if not exists messages_unread_owner_idx on public.messages (owner_id, sender, read_by_owner);
create index if not exists messages_unread_vet_idx   on public.messages (vet_id, sender, read_by_vet);

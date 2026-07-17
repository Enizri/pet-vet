-- Enable Supabase Realtime for messages so new messages push to clients live
-- (badge + chat update with no refresh). RLS still applies to realtime, so a user
-- only receives changes for threads they're a participant in.
-- Run AFTER 0002. Re-runnable (guarded).

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

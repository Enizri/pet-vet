import { supabase } from '@/lib/supabase';
import type { Message, Role } from '@/lib/types';

// One thread = one (client, vet) pair. Either participant may read/write it
// (RLS: "messages: participant all").
export async function listThread(ownerId: string, vetId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('owner_id', ownerId)
    .eq('vet_id', vetId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function sendMessage(
  ownerId: string,
  vetId: string,
  sender: 'client' | 'vet',
  body: string,
): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      owner_id: ownerId,
      vet_id: vetId,
      sender,
      body,
      // The sender's own side is read immediately; the other side stays unread.
      read_by_owner: sender === 'client',
      read_by_vet: sender === 'vet',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Mark the OTHER party's messages in this thread as read for the current user.
export async function markThreadRead(ownerId: string, vetId: string, myRole: Role): Promise<void> {
  const q = supabase.from('messages').update(myRole === 'client' ? { read_by_owner: true } : { read_by_vet: true });
  const { error } =
    myRole === 'client'
      ? await q.eq('owner_id', ownerId).eq('vet_id', vetId).eq('sender', 'vet').eq('read_by_owner', false)
      : await q.eq('owner_id', ownerId).eq('vet_id', vetId).eq('sender', 'client').eq('read_by_vet', false);
  if (error) throw error;
}

// One entry per unread message; the value is the OTHER participant's id (the vet
// for a client, the client for a vet). Callers tally per-peer + total.
export async function listUnreadPeers(myRole: Role, myId: string): Promise<string[]> {
  if (myRole === 'client') {
    const { data, error } = await supabase
      .from('messages')
      .select('vet_id')
      .eq('owner_id', myId)
      .eq('sender', 'vet')
      .eq('read_by_owner', false);
    if (error) throw error;
    return (data ?? []).map((r) => r.vet_id).filter((id): id is string => !!id);
  }
  const { data, error } = await supabase
    .from('messages')
    .select('owner_id')
    .eq('vet_id', myId)
    .eq('sender', 'client')
    .eq('read_by_vet', false);
  if (error) throw error;
  return (data ?? []).map((r) => r.owner_id);
}

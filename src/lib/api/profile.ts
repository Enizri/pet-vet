import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, patch: Partial<Profile>): Promise<void> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

// Fetch several profiles at once (e.g. a vet resolving client names for their
// appointments). RLS still filters to rows the caller may read.
export async function listProfilesByIds(ids: string[]): Promise<Profile[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('profiles').select('*').in('id', ids);
  if (error) throw error;
  return data ?? [];
}

// Binds the signed-in client to the vet whose 6-digit code they entered (see
// src/app/(auth)/vet-code.tsx). The bind_vet RPC (0007) validates the code and
// writes profiles.selected_vet_id server-side — a client can't read vet rows
// directly anymore, so the code lookup happens inside the security-definer RPC.
// Returns the caller's updated profile; throws if the code matches no vet.
export async function bindVet(code: string): Promise<Profile> {
  const { data, error } = await supabase.rpc('bind_vet', { p_code: code.trim() });
  if (error) throw error;
  return data as Profile;
}

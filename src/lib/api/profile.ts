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

// Redeem a code we handed a clinic to become a vet. The claim_vet RPC (0003)
// validates the code is real + unclaimed and flips the caller's role server-side —
// a client can't set role='vet' directly (column UPDATE is revoked). Throws on a
// bad or already-used code. Returns the caller's updated profile.
export async function claimVet(code: string): Promise<Profile> {
  const { data, error } = await supabase.rpc('claim_vet', { p_code: code.trim() });
  if (error) throw error;
  return data as Profile;
}

// Bind the signed-in client to the vet whose 6-digit code they entered (from an
// invite link / QR, or typed). The bind_vet RPC (0003) looks the vet up by
// vet_code and writes selected_vet_id + acquisition source server-side. Throws if
// the code matches no vet. Returns the caller's updated profile.
export async function bindVet(code: string): Promise<Profile> {
  const { data, error } = await supabase.rpc('bind_vet', { p_code: code.trim() });
  if (error) throw error;
  return data as Profile;
}

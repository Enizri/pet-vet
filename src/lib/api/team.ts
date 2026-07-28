import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

// The manager's side of vet onboarding (0006_manager.sql). Reach is decided by
// the policies there, not here: a manager sees only the codes they minted, and
// every write goes through a security-definer RPC because vet_codes has no write
// policy at all.

export type VetInvite = {
  code: string;
  label: string | null;
  created_by: string | null;
  claimed_by: string | null;
  claimed_at: string | null;
  created_at: string;
};

// An invite plus, once redeemed, the vet who redeemed it.
export type TeamInvite = VetInvite & { claimedName: string | null };

export async function listInvites(): Promise<TeamInvite[]> {
  const { data, error } = await supabase.from('vet_codes').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  const invites = (data ?? []) as VetInvite[];

  // ponytail: two round-trips, joined in JS. vet_codes.claimed_by references
  // auth.users(id), not profiles(id), so PostgREST can't embed it — the same
  // limitation listVetClients works around in vet.ts.
  const claimedIds = [...new Set(invites.map((i) => i.claimed_by).filter((id): id is string => id !== null))];
  if (claimedIds.length === 0) return invites.map((i) => ({ ...i, claimedName: null }));

  // Readable via the "profiles: vet directory" policy — a claimed invite's owner
  // is by definition a vet.
  const { data: vets, error: vetsError } = await supabase.from('profiles').select('id, full_name').in('id', claimedIds);
  if (vetsError) throw vetsError;

  const byId = new Map((vets ?? []).map((v: Pick<Profile, 'id' | 'full_name'>) => [v.id, v.full_name]));
  return invites.map((i) => ({ ...i, claimedName: (i.claimed_by && byId.get(i.claimed_by)) ?? null }));
}

// The code is generated server-side: it has to miss both vet_codes.code and
// every live profiles.vet_code, and only the RPC can see the second.
export async function createInvite(label?: string): Promise<VetInvite> {
  const { data, error } = await supabase.rpc('create_vet_invite', { p_label: label?.trim() || null });
  if (error) throw error;
  return data as VetInvite;
}

export async function revokeInvite(code: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_vet_invite', { p_code: code });
  if (error) throw error;
}

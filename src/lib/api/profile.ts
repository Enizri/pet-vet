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

// Vets a client can book with. RLS ("profiles: read vets") makes vet rows
// readable to any signed-in user.
export async function listVets(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'vet')
    .order('full_name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// Resolves a vet's 6-digit code (entered pre-auth on first app open). Same
// "profiles: read vets" RLS policy as listVets() — readable with no session.
export async function getVetByCode(code: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'vet')
    .eq('vet_code', code.trim())
    .maybeSingle();
  if (error) throw error;
  return data;
}

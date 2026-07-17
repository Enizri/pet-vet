import { supabase } from '@/lib/supabase';
import type { Pet } from '@/lib/types';

export type NewPet = {
  name: string;
  species?: string;
  breed?: string | null;
  sex?: string | null;
  spayed?: boolean | null;
  birthdate?: string | null;
  weight_lbs?: number | null;
  allergies?: string[];
  medical_notes?: string | null;
  photo_url?: string | null;
  is_primary?: boolean;
};

// Primary pet first, then oldest — the canonical ordering used everywhere.
export async function listPets(): Promise<Pet[]> {
  const { data, error } = await supabase
    .from('pets')
    .select('*')
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// Same ordering as listPets — the first row is the primary pet.
export async function getPrimaryPet(): Promise<Pet | null> {
  const pets = await listPets();
  return pets[0] ?? null;
}

export async function getPet(id: string): Promise<Pet | null> {
  const { data, error } = await supabase.from('pets').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

// Several pets at once (e.g. a vet resolving pet names for their appointments).
// RLS ("pets: vet reads appt pets") filters to pets tied to the vet's bookings.
export async function listPetsByIds(ids: string[]): Promise<Pet[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from('pets').select('*').in('id', ids);
  if (error) throw error;
  return data ?? [];
}

export async function createPet(input: NewPet): Promise<Pet> {
  const { data, error } = await supabase.from('pets').insert(input).select().single();
  if (error) throw error;
  return data;
}

export async function updatePet(id: string, patch: Partial<NewPet>): Promise<Pet> {
  const { data, error } = await supabase.from('pets').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

// ponytail: two sequential updates, no transaction — RLS scopes both to the
// owner; worst case is a brief no-primary window that the second write closes.
export async function setPrimaryPet(id: string): Promise<void> {
  const clear = await supabase.from('pets').update({ is_primary: false }).eq('is_primary', true);
  if (clear.error) throw clear.error;
  const set = await supabase.from('pets').update({ is_primary: true }).eq('id', id);
  if (set.error) throw set.error;
}

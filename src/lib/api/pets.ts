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
  photo_url?: string | null; // cover = photo_urls[0]
  photo_urls?: string[];
  is_primary?: boolean;
};

// Every pet this session has seen, so opening a profile can paint from the row
// you just tapped instead of showing a spinner for a record already in memory.
// Cached here rather than at the call sites: one seam covers the home circles,
// the pet deck, the primary card and the medical-file pills at once.
// ponytail: unbounded and session-lived — a household has a handful of pets, so
// no eviction. Add an LRU if this ever holds a clinic's roster.
const seen = new Map<string, Pet>();

export function cachedPet(id: string): Pet | null {
  return seen.get(id) ?? null;
}

function remember<T extends Pet | null>(pet: T): T {
  if (pet) seen.set(pet.id, pet);
  return pet;
}

// Primary pet first, then oldest — the canonical ordering used everywhere.
export async function listPets(): Promise<Pet[]> {
  const { data, error } = await supabase
    .from('pets')
    .select('*')
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(remember);
}

// Same ordering as listPets — the first row is the primary pet.
export async function getPrimaryPet(): Promise<Pet | null> {
  const pets = await listPets();
  return pets[0] ?? null;
}

export async function getPet(id: string): Promise<Pet | null> {
  const { data, error } = await supabase.from('pets').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return remember(data);
}

export async function createPet(input: NewPet): Promise<Pet> {
  const { data, error } = await supabase.from('pets').insert(input).select().single();
  if (error) throw error;
  return remember(data);
}

export async function updatePet(id: string, patch: Partial<NewPet>): Promise<Pet> {
  const { data, error } = await supabase.from('pets').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return remember(data);
}

// The six medical columns a treating vet may edit — an RPC, because a table
// policy would have to hand them name/photos/owner_id too (see 0008). Every
// field is sent every time: the RPC replaces rather than patches, so clearing
// the allergy list is expressible.
export type VetPetPatch = {
  breed: string | null;
  birthdate: string | null;
  weight_lbs: number | null;
  allergies: string[];
  medical_notes: string | null;
};

export async function vetUpdatePet(petId: string, patch: VetPetPatch): Promise<Pet> {
  const { data, error } = await supabase.rpc('vet_update_pet', {
    p_pet_id: petId,
    p_breed: patch.breed,
    p_birthdate: patch.birthdate,
    p_weight_lbs: patch.weight_lbs,
    p_allergies: patch.allergies,
    p_medical_notes: patch.medical_notes,
  });
  if (error) throw error;
  return remember(data as Pet);
}

// ponytail: two sequential updates, no transaction — RLS scopes both to the
// owner; worst case is a brief no-primary window that the second write closes.
export async function setPrimaryPet(id: string): Promise<void> {
  const clear = await supabase.from('pets').update({ is_primary: false }).eq('is_primary', true);
  if (clear.error) throw clear.error;
  const set = await supabase.from('pets').update({ is_primary: true }).eq('id', id);
  if (set.error) throw set.error;
}

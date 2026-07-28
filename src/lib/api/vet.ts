import { supabase } from '@/lib/supabase';
import type { Appointment, Pet, Profile } from '@/lib/types';

// Reads for the vet side. Every one of these is a plain query — the vet's reach
// is decided by the policies in 0002_roles.sql, not by anything here. A vet sees
// a pet, its owner, and its history only where an appointment ties them
// together, so the .eq('vet_id') filters below are for the query planner's
// benefit, not the authorization's.

// A bookable vet, as clients see them in the booking directory.
export type VetOption = Pick<Profile, 'id' | 'full_name' | 'avatar_url'>;

export async function listVets(): Promise<VetOption[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    // A manager sees patients too, so they're bookable like any other vet.
    .in('role', ['vet', 'manager'])
    .order('full_name');
  if (error) throw error;
  return data ?? [];
}

export async function listVetAppointments(vetId: string): Promise<Appointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('vet_id', vetId)
    .order('scheduled_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export type VetClient = { owner: Profile; pets: Pet[]; appts: Appointment[] };

// A vet's roster, derived from their appointments — book a visit and the client
// appears here; there is no separate assignment step.
export async function listVetClients(vetId: string): Promise<VetClient[]> {
  const appts = await listVetAppointments(vetId);
  if (appts.length === 0) return [];

  const ownerIds = [...new Set(appts.map((a) => a.owner_id))];
  const petIds = [...new Set(appts.map((a) => a.pet_id).filter((id): id is string => id !== null))];

  // ponytail: three round-trips, grouped in JS. PostgREST can't embed
  // appointments→profiles (owner_id references auth.users, not profiles), and a
  // pilot vet has tens of clients. A database view is the upgrade path if the
  // roster ever gets big enough to feel it.
  const [owners, pets] = await Promise.all([
    supabase.from('profiles').select('*').in('id', ownerIds),
    supabase.from('pets').select('*').in('id', petIds),
  ]);
  if (owners.error) throw owners.error;
  if (pets.error) throw pets.error;

  return (owners.data ?? [])
    .map((owner) => ({
      owner,
      pets: (pets.data ?? []).filter((p) => p.owner_id === owner.id),
      appts: appts.filter((a) => a.owner_id === owner.id),
    }))
    .sort((a, b) => (a.owner.full_name ?? '').localeCompare(b.owner.full_name ?? ''));
}

import { supabase } from '@/lib/supabase';
import type { CareEvent } from '@/lib/types';

// Omit petId for every pet's events in one round trip — RLS already scopes the
// table to the owner, and the More menu needs counts for the whole pack without
// a refetch each time the pet switcher moves.
export async function listCareEvents(petId?: string): Promise<CareEvent[]> {
  const query = supabase.from('care_events').select('*');
  const { data, error } = await (petId ? query.eq('pet_id', petId) : query).order('occurred_at', {
    ascending: false,
  });
  if (error) throw error;
  return data ?? [];
}

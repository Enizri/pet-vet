import { supabase } from '@/lib/supabase';
import type { CareEvent } from '@/lib/types';

export async function listCareEvents(petId: string): Promise<CareEvent[]> {
  const { data, error } = await supabase
    .from('care_events')
    .select('*')
    .eq('pet_id', petId)
    .order('occurred_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

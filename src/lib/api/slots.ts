import { supabase } from '@/lib/supabase';
import type { AvailabilitySlot, SlotStatus, VisitType } from '@/lib/types';

// Open, future slots for one vet AND one visit type — what a client sees after
// choosing what kind of visit they need.
export async function listOpenSlots(vetId: string, visitType: VisitType): Promise<AvailabilitySlot[]> {
  const { data, error } = await supabase
    .from('availability_slots')
    .select('*')
    .eq('vet_id', vetId)
    .eq('visit_type', visitType)
    .eq('status', 'open')
    .gte('starts_at', new Date().toISOString())
    .order('starts_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// Every slot a vet owns (all visit types / statuses) — the vet's schedule view.
export async function listMySlots(vetId: string): Promise<AvailabilitySlot[]> {
  const { data, error } = await supabase
    .from('availability_slots')
    .select('*')
    .eq('vet_id', vetId)
    .order('starts_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createSlot(startsAt: string, visitType: VisitType, durationMin = 30): Promise<AvailabilitySlot> {
  const { data, error } = await supabase
    .from('availability_slots')
    .insert({ starts_at: startsAt, visit_type: visitType, duration_min: durationMin })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Only unbooked slots can be removed; a booked slot must be freed by cancelling
// its appointment first (guarded in the UI).
export async function deleteSlot(id: string): Promise<void> {
  const { error } = await supabase.from('availability_slots').delete().eq('id', id);
  if (error) throw error;
}

export async function setSlotStatus(id: string, status: SlotStatus): Promise<void> {
  const { error } = await supabase.from('availability_slots').update({ status }).eq('id', id);
  if (error) throw error;
}

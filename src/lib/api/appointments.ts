import { supabase } from '@/lib/supabase';
import type { Appointment, VisitType } from '@/lib/types';

export type NewAppointment = {
  pet_id: string | null;
  service_name: string;
  price?: string | null;
  visit_type: VisitType;
  scheduled_at: string;
  // vet_id is what lets the vet see this visit (and, through it, the pet and its
  // owner) — see 0002_roles.sql. vet_name stays alongside as display text.
  vet_id?: string | null;
  vet_name?: string | null;
};

export async function listAppointments(): Promise<Appointment[]> {
  const { data, error } = await supabase.from('appointments').select('*').order('scheduled_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// Goes through the book_appointment RPC (0004_booking.sql) so a slot race ends
// in a clean "that time was just taken" error instead of a silent double-book.
export async function createAppointment(input: NewAppointment): Promise<Appointment> {
  const { data, error } = await supabase.rpc('book_appointment', {
    p_pet_id: input.pet_id,
    p_service_name: input.service_name,
    p_price: input.price ?? null,
    p_visit_type: input.visit_type,
    p_scheduled_at: input.scheduled_at,
    p_vet_id: input.vet_id ?? null,
    p_vet_name: input.vet_name ?? null,
  });
  if (error) throw error;
  return data;
}

// ponytail: status-only setter, not a generic updateAppointment — smallest seam.
// Client cancels their own visit; vet cancels or completes theirs (RLS scopes each).
export async function setAppointmentStatus(id: string, status: 'cancelled' | 'completed'): Promise<void> {
  const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
  if (error) throw error;
}

// A vet's taken times for a window, as ms epochs — timestamps only, no client
// data (see get_booked_slots in 0004_booking.sql).
export async function getBookedSlots(vetId: string, from: Date, to: Date): Promise<Set<number>> {
  const { data, error } = await supabase.rpc('get_booked_slots', {
    p_vet_id: vetId,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });
  if (error) throw error;
  return new Set((data ?? []).map((t: string) => new Date(t).getTime()));
}

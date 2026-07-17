import { supabase } from '@/lib/supabase';
import type { Appointment, ApptStatus, VisitType } from '@/lib/types';

export type BookInput = {
  slot_id: string;
  pet_id: string;
  service_name: string;
  price?: string | null;
  visit_type: VisitType;
  notes?: string | null;
};

// Client's own appointments (RLS: owner_id = auth.uid()).
export async function listAppointments(): Promise<Appointment[]> {
  const { data, error } = await supabase.from('appointments').select('*').order('scheduled_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getAppointment(id: string): Promise<Appointment | null> {
  const { data, error } = await supabase.from('appointments').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

// A vet's appointments across all their clients.
export async function listVetAppointments(vetId: string): Promise<Appointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('vet_id', vetId)
    .order('scheduled_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// Books an OPEN slot atomically (see book_appointment() in 0002_roles_slots.sql):
// the slot flip to 'booked' and the appointment insert happen as one unit, so
// two clients can't claim the same slot.
export async function bookAppointment(input: BookInput): Promise<Appointment> {
  const { data, error } = await supabase.rpc('book_appointment', {
    p_slot_id: input.slot_id,
    p_pet_id: input.pet_id,
    p_service_name: input.service_name,
    p_price: input.price ?? null,
    p_visit_type: input.visit_type,
    p_notes: input.notes ?? null,
  });
  if (error) throw error;
  return data as Appointment;
}

// Cancel an appointment and free its (future) slot back to 'open'. Uses the
// cancel_appointment() RPC so a client can reopen the vet's slot atomically.
export async function cancelAppointment(id: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_appointment', { p_appt_id: id });
  if (error) throw error;
}

// Vet marks the visit outcome (completed / no_show / cancelled / back to scheduled).
export async function setAppointmentStatus(id: string, status: ApptStatus): Promise<void> {
  const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
  if (error) throw error;
}

// Vet's visit note on an appointment.
export async function updateAppointmentNotes(id: string, notes: string): Promise<void> {
  const { error } = await supabase.from('appointments').update({ notes }).eq('id', id);
  if (error) throw error;
}

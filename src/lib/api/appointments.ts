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

export async function createAppointment(input: NewAppointment): Promise<Appointment> {
  const { data, error } = await supabase.from('appointments').insert(input).select().single();
  if (error) throw error;
  return data;
}

// ponytail: dedicated cancel, not a generic updateAppointment — smallest seam.
export async function cancelAppointment(id: string): Promise<void> {
  const { error } = await supabase.from('appointments').update({ status: 'cancelled' }).eq('id', id);
  if (error) throw error;
}

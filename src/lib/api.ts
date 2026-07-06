import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';
import type { Appointment, CareEvent, Message, Pet, Profile, Reminder, VisitType } from './types';

// ── profile ──────────────────────────────────────────────────────────────────
export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, patch: Partial<Profile>): Promise<void> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) throw error;
}

// ── pets ─────────────────────────────────────────────────────────────────────
export async function listPets(): Promise<Pet[]> {
  const { data, error } = await supabase
    .from('pets')
    .select('*')
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getPrimaryPet(): Promise<Pet | null> {
  const { data, error } = await supabase
    .from('pets')
    .select('*')
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPet(id: string): Promise<Pet | null> {
  const { data, error } = await supabase.from('pets').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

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

// ── care timeline ────────────────────────────────────────────────────────────
export async function listCareEvents(petId: string): Promise<CareEvent[]> {
  const { data, error } = await supabase
    .from('care_events')
    .select('*')
    .eq('pet_id', petId)
    .order('occurred_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// ── appointments ─────────────────────────────────────────────────────────────
export async function listAppointments(): Promise<Appointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .order('scheduled_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export type NewAppointment = {
  pet_id: string | null;
  service_name: string;
  price?: string | null;
  visit_type: VisitType;
  scheduled_at: string;
  vet_name?: string | null;
};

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

// ── messages ─────────────────────────────────────────────────────────────────
export async function listMessages(): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function sendMessage(body: string, sender: 'owner' | 'care_team' = 'owner'): Promise<Message> {
  const { data, error } = await supabase.from('messages').insert({ body, sender }).select().single();
  if (error) throw error;
  return data;
}

// ── reminders ────────────────────────────────────────────────────────────────
export async function listReminders(): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .order('due_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

// ── storage: pet photo upload ────────────────────────────────────────────────
// Writes to {userId}/<timestamp>.<ext> (owner-folder RLS) and returns a public URL.
export async function uploadPetPhoto(userId: string, base64: string, ext = 'jpg'): Promise<string> {
  const path = `${userId}/${Date.now()}.${ext}`;
  const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
  const { error } = await supabase.storage
    .from('pet-photos')
    .upload(path, decode(base64), { contentType, upsert: true });
  if (error) throw error;
  return supabase.storage.from('pet-photos').getPublicUrl(path).data.publicUrl;
}

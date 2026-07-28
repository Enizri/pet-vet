import { supabase } from '@/lib/supabase';
import type { VetHoursRow, VetService } from '@/lib/types';

// A vet's service menu and weekly hours (0007_vet_menu.sql). Reads serve both
// the vet's editor and the client booking wizard — the read policy is open to
// any authenticated user. Writes are plain CRUD; RLS pins them to the owning
// vet, so nothing here sends or checks identity beyond vet_id defaults.

// PostgREST returns numeric columns as strings — coerce once, here, so every
// consumer can trust price is a number.
function withNumericPrice(row: VetService): VetService {
  return { ...row, price: Number(row.price) };
}

export async function listVetServices(vetId: string): Promise<VetService[]> {
  const { data, error } = await supabase
    .from('vet_services')
    .select('*')
    .eq('vet_id', vetId)
    .order('position')
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map(withNumericPrice);
}

export type VetServiceInput = {
  id?: string;
  visit_type: VetService['visit_type'];
  name: string;
  description: string | null;
  price: number;
  position?: number;
};

// Insert (no id) or update (with id). RLS is the authz: the with-check rejects
// an insert stamped with anyone else's vet_id, and an update of a row that
// isn't mine matches nothing.
export async function upsertVetService(vetId: string, input: VetServiceInput): Promise<VetService> {
  const { id, ...fields } = input;
  const q = id
    ? supabase.from('vet_services').update(fields).eq('id', id)
    : supabase.from('vet_services').insert({ ...fields, vet_id: vetId });
  const { data, error } = await q.select().single();
  if (error) throw error;
  return withNumericPrice(data);
}

export async function deleteVetService(id: string): Promise<void> {
  const { error } = await supabase.from('vet_services').delete().eq('id', id);
  if (error) throw error;
}

export async function getVetHours(vetId: string): Promise<VetHoursRow[]> {
  const { data, error } = await supabase.from('vet_hours').select('*').eq('vet_id', vetId).order('weekday');
  if (error) throw error;
  return data ?? [];
}

// Replace the whole week: delete all my rows, insert the open days. Two
// requests, not a transaction — a failure between them leaves the week empty
// (every day closed), which the vet sees immediately and re-saves. ponytail:
// an RPC is the upgrade path if that window ever bites.
export async function saveVetHours(vetId: string, rows: Omit<VetHoursRow, 'vet_id'>[]): Promise<void> {
  const del = await supabase.from('vet_hours').delete().eq('vet_id', vetId);
  if (del.error) throw del.error;
  if (rows.length === 0) return;
  const ins = await supabase.from('vet_hours').insert(rows.map((r) => ({ ...r, vet_id: vetId })));
  if (ins.error) throw ins.error;
}

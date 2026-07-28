import { supabase } from '@/lib/supabase';
import type { CareEvent, CareIcon } from '@/lib/types';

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

export type NewCareEvent = {
  type: CareEvent['type'];
  title: string;
  subtitle?: string | null;
  occurred_at?: string | null;
  icon?: CareIcon;
  attachment_paths?: string[];
};

// The vet writes onto their patient's timeline. An RPC, not an insert: the row
// belongs to the CLIENT (that's what makes it show up in their app), and no
// table policy can express "a row for someone else" — see 0008.
export async function addVetCareEvent(petId: string, input: NewCareEvent): Promise<CareEvent> {
  const { data, error } = await supabase.rpc('vet_add_care_event', {
    p_pet_id: petId,
    p_type: input.type,
    p_title: input.title,
    p_subtitle: input.subtitle ?? null,
    p_occurred_at: input.occurred_at ?? null,
    p_icon: input.icon ?? 'star',
    p_attachment_paths: input.attachment_paths ?? [],
  });
  if (error) throw error;
  return data as CareEvent;
}

// care-files is a private bucket, so an attachment is only reachable through a
// short-lived signed URL. Minted on tap rather than on render: nothing to
// refresh, nothing to expire while the screen sits open.
export async function careFileUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('care-files').createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}

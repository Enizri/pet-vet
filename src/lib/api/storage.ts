import { decode } from 'base64-arraybuffer';
import { supabase } from '@/lib/supabase';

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

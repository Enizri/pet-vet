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

// A record attachment (lab result, discharge PDF, x-ray). Foldered by PET, not
// by uploader: the 0008 bucket policies read that first path segment to decide
// who may see the file, and the household has to be on that list. Takes bytes
// rather than base64 — the picker hands back a Blob-shaped File, so there is
// nothing to decode. Returns the storage PATH: the bucket is private, so there
// is no public URL to hand back (careFileUrl signs one when the row is tapped).
export async function uploadCareFile(
  petId: string,
  bytes: ArrayBuffer,
  name: string,
  contentType: string,
): Promise<string> {
  // The vet's own filename rides along after the timestamp so the record row
  // can show "blood-panel-may.pdf" instead of a bare epoch — no extra column to
  // carry it. Sanitised, because the object key is also a URL path segment.
  const safe = name.replace(/[^\w.\-]+/g, '_').slice(-60) || 'file';
  const path = `${petId}/${Date.now()}-${safe}`;
  const { error } = await supabase.storage
    .from('care-files')
    .upload(path, bytes, { contentType: contentType || 'application/octet-stream' });
  if (error) throw error;
  return path;
}

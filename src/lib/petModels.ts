import { Platform } from 'react-native';

// 3D pet models for the home hero card (tickets 015/016).
// Hosted in the public Supabase Storage bucket `pet-models` (see migration 0002).
// ponytail: dog-only — the purchased Labrador pack (see CREDITS.md) has no cat;
// add a Cat entry here when a cat model lands in the bucket.
const BASE = 'https://iqsszxdnzlasvehoabsv.supabase.co/storage/v1/object/public/pet-models';

export const petModelUrl: Record<string, string> = {
  Dog: `${BASE}/dog.glb`,
};

// react-native-webview doesn't render on web — keep the photo hero there.
export function petModelAvailable(species: string): boolean {
  return Platform.OS !== 'web' && !!petModelUrl[species];
}

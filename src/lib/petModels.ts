import { Platform } from 'react-native';

// 3D pet models for the home hero card (tickets 015/016).
// Hosted in the public Supabase Storage bucket `pet-models` (see migration 0002).
// ponytail: placeholder Quaternius CC0 models until the realistic Sketchfab
// picks from ticket 015 replace the files in the bucket — URLs stay the same.
const BASE = 'https://iqsszxdnzlasvehoabsv.supabase.co/storage/v1/object/public/pet-models';

export const petModelUrl: Record<string, string> = {
  Dog: `${BASE}/dog.glb`,
  Cat: `${BASE}/cat.glb`,
};

// react-native-webview doesn't render on web — keep the photo hero there.
export function petModelAvailable(species: string): boolean {
  return Platform.OS !== 'web' && !!petModelUrl[species];
}

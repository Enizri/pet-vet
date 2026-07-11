import * as ImagePicker from 'expo-image-picker';
import { uploadPetPhoto } from '@/lib/api';

export type PickPhotoResult =
  | { status: 'success'; url: string }
  | { status: 'cancelled' }
  | { status: 'denied' };

// Prompt for a square photo from the library and upload it. UI concerns
// (permission/upload alerts) stay with the caller — this only reports outcomes
// and throws if the upload itself fails.
export async function pickAndUploadPetPhoto(userId: string): Promise<PickPhotoResult> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return { status: 'denied' };

  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
    base64: true,
  });
  const asset = res.assets?.[0];
  if (res.canceled || !asset?.base64) return { status: 'cancelled' };

  const ext = asset.uri.split('.').pop()?.toLowerCase() === 'png' ? 'png' : 'jpg';
  const url = await uploadPetPhoto(userId, asset.base64, ext);
  return { status: 'success', url };
}

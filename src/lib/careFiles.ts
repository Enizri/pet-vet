import { File } from 'expo-file-system';
import * as WebBrowser from 'expo-web-browser';
import { careFileUrl, uploadCareFile } from '@/lib/api';

// Attachments on a care record — the same shape as lib/photos.ts, for files
// instead of photos. No new dependency: expo-file-system 57 ships the system
// file picker, and the picked File is Blob-shaped, so its bytes go straight to
// storage with nothing to decode.

export type PickedCareFile = { path: string; name: string };
export type PickCareFileResult = { status: 'success'; file: PickedCareFile } | { status: 'cancelled' };

export async function pickAndUploadCareFile(petId: string): Promise<PickCareFileResult> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/pdf', 'image/*'] });
  if (picked.canceled) return { status: 'cancelled' };

  const file = picked.result;
  const path = await uploadCareFile(petId, await file.arrayBuffer(), file.name, file.type);
  return { status: 'success', file: { path, name: file.name } };
}

// "<petId>/1700000000-blood-panel.pdf" → "blood-panel.pdf". The name is carried
// in the object key itself (see uploadCareFile), so there is no lookup here.
export function careFileName(path: string): string {
  const base = path.split('/').pop() ?? path;
  return base.replace(/^\d+-/, '');
}

// The bucket is private, so opening an attachment means signing it first. One
// round trip per tap, nothing cached — a URL that lives 60 seconds cannot leak
// out of the screen it was minted in.
export async function openCareFile(path: string): Promise<void> {
  await WebBrowser.openBrowserAsync(await careFileUrl(path));
}

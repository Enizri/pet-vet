import AsyncStorage from '@react-native-async-storage/async-storage';

// A pending onboarding action, stashed between app launch / deep link / signup and
// the moment we have a session to redeem it — claim_vet / bind_vet both need auth,
// which (with "Confirm email" on) may only arrive after the user confirms and logs
// in. Redeemed once in app/index.tsx, then cleared.
const KEY = 'pendingInvite';

export type OnboardIntent = 'vet' | 'client';
export type PendingInvite = { intent: OnboardIntent; code?: string };

export async function setPendingInvite(p: PendingInvite): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(p));
}

export async function getPendingInvite(): Promise<PendingInvite | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PendingInvite;
  } catch {
    return null;
  }
}

export async function clearPendingInvite(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

// Pull a 6-digit vet code out of an invite URL. Supports both the app scheme and a
// future universal link, e.g.
//   preferredpaws://invite?code=482910
//   https://app.preferredpaws.example/invite/482910
export function inviteCodeFromUrl(url: string): string | null {
  const query = url.match(/[?&]code=(\d{6})(?:\b|$)/);
  if (query) return query[1];
  const path = url.match(/\/invite\/(\d{6})(?:\b|$)/);
  if (path) return path[1];
  return null;
}

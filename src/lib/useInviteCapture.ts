import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { inviteCodeFromUrl, setPendingInvite } from '@/lib/invite';

// Capture a vet-invite code from the launch URL (in-clinic QR / invite link) or a
// link opened while the app runs, and stash it as a pending client binding. It's
// redeemed by app/index.tsx once a session exists (i.e. on next signup/login/
// relaunch) — the download→signup path this targets. ponytail: a link tapped by an
// already-signed-in user isn't redeemed live; it applies on next relaunch. A live
// redeemer at the root is the upgrade path if in-session invites matter.
export function useInviteCapture() {
  useEffect(() => {
    let active = true;
    async function capture(url: string | null) {
      if (!url || !active) return;
      const code = inviteCodeFromUrl(url);
      if (code) await setPendingInvite({ intent: 'client', code });
    }
    Linking.getInitialURL().then(capture);
    const sub = Linking.addEventListener('url', ({ url }) => capture(url));
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
}

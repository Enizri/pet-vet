import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { bindVet, claimVet } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { clearPendingInvite, getPendingInvite } from '@/lib/invite';
import { isVetSide } from '@/lib/types';

export default function Index() {
  const { session, role, refreshRole } = useAuth();
  // Redeem a pending onboarding code once a session exists. This is the single
  // place it happens, so it covers every path in: signup with "Confirm email"
  // off (session is immediate), signup + confirm + first login, and a client who
  // arrived via an invite link/QR before signing up.
  const [redeeming, setRedeeming] = useState(true);

  useEffect(() => {
    let active = true;
    async function redeem() {
      if (!session) {
        if (active) setRedeeming(false);
        return;
      }
      const pending = await getPendingInvite();
      if (pending?.code) {
        try {
          if (pending.intent === 'vet') await claimVet(pending.code);
          else await bindVet(pending.code);
          await refreshRole();
          await clearPendingInvite();
        } catch (e) {
          // A server rejection (bad / already-used code — a PostgREST error carries
          // a `code`) is final: drop the invite, they onboard as a plain client. A
          // transient failure (offline: no `code`) keeps it to retry next launch, so
          // a network blip can't permanently strand a vet with an unclaimed code.
          // ponytail: no in-app retry screen for the MVP; relaunch is the retry.
          const err = e as { code?: string; message?: string };
          if (err?.code) {
            await clearPendingInvite();
            // Say WHY they're landing in the client app — a vet whose code was
            // rejected otherwise gets silently demoted with no feedback at all.
            Alert.alert(
              pending.intent === 'vet' ? t('auth.clinicCodeRejectedTitle') : t('auth.vetCodeRejectedTitle'),
              `${err.message ?? t('auth.codeRejectedFallback')}${
                pending.intent === 'vet' ? t('auth.clinicCodeRejectedOwnerNote') : ''
              }`,
            );
          }
        }
      } else {
        await clearPendingInvite();
      }
      if (active) setRedeeming(false);
    }
    redeem();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  if (!session) return <Redirect href="/(auth)/welcome" />;
  // Wait for the redeem + role fetch, or a freshly-claimed vet flashes the client
  // tabs before the promotion lands. Generic page shapes — the destination
  // (client home or vet dashboard) isn't known yet.
  if (redeeming || !role) return <SkeletonScreen shapes={[210, 96, 96, 96]} />;
  return <Redirect href={isVetSide(role) ? '/(vet)/dashboard' : '/(tabs)/home'} />;
}

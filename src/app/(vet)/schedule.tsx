import { Alert, RefreshControl, Text, View } from 'react-native';
import { ApptRow } from '@/components/appointments/ApptRow';
import { ErrorView } from '@/components/ui/ErrorView';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { listVetClients, setAppointmentStatus, type VetClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isApptDone, recentAppointments, upcomingAppointments } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { formatApptDateTime } from '@/lib/format';
import { t } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import type { Appointment } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function VetSchedule() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<VetClient[]>(() => listVetClients(user!.id));

  // Real header, skeleton rows in place of the appointment lists.
  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <ScreenHeader title={t('vet.scheduleTitle')} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[74, 74, 74, 74, 74]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const clients = data ?? [];
  const appts = clients.flatMap((c) => c.appts);
  const upcoming = upcomingAppointments(appts);
  const recent = recentAppointments(appts);

  const petName = new Map(clients.flatMap((c) => c.pets.map((p) => [p.id, p.name] as const)));
  const ownerName = new Map(clients.map((c) => [c.owner.id, c.owner.full_name ?? t('vet.clientFallback')] as const));
  // "Luna • Alex Morgan" — where the client's copy of this row names the vet.
  const captionFor = (a: Appointment) =>
    [a.pet_id ? petName.get(a.pet_id) : null, ownerName.get(a.owner_id)].filter(Boolean).join(' • ');

  // Tap a scheduled visit → mark completed, or (future visits only) cancel.
  function onApptPress(a: Appointment) {
    const setStatus = (status: 'cancelled' | 'completed') => async () => {
      try {
        await setAppointmentStatus(a.id, status);
        await reload();
      } catch (e) {
        Alert.alert(t('vet.updateFailTitle'), errorMessage(e));
      }
    };
    Alert.alert(a.service_name, `${captionFor(a)}\n${formatApptDateTime(a.scheduled_at)}`, [
      { text: t('vet.close'), style: 'cancel' },
      { text: t('vet.markCompleted'), onPress: setStatus('completed') },
      ...(isApptDone(a)
        ? []
        : [{ text: t('vet.cancelVisit'), style: 'destructive' as const, onPress: setStatus('cancelled') }]),
    ]);
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title={t('vet.scheduleTitle')} />

      <SectionTitle title={t('vet.upcoming')} />
      <View style={{ gap: 10, marginTop: 12 }}>
        {upcoming.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>{t('vet.noUpcoming')}</Text>
        ) : (
          upcoming.map((a) => <ApptRow key={a.id} appt={a} caption={captionFor(a)} onPress={() => onApptPress(a)} />)
        )}
      </View>

      {recent.length > 0 && (
        <>
          <View style={{ marginTop: 22 }}>
            <SectionTitle title={t('vet.pastVisits')} />
          </View>
          <View style={{ gap: 10, marginTop: 12 }}>
            {recent.map((a) => (
              <ApptRow
                key={a.id}
                appt={a}
                caption={captionFor(a)}
                onPress={a.status === 'scheduled' ? () => onApptPress(a) : undefined}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

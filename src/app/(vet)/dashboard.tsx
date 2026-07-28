import { Alert, RefreshControl, Text, View } from 'react-native';
import { ApptRow } from '@/components/appointments/ApptRow';
import { ErrorView } from '@/components/ui/ErrorView';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { listVetClients, setAppointmentStatus, type VetClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isApptDone } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { formatApptDateTime, greeting } from '@/lib/format';
import { t } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import type { Appointment } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// The vet's landing tab: today's visits at a glance, nothing else. Management
// links (services, hours, team, clients) live on the account tab. The full
// schedule keeps its own tab; this is the "what now" surface.
export default function VetHome() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<VetClient[]>(() => listVetClients(user!.id));

  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <ScreenHeader title={greeting()} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[74, 74, 74]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const clients = data ?? [];
  const appts = clients.flatMap((c) => c.appts);

  // Today's still-scheduled visits, in door order.
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  const today = appts
    .filter((a) => {
      const at = new Date(a.scheduled_at).getTime();
      return a.status === 'scheduled' && at >= dayStart.getTime() && at < dayEnd.getTime();
    })
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime());

  const petName = new Map(clients.flatMap((c) => c.pets.map((p) => [p.id, p.name] as const)));
  const ownerName = new Map(clients.map((c) => [c.owner.id, c.owner.full_name ?? t('vet.clientFallback')] as const));
  const captionFor = (a: Appointment) =>
    [a.pet_id ? petName.get(a.pet_id) : null, ownerName.get(a.owner_id)].filter(Boolean).join(' • ');

  // Same tap surface as the schedule tab: mark completed / cancel.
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

  const countLine =
    today.length === 0
      ? t('vet.noVisitsToday')
      : today.length === 1
        ? t('vet.visitToday')
        : t('vet.visitsToday', { count: today.length });

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title={greeting()} />

      <SectionTitle title={t('vet.todayGlance')} />
      <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 8 }}>{countLine}</Text>
      {today.length > 0 && (
        <View style={{ gap: 10, marginTop: 12 }}>
          {today.map((a) => (
            <ApptRow key={a.id} appt={a} caption={captionFor(a)} onPress={() => onApptPress(a)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

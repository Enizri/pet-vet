import { router } from 'expo-router';
import { Alert, RefreshControl, Text, View } from 'react-native';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { ApptRow } from '@/components/appointments/ApptRow';
import { CategoryCard } from '@/components/appointments/CategoryCard';
import { listAppointments, setAppointmentStatus } from '@/lib/api';
import { recentAppointments, upcomingAppointments } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { formatApptDateTime } from '@/lib/format';
import { t } from '@/lib/i18n';
import { Bell, House, Phone, Stethoscope } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Appointment } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Client Appointments tab: three visit-category cards start the booking wizard
// (see src/app/book/*), with the Upcoming/Recent lists below. Returning from the
// wizard refreshes the lists via useLoad's focus refetch — no reload wiring.
export default function Appointments() {
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{ appts: Appointment[] }>(async () => ({
    appts: await listAppointments(),
  }));

  function onCancel(a: Appointment) {
    Alert.alert(
      t('booking.cancelTitle'),
      t('booking.cancelBody', { service: a.service_name, when: formatApptDateTime(a.scheduled_at) }),
      [
        { text: t('booking.keep'), style: 'cancel' },
        {
          text: t('booking.cancelVisit'),
          style: 'destructive',
          onPress: async () => {
            try {
              await setAppointmentStatus(a.id, 'cancelled');
              await reload();
            } catch (e) {
              Alert.alert(t('booking.cancelFailTitle'), errorMessage(e));
            }
          },
        },
      ],
    );
  }

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const appts = data?.appts ?? [];
  const upcoming = upcomingAppointments(appts);
  const recent = recentAppointments(appts);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader
        title={t('appts.title')}
        right={
          <CircleButton>
            <Bell size={17} color={colors.gold} strokeWidth={1.6} />
          </CircleButton>
        }
      />

      <View style={{ gap: 10, marginTop: 4 }}>
        <CategoryCard
          Icon={Stethoscope}
          title={t('appts.catInClinic')}
          desc={t('appts.catInClinicDesc')}
          onPress={() => router.push({ pathname: '/book/vet', params: { visitType: 'In-Clinic' } })}
        />
        <CategoryCard
          Icon={House}
          title={t('appts.catHomeVisit')}
          desc={t('appts.catHomeVisitDesc')}
          onPress={() => router.push({ pathname: '/book/vet', params: { visitType: 'Home Visit' } })}
        />
        <CategoryCard
          Icon={Phone}
          title={t('appts.catVirtual')}
          desc={t('appts.catVirtualDesc')}
          onPress={() => router.push({ pathname: '/book/vet', params: { visitType: 'Virtual' } })}
        />
      </View>

      <View style={{ marginTop: 24 }}>
        <SectionTitle title={t('appts.upcoming')} />
      </View>
      <View style={{ gap: 10, marginTop: 12 }}>
        {upcoming.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
            {t('appts.nothingBooked')}
          </Text>
        ) : (
          upcoming.map((a) => <ApptRow key={a.id} appt={a} onPress={() => onCancel(a)} />)
        )}
      </View>

      {recent.length > 0 && (
        <>
          <View style={{ marginTop: 22 }}>
            <SectionTitle title={t('appts.recentVisits')} />
          </View>
          <View style={{ gap: 10, marginTop: 12 }}>
            {recent.map((a) => (
              <ApptRow key={a.id} appt={a} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

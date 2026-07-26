import { router } from 'expo-router';
import { Alert, RefreshControl, View } from 'react-native';
import { CatEmptyState } from '@/components/ui/CatEmptyState';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { ApptRow } from '@/components/appointments/ApptRow';
import { CategoryCard } from '@/components/appointments/CategoryCard';
import { listAppointments, setAppointmentStatus } from '@/lib/api';
import { recentAppointments, takePendingPet, upcomingAppointments } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { formatApptDateTime } from '@/lib/format';
import { t } from '@/lib/i18n';
import { Bell, House, Phone, Stethoscope } from '@/lib/icons';
import { colors } from '@/lib/theme';
import type { Appointment } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import { Reveal } from '@/components/ui/Reveal';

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

  // Starts the wizard. A pet picked on home's booking pill rides along as a
  // param from here on; without one the wizard books for the primary pet.
  function startBooking(visitType: string) {
    const petId = takePendingPet();
    router.push({ pathname: '/book/vet', params: petId ? { visitType, petId } : { visitType } });
  }

  // Title, the three visit-category cards, then the visit rows.
  if (loading && !data) return <SkeletonScreen shapes={[40, 92, 92, 92, 76, 76]} />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const appts = data?.appts ?? [];
  const upcoming = upcomingAppointments(appts);
  const recent = recentAppointments(appts);

  return (
    <Screen
      stagger={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
    >
      <ScreenHeader
        title={t('appts.title')}
        right={
          <CircleButton>
            <Bell size={17} color={colors.gold} strokeWidth={1.6} />
          </CircleButton>
        }
      />

      <View style={{ gap: 10, marginTop: 4 }}>
        <Reveal order={0}>
          <CategoryCard
            Icon={Stethoscope}
            title={t('appts.catInClinic')}
            desc={t('appts.catInClinicDesc')}
            onPress={() => startBooking('In-Clinic')}
          />
        </Reveal>
        <Reveal order={1}>
          <CategoryCard
            Icon={House}
            title={t('appts.catHomeVisit')}
            desc={t('appts.catHomeVisitDesc')}
            onPress={() => startBooking('Home Visit')}
          />
        </Reveal>
        <Reveal order={2}>
          <CategoryCard
            Icon={Phone}
            title={t('appts.catVirtual')}
            desc={t('appts.catVirtualDesc')}
            onPress={() => startBooking('Virtual')}
          />
        </Reveal>
      </View>

      <Reveal order={3}>
        <View style={{ gap: 10, marginTop: 12 }}>
          {upcoming.length === 0 ? (
            // Nothing booked is good news — the cat says so (it used to sit on
            // the More tab's reminders, which is not where you look for this).
            <CatEmptyState caption={t('appts.nothingBooked')} />
          ) : (
            upcoming.map((a) => <ApptRow key={a.id} appt={a} onPress={() => onCancel(a)} />)
          )}
        </View>
      </Reveal>

      {recent.length > 0 && (
        <Reveal order={4}>
          <View style={{ marginTop: 22 }}>
            <SectionTitle title={t('appts.recentVisits')} />
          </View>
          <View style={{ gap: 10, marginTop: 12 }}>
            {recent.map((a) => (
              <ApptRow key={a.id} appt={a} />
            ))}
          </View>
        </Reveal>
      )}
    </Screen>
  );
}

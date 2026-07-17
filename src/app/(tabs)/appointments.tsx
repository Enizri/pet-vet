import { RefreshControl, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ApptRow } from '@/components/appointments/ApptRow';
import { DayPicker } from '@/components/appointments/DayPicker';
import { ServicePicker } from '@/components/appointments/ServicePicker';
import { TimeSlotPicker } from '@/components/appointments/TimeSlotPicker';
import { VetPicker } from '@/components/appointments/VetPicker';
import { useAppointmentBooking } from '@/hooks/useAppointmentBooking';
import { getPrimaryPet, listAppointments, listVets, type VetOption } from '@/lib/api';
import { recentAppointments, upcomingAppointments } from '@/lib/booking';
import { Bell } from '@/lib/icons';
import { VISIT_TYPES } from '@/lib/services';
import { colors, fonts } from '@/lib/theme';
import type { Appointment, Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function Appointments() {
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{
    appts: Appointment[];
    pet: Pet | null;
    vets: VetOption[];
  }>(async () => {
    const [appts, pet, vets] = await Promise.all([listAppointments(), getPrimaryPet(), listVets()]);
    return { appts, pet, vets };
  });

  const pet = data?.pet ?? null;
  const booking = useAppointmentBooking(pet, data?.vets ?? [], reload);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const appts = data?.appts ?? [];
  const upcoming = upcomingAppointments(appts);
  const recent = recentAppointments(appts);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader
        title="Appointments"
        right={
          <CircleButton>
            <Bell size={17} color={colors.gold} strokeWidth={1.6} />
          </CircleButton>
        }
      />

      <SegmentedControl segments={VISIT_TYPES} value={booking.visitType} onChange={booking.selectVisitType} />

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 18 }}>Select a Service</Text>
      <ServicePicker services={booking.services} selectedIdx={booking.serviceIdx} onSelect={booking.setServiceIdx} />

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 20 }}>Choose a Vet</Text>
      <VetPicker vets={data?.vets ?? []} selectedIdx={booking.vetIdx} onSelect={booking.setVetIdx} />

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 20 }}>
        Select Date & Time
      </Text>
      <DayPicker days={booking.days} selectedIdx={booking.dayIdx} onSelect={booking.setDayIdx} />
      <TimeSlotPicker day={booking.days[booking.dayIdx]} selectedIdx={booking.timeIdx} onSelect={booking.setTimeIdx} />

      <Button
        label={booking.ctaLabel}
        onPress={booking.onRequest}
        loading={booking.submitting}
        style={{ marginTop: 18 }}
      />

      <View style={{ marginTop: 24 }}>
        <SectionTitle title="Upcoming" />
      </View>
      <View style={{ gap: 10, marginTop: 12 }}>
        {upcoming.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>Nothing booked yet.</Text>
        ) : (
          upcoming.map((a) => <ApptRow key={a.id} appt={a} onPress={() => booking.onCancel(a)} />)
        )}
      </View>

      {recent.length > 0 && (
        <>
          <View style={{ marginTop: 22 }}>
            <SectionTitle title="Recent Visits" />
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

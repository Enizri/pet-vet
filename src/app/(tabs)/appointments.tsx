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
import { getPrimaryPet, getProfile, listAppointments, listVets, type VetOption } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { recentAppointments, upcomingAppointments } from '@/lib/booking';
import { t } from '@/lib/i18n';
import { Bell } from '@/lib/icons';
import { VISIT_TYPES } from '@/lib/services';
import { colors, fonts } from '@/lib/theme';
import type { Appointment, Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function Appointments() {
  const { user } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{
    appts: Appointment[];
    pet: Pet | null;
    vets: VetOption[];
    boundVetId: string | null;
  }>(async () => {
    const [appts, pet, vets, profile] = await Promise.all([
      listAppointments(),
      getPrimaryPet(),
      listVets(),
      user ? getProfile(user.id) : Promise.resolve(null),
    ]);
    return { appts, pet, vets, boundVetId: profile?.selected_vet_id ?? null };
  });

  const pet = data?.pet ?? null;
  // A client bound to a vet (arrived via that vet's invite) may only book with
  // them, so the picker is locked to that one vet. Organic clients keep the full
  // directory. ponytail: client-side lock for the MVP; a booking-time RLS check on
  // selected_vet_id is the upgrade path if it needs enforcing server-side.
  const allVets = data?.vets ?? [];
  const lockedVets = data?.boundVetId ? allVets.filter((v) => v.id === data.boundVetId) : allVets;
  const vets = lockedVets.length ? lockedVets : allVets;
  const booking = useAppointmentBooking(pet, vets, reload);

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

      <SegmentedControl segments={VISIT_TYPES} value={booking.visitType} onChange={booking.selectVisitType} />

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 18 }}>
        {t('appts.selectService')}
      </Text>
      <ServicePicker services={booking.services} selectedIdx={booking.serviceIdx} onSelect={booking.setServiceIdx} />

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 20 }}>
        {t('appts.chooseVet')}
      </Text>
      <VetPicker vets={vets} selectedIdx={booking.vetIdx} onSelect={booking.setVetIdx} />

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 20 }}>
        {t('appts.selectDateTime')}
      </Text>
      <DayPicker days={booking.days} selectedIdx={booking.dayIdx} onSelect={booking.setDayIdx} />
      <TimeSlotPicker
        day={booking.days[booking.dayIdx]}
        selectedIdx={booking.timeIdx}
        onSelect={booking.setTimeIdx}
        taken={booking.taken}
      />

      <Button
        label={booking.ctaLabel}
        onPress={booking.onRequest}
        loading={booking.submitting}
        style={{ marginTop: 18 }}
      />

      <View style={{ marginTop: 24 }}>
        <SectionTitle title={t('appts.upcoming')} />
      </View>
      <View style={{ gap: 10, marginTop: 12 }}>
        {upcoming.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
            {t('appts.nothingBooked')}
          </Text>
        ) : (
          upcoming.map((a) => <ApptRow key={a.id} appt={a} onPress={() => booking.onCancel(a)} />)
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

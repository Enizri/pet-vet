import { router } from 'expo-router';
import { useContext, useState } from 'react';
import { Alert, Pressable, RefreshControl, Text, View } from 'react-native';
import { CatEmptyState } from '@/components/ui/CatEmptyState';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { ApptRow } from '@/components/appointments/ApptRow';
import { CategoryCard } from '@/components/appointments/CategoryCard';
import { PetPicker } from '@/components/appointments/PetPicker';
import { listAppointments, listPets, setAppointmentStatus } from '@/lib/api';
import {
  bookingPetFor,
  type PendingPet,
  recentAppointments,
  takePendingPet,
  upcomingAppointments,
} from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { formatApptDateTime } from '@/lib/format';
import { t } from '@/lib/i18n';
import { Bell, House, Phone, Stethoscope } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Appointment, Pet } from '@/lib/types';
import { PageActiveContext, useLoad } from '@/lib/useLoad';
import { Reveal } from '@/components/ui/Reveal';

// Client Appointments tab: three visit-category cards start the booking wizard
// (see src/app/book/*), with the Upcoming/Recent lists below. Returning from the
// wizard refreshes the lists via useLoad's focus refetch — no reload wiring.
//
// Everything here is about one pet, so the tab establishes who before it offers
// anything: named in the header when that's already settled, asked outright when
// it isn't. The visit lists sit below either way — they're the whole household's
// — except that an empty one stays quiet while the question is still open.
export default function Appointments() {
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{ appts: Appointment[]; pets: Pet[] }>(
    async () => {
      const [appts, pets] = await Promise.all([listAppointments(), listPets()]);
      return { appts, pets };
    },
  );

  // A pet handed over by home's booking pill or a pet profile, claimed as the
  // page becomes visible and adjusted during render so the name is in the header
  // on the first frame rather than a beat after it. Arriving from the tab bar
  // claims nothing — and then a single-pet owner still needs no asking, while
  // several pets get the picker below.
  const active = useContext(PageActiveContext);
  const [wasActive, setWasActive] = useState(active);
  const [picked, setPicked] = useState<PendingPet | null>(() => takePendingPet());
  if (wasActive !== active) {
    setWasActive(active);
    if (active) setPicked(takePendingPet());
  }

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

  // Starts the wizard. The pet is settled by the time the cards are on screen,
  // so it rides along as a param from here on. (No pets at all is the one case
  // that starts without one — the wizard's own "add a pet first" catches it.)
  function startBooking(visitType: string) {
    router.push({
      pathname: '/book/vet',
      params: forPet ? { visitType, petId: forPet.id, petName: forPet.name } : { visitType },
    });
  }

  // Title, the three visit-category cards, then the visit rows.
  if (loading && !data) return <SkeletonScreen shapes={[40, 92, 92, 92, 76, 76]} />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const appts = data?.appts ?? [];
  const pets = data?.pets ?? [];
  const upcoming = upcomingAppointments(appts);
  const recent = recentAppointments(appts);
  const forPet = bookingPetFor(picked, pets);
  // Several pets and nobody has said which: ask before offering visit types —
  // "a home visit" means nothing until it's a home visit for someone.
  const asking = !forPet && pets.length > 1;

  return (
    <Screen
      stagger={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
    >
      <ScreenHeader
        title={t('appts.title')}
        eyebrow={forPet ? t('appts.forPet', { name: forPet.name }) : undefined}
        right={
          <CircleButton>
            <Bell size={17} color={colors.gold} strokeWidth={1.6} />
          </CircleButton>
        }
      />

      {asking ? (
        // PetPicker staggers its own rows, so it sits outside the Reveal rather
        // than fading twice inside it.
        <>
          <Reveal order={0}>
            <SectionTitle title={t('appts.whoFor')} />
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 4 }}>
              {t('appts.whoForDesc')}
            </Text>
          </Reveal>
          <PetPicker pets={pets} onSelect={(pet) => setPicked({ id: pet.id, name: pet.name })} />
        </>
      ) : (
        <View style={{ gap: 10, marginTop: 4 }}>
          {/* Picked the wrong pet, or home's pill picked for you — the way back
              to the question. Only with several pets: a single-pet owner is
              never asked, so there's nothing to go back to. */}
          {pets.length > 1 && (
            <Pressable onPress={() => setPicked(null)} hitSlop={8} accessibilityRole="button">
              <Text
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 12.5,
                  color: colors.muted,
                  textDecorationLine: 'underline',
                  marginBottom: 2,
                }}
              >
                {t('appts.changePet')}
              </Text>
            </Pressable>
          )}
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
      )}

      {(!asking || upcoming.length > 0) && (
        <Reveal order={3}>
          <View style={{ gap: 10, marginTop: 12 }}>
            {upcoming.length === 0 ? (
              // Nothing booked is good news — the cat says so (it used to sit on
              // the More tab's reminders, which is not where you look for this).
              // Held back while the picker is up: mid-pick it answers a question
              // nobody has asked yet. The whole block goes, not just the cat, so
              // no empty gap is left above Recent Visits.
              <CatEmptyState caption={t('appts.nothingBooked')} />
            ) : (
              upcoming.map((a) => <ApptRow key={a.id} appt={a} onPress={() => onCancel(a)} />)
            )}
          </View>
        </Reveal>
      )}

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

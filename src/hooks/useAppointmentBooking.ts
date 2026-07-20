import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { createAppointment, getBookedSlots, setAppointmentStatus, type VetOption } from '@/lib/api';
import { CTA_LABEL, DOW, nextDays, slotDate, TIMES } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { formatApptDateTime } from '@/lib/format';
import { t } from '@/lib/i18n';
import { SERVICES } from '@/lib/services';
import type { Appointment, Pet, VisitType } from '@/lib/types';

// Owns the booking form state and the create/cancel mutations for the
// Appointments screen. Data loading (appointments + pet + vets) stays in the
// screen; this hook takes the primary pet, the bookable vets, and a reload
// callback.
export function useAppointmentBooking(pet: Pet | null, vets: VetOption[], reload: () => Promise<void>) {
  const router = useRouter();
  const [visitType, setVisitType] = useState<VisitType>('In-Clinic');
  const [serviceIdx, setServiceIdx] = useState(0);
  const [vetIdx, setVetIdx] = useState(0);
  const [dayIdx, setDayIdx] = useState(0);
  // Default to the first slot still in the future today (fallback: first slot).
  const [timeIdx, setTimeIdx] = useState(() =>
    Math.max(
      0,
      TIMES.findIndex((t) => slotDate(new Date(), t).getTime() > Date.now()),
    ),
  );
  const [submitting, setSubmitting] = useState(false);
  // Taken slot times (ms epochs) for the selected vet + day, to gray them out.
  const [taken, setTaken] = useState<Set<number>>(new Set());

  const days = nextDays(5);
  const services = SERVICES[visitType];

  const vetId = vets[vetIdx]?.id;
  const dayMs = days[dayIdx].getTime();
  // Best-effort UI hint; the DB unique index is the real guard, so a failed
  // fetch just means nothing extra is grayed out.
  const fetchTaken = useCallback(() => {
    if (!vetId) return Promise.resolve(new Set<number>());
    const from = new Date(dayMs);
    const to = new Date(dayMs);
    to.setDate(to.getDate() + 1);
    return getBookedSlots(vetId, from, to).catch(() => new Set<number>());
  }, [vetId, dayMs]);

  useEffect(() => {
    let stale = false;
    fetchTaken().then((s) => {
      if (!stale) setTaken(s);
    });
    return () => {
      stale = true;
    };
  }, [fetchTaken]);

  function selectVisitType(v: string) {
    setVisitType(v as VisitType);
    setServiceIdx(0);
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

  async function onRequest() {
    if (!pet) {
      Alert.alert(t('booking.addPetTitle'), t('booking.addPetBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('booking.addPet'), onPress: () => router.push('/pet/new') },
      ]);
      return;
    }
    // A visit with no vet is invisible to every vet — vet_id is the only thing
    // that grants them access to it. Refuse rather than create an orphan.
    const vet = vets[vetIdx];
    if (!vet) {
      Alert.alert(t('booking.noVetTitle'), t('booking.noVetBody'));
      return;
    }
    const svc = services[serviceIdx];
    const slot = TIMES[timeIdx];
    const dt = slotDate(days[dayIdx], slot);
    if (dt.getTime() <= Date.now()) {
      Alert.alert(t('booking.pastTitle'), t('booking.pastBody'));
      return;
    }
    if (taken.has(dt.getTime())) {
      Alert.alert(t('booking.takenTitle'), t('booking.takenBody'));
      return;
    }
    setSubmitting(true);
    try {
      await createAppointment({
        pet_id: pet.id,
        service_name: svc.name,
        price: svc.price,
        visit_type: visitType,
        scheduled_at: dt.toISOString(),
        vet_id: vet.id,
        vet_name: vet.full_name,
      });
      await reload();
      Alert.alert(
        t('booking.requestedTitle'),
        t('booking.requestedBody', {
          service: svc.name,
          when: `${DOW[dt.getDay()]} ${dt.getDate()}`,
          time: slot.label,
        }),
      );
    } catch (e) {
      Alert.alert(t('booking.bookFailTitle'), errorMessage(e));
    } finally {
      setSubmitting(false);
      fetchTaken().then(setTaken); // re-gray after booking — or after losing the race
    }
  }

  return {
    visitType,
    selectVisitType,
    serviceIdx,
    setServiceIdx,
    vetIdx,
    setVetIdx,
    dayIdx,
    setDayIdx,
    timeIdx,
    setTimeIdx,
    submitting,
    taken,
    days,
    services,
    ctaLabel: CTA_LABEL[visitType],
    onCancel,
    onRequest,
  };
}

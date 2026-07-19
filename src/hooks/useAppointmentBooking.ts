import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { createAppointment, getBookedSlots, setAppointmentStatus, type VetOption } from '@/lib/api';
import { CTA_LABEL, DOW, nextDays, slotDate, TIMES } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { formatApptDateTime } from '@/lib/format';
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
    Alert.alert('Cancel visit?', `${a.service_name} • ${formatApptDateTime(a.scheduled_at)}`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel visit',
        style: 'destructive',
        onPress: async () => {
          try {
            await setAppointmentStatus(a.id, 'cancelled');
            await reload();
          } catch (e) {
            Alert.alert('Could not cancel', errorMessage(e));
          }
        },
      },
    ]);
  }

  async function onRequest() {
    if (!pet) {
      Alert.alert('Add a pet first', 'Create a pet profile before booking.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add pet', onPress: () => router.push('/pet/new') },
      ]);
      return;
    }
    // A visit with no vet is invisible to every vet — vet_id is the only thing
    // that grants them access to it. Refuse rather than create an orphan.
    const vet = vets[vetIdx];
    if (!vet) {
      Alert.alert('No vet available', "Your care team isn't set up yet. Get in touch and we'll sort it out.");
      return;
    }
    const svc = services[serviceIdx];
    const t = TIMES[timeIdx];
    const dt = slotDate(days[dayIdx], t);
    if (dt.getTime() <= Date.now()) {
      Alert.alert('That time has passed', 'Pick a later slot.');
      return;
    }
    if (taken.has(dt.getTime())) {
      Alert.alert('That time is taken', 'Pick another slot.');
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
        'Requested',
        `${svc.name} • ${DOW[dt.getDay()]} ${dt.getDate()} at ${t.label}.\nWe'll confirm shortly.`,
      );
    } catch (e) {
      Alert.alert('Could not book', errorMessage(e));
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

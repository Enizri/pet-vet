import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { cancelAppointment, createAppointment, type VetOption } from '@/lib/api';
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

  const days = nextDays(5);
  const services = SERVICES[visitType];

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
            await cancelAppointment(a.id);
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
    days,
    services,
    ctaLabel: CTA_LABEL[visitType],
    onCancel,
    onRequest,
  };
}

import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { createAppointment } from '@/lib/api';
import { DOW, slotDate, TIMES } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { t } from '@/lib/i18n';
import type { Service } from '@/lib/services';
import type { Pet, VisitType } from '@/lib/types';

// Owns the final booking step's state: the selected time slot and the submit
// mutation. The wizard passes down the accumulated choices (vet, service, day)
// plus the day's taken slots; loading of pet + taken slots stays in the screen.
export function useBookingSubmit({
  pet,
  vetId,
  vetName,
  visitType,
  service,
  day,
  taken,
  refetchTaken,
}: {
  pet: Pet | null;
  vetId: string;
  vetName: string;
  visitType: VisitType;
  service: Service;
  day: Date;
  taken: Set<number>;
  refetchTaken: () => void;
}) {
  // Default to the first slot on this day still in the future (fallback: first).
  const [timeIdx, setTimeIdx] = useState(() =>
    Math.max(
      0,
      TIMES.findIndex((slot) => slotDate(day, slot).getTime() > Date.now()),
    ),
  );
  const [submitting, setSubmitting] = useState(false);

  async function onRequest() {
    if (!pet) {
      // Params persist on this stack entry, so returning after adding a pet
      // lands back here with every prior choice intact.
      Alert.alert(t('booking.addPetTitle'), t('booking.addPetBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('booking.addPet'), onPress: () => router.push('/pet/new') },
      ]);
      return;
    }
    const slot = TIMES[timeIdx];
    const dt = slotDate(day, slot);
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
        service_name: service.name,
        price: service.price,
        visit_type: visitType,
        scheduled_at: dt.toISOString(),
        vet_id: vetId,
        vet_name: vetName,
      });
      Alert.alert(
        t('booking.requestedTitle'),
        t('booking.requestedBody', {
          service: service.name,
          when: `${DOW[dt.getDay()]} ${dt.getDate()}`,
          time: slot.label,
        }),
      );
      // Pop the whole wizard back to the tab; useLoad's focus refetch refreshes
      // the Upcoming/Recent lists there.
      router.dismissTo('/appointments');
    } catch (e) {
      Alert.alert(t('booking.bookFailTitle'), errorMessage(e));
      refetchTaken(); // re-gray after losing the slot race
    } finally {
      setSubmitting(false);
    }
  }

  return { timeIdx, setTimeIdx, submitting, onRequest };
}

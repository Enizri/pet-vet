import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { createAppointment } from '@/lib/api';
import { slotDate, type TimeSlot } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { weekdayShort } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { Pet, VisitType } from '@/lib/types';

// The first slot on `day` still in the future (fallback: first).
export function firstFutureSlot(slots: TimeSlot[], day: Date): number {
  return Math.max(
    0,
    slots.findIndex((slot) => slotDate(day, slot).getTime() > Date.now()),
  );
}

// Owns the final booking step's state: the selected time slot and the submit
// mutation. The wizard passes down the accumulated choices (vet, service
// snapshot, day) plus the day's generated slots and taken epochs; loading of
// pet + hours + taken slots stays in the screen.
export function useBookingSubmit({
  pet,
  vetId,
  vetName,
  visitType,
  service,
  day,
  slots,
  taken,
  refetchTaken,
}: {
  pet: Pet | null;
  vetId: string;
  vetName: string;
  visitType: VisitType;
  // Snapshot from the service step's params — the text the client saw.
  service: { name: string; price: string };
  day: Date;
  slots: TimeSlot[];
  taken: Set<number>;
  refetchTaken: () => void;
}) {
  const [timeIdx, setTimeIdx] = useState(() => firstFutureSlot(slots, day));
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
    // Clamp: slot arrays differ per weekday, so a stale index from a longer day
    // must not read past the end of a shorter one.
    const slot = slots[Math.min(timeIdx, slots.length - 1)];
    if (!slot) return; // closed day — the CTA is disabled, belt and braces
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
          when: `${weekdayShort(dt)} ${dt.getDate()}`,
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

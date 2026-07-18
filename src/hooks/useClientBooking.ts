import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { bookAppointment, getProfile, listOpenSlots, listPets } from '@/lib/api';
import { confirmAction, notify } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { SERVICES } from '@/lib/services';
import type { AvailabilitySlot, Pet, Profile, VisitType } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Owns the client's book-an-appointment flow. The vet is fixed — it's the one
// the client is bound to (profiles.selected_vet_id); the client picks a visit
// type → one of that vet's OPEN slots → their dog + service → confirm. RLS and
// book_appointment reject anything but the bound vet (0007), so `vetId` here is
// display/scoping only. `onBooked` lets the screen refresh after a booking.
export function useClientBooking(vetId: string | null, onBooked?: () => void) {
  const router = useRouter();
  const base = useLoad<{ vet: Profile | null; pets: Pet[] }>(async () => {
    const [vet, pets] = await Promise.all([vetId ? getProfile(vetId) : Promise.resolve(null), listPets()]);
    return { vet, pets };
  });

  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotId, setSlotId] = useState<string | null>(null);

  const [visitType, setVisitType] = useState<VisitType>('In-Clinic');
  const [serviceIdx, setServiceIdx] = useState(0);
  const [petId, setPetId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const pets = base.data?.pets ?? [];
  // Effective pet: the user's explicit pick, else default to the first pet.
  const effectivePetId = petId ?? pets[0]?.id ?? null;

  // Fetch the bound vet's OPEN slots whenever the vet or visit type changes.
  useEffect(() => {
    if (!vetId) return;
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        setSlotsLoading(true);
        return listOpenSlots(vetId, visitType);
      })
      .then((s) => {
        if (cancelled) return;
        setSlots(s);
        setSlotId(null);
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [vetId, visitType]);

  const services = SERVICES[visitType];

  // The client picks WHAT KIND of visit first; changing it reloads the vet's
  // matching open times (the vet may offer different amounts of each type) via
  // the effect above.
  function selectVisitType(v: string) {
    setVisitType(v as VisitType);
    setServiceIdx(0);
  }

  async function confirm() {
    if (!slotId || !effectivePetId) return;
    const svc = services[serviceIdx];
    setSubmitting(true);
    try {
      await bookAppointment({
        slot_id: slotId,
        pet_id: effectivePetId,
        service_name: svc.name,
        price: svc.price,
        visit_type: visitType,
        notes: note.trim() || null,
      });
      onBooked?.();
      // Reset selection; refresh this vet's remaining open slots for this type.
      setSlotId(null);
      setNote('');
      if (vetId)
        listOpenSlots(vetId, visitType)
          .then(setSlots)
          .catch(() => {});
      confirmAction(
        {
          title: 'Appointment booked',
          message: 'Your visit is confirmed. View it under My Visits?',
          confirmLabel: 'View My Visits',
          cancelLabel: 'Stay here',
        },
        () => router.push('/(client)/visits'),
      );
    } catch (e) {
      notify('Could not book', errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  return {
    ...base,
    vet: base.data?.vet ?? null,
    pets,
    vetId,
    slots,
    slotsLoading,
    slotId,
    setSlotId,
    visitType,
    selectVisitType,
    services,
    serviceIdx,
    setServiceIdx,
    petId: effectivePetId,
    setPetId,
    note,
    setNote,
    submitting,
    confirm,
  };
}

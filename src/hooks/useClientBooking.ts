import { useRouter } from 'expo-router';
import { useState } from 'react';
import { bookAppointment, listOpenSlots, listPets, listVets } from '@/lib/api';
import { confirmAction, notify } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { SERVICES } from '@/lib/services';
import type { AvailabilitySlot, Pet, Profile, VisitType } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Owns the client's book-an-appointment flow: choose a vet → pick one of that
// vet's OPEN slots → choose your dog + service → confirm. `onBooked` lets the
// screen refresh / navigate after a successful booking.
export function useClientBooking(onBooked?: () => void) {
  const router = useRouter();
  const base = useLoad<{ vets: Profile[]; pets: Pet[] }>(async () => {
    const [vets, pets] = await Promise.all([listVets(), listPets()]);
    return { vets, pets };
  });

  const [vetId, setVetId] = useState<string | null>(null);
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

  // Load a vet's OPEN slots for a specific visit type (handler, not an effect).
  async function loadSlots(id: string, type: VisitType) {
    setSlotId(null);
    setSlots([]);
    setSlotsLoading(true);
    try {
      setSlots(await listOpenSlots(id, type));
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }

  // Choosing a vet loads their slots for the current visit type.
  async function selectVet(id: string) {
    setVetId(id);
    await loadSlots(id, visitType);
  }

  const services = SERVICES[visitType];

  // The client picks WHAT KIND of visit first; changing it reloads the vet's
  // matching open times (the vet may offer different amounts of each type).
  function selectVisitType(v: string) {
    const type = v as VisitType;
    setVisitType(type);
    setServiceIdx(0);
    if (vetId) loadSlots(vetId, type);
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
    vets: base.data?.vets ?? [],
    pets,
    vetId,
    selectVet,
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

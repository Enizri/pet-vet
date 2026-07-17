import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { bookAppointment, listOpenSlots, listPets, listVets } from '@/lib/api';
import { confirmAction, notify } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { SERVICES } from '@/lib/services';
import type { AvailabilitySlot, Pet, Profile, VisitType } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Owns the client's book-an-appointment flow: choose a vet → pick one of that
// vet's OPEN slots → choose your dog + service → confirm. `onBooked` lets the
// screen refresh / navigate after a successful booking. `defaultVetId` (the
// vet picked via the first-open code gate, see src/lib/vetSelection.tsx) is
// only ever used to pre-select — it never restricts which vet can be booked.
export function useClientBooking(onBooked?: () => void, defaultVetId?: string | null) {
  const router = useRouter();
  const base = useLoad<{ vets: Profile[]; pets: Pet[] }>(async () => {
    const [vets, pets] = await Promise.all([listVets(), listPets()]);
    return { vets, pets };
  });

  const [explicitVetId, setExplicitVetId] = useState<string | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotId, setSlotId] = useState<string | null>(null);

  const [visitType, setVisitType] = useState<VisitType>('In-Clinic');
  const [serviceIdx, setServiceIdx] = useState(0);
  const [petId, setPetId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const vets = base.data?.vets ?? [];
  const pets = base.data?.pets ?? [];
  // Effective pet: the user's explicit pick, else default to the first pet.
  const effectivePetId = petId ?? pets[0]?.id ?? null;
  // Effective vet: the client's explicit pick, else the code-gate's default
  // (src/lib/vetSelection.tsx), once it's confirmed to still be a real vet.
  const vetId = explicitVetId ?? (defaultVetId && vets.some((v) => v.id === defaultVetId) ? defaultVetId : null);

  // Fetch the current vet's OPEN slots whenever the vet or visit type changes
  // (covers both an explicit pick and the automatic default above).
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

  function selectVet(id: string) {
    setExplicitVetId(id);
  }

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

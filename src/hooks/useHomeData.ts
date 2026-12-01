import { getProfile, listAppointments, listCareEvents, listPets } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLoad } from '@/lib/useLoad';
import type { Appointment, CareEvent, Pet, Profile } from '@/lib/types';

export type HomeData = {
  profile: Profile | null;
  pets: Pet[];
  pet: Pet | null;
  nextAppt: Appointment | null;
  // Care timeline for `pet` only — the 3D hero reads vaccine dates off this.
  events: CareEvent[];
};

// Loads everything the Home dashboard needs: profile, the owner's pets (first
// is primary — same ordering getPrimaryPet uses), and the next scheduled visit.
// The care-events fetch that used to live here fed a `hasVaccines` flag no
// screen read after the hero rework; vaccine counts now live on the More menu's
// medical file.
export function useHomeData() {
  const { user } = useAuth();
  return useLoad<HomeData>(async () => {
    const [profile, pets, appts, events] = await Promise.all([
      getProfile(user!.id),
      listPets(),
      listAppointments(),
      listCareEvents(),
    ]);
    const pet = pets[0] ?? null;
    const now = Date.now();
    const nextAppt = appts.find((a) => a.status === 'scheduled' && new Date(a.scheduled_at).getTime() >= now) ?? null;
    return { profile, pets, pet, nextAppt, events: pet ? events.filter((event) => event.pet_id === pet.id) : [] };
  });
}

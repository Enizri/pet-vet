import { getProfile, listAppointments, listCareEvents, listPets } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLoad } from '@/lib/useLoad';
import type { Appointment, Pet, Profile } from '@/lib/types';

export type HomeData = {
  profile: Profile | null;
  pets: Pet[];
  pet: Pet | null;
  nextAppt: Appointment | null;
  hasVaccines: boolean;
};

// Loads everything the Home dashboard needs: profile, the owner's pets (first
// is primary — same ordering getPrimaryPet uses), the next scheduled visit, and
// whether the primary pet has any vaccine records.
export function useHomeData() {
  const { user } = useAuth();
  return useLoad<HomeData>(async () => {
    const [profile, pets, appts] = await Promise.all([getProfile(user!.id), listPets(), listAppointments()]);
    const pet = pets[0] ?? null;
    const now = Date.now();
    const nextAppt = appts.find((a) => a.status === 'scheduled' && new Date(a.scheduled_at).getTime() >= now) ?? null;
    // ponytail: full events fetch for one summary cell — a head-count query
    // isn't worth an api fn until this list grows.
    const events = pet ? await listCareEvents(pet.id) : [];
    const hasVaccines = events.some((e) => e.type === 'vaccine');
    return { profile, pets, pet, nextAppt, hasVaccines };
  });
}

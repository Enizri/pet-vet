import { getPrimaryPet, getProfile, listAppointments, listCareEvents } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLoad } from '@/lib/useLoad';
import type { Appointment, Pet, Profile } from '@/lib/types';

export type HomeData = {
  profile: Profile | null;
  pet: Pet | null;
  nextAppt: Appointment | null;
  hasVaccines: boolean;
};

// Loads everything the Home dashboard needs: profile, primary pet, the next
// scheduled visit, and whether the pet has any vaccine records.
export function useHomeData() {
  const { user } = useAuth();
  return useLoad<HomeData>(async () => {
    const [profile, pet, appts] = await Promise.all([
      getProfile(user!.id),
      getPrimaryPet(),
      listAppointments(),
    ]);
    const now = Date.now();
    const nextAppt =
      appts.find((a) => a.status === 'scheduled' && new Date(a.scheduled_at).getTime() >= now) ??
      null;
    // ponytail: full events fetch for one summary cell — a head-count query
    // isn't worth an api fn until this list grows.
    const events = pet ? await listCareEvents(pet.id) : [];
    const hasVaccines = events.some((e) => e.type === 'vaccine');
    return { profile, pet, nextAppt, hasVaccines };
  });
}

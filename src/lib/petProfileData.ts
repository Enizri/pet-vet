import { getPet, listAppointments, listCareEvents } from '@/lib/api';
import type { Appointment, CareEvent, Pet } from '@/lib/types';

export type PetProfileData = { pet: Pet | null; events: CareEvent[]; appts: Appointment[] };

// Last answer per pet, kept after the promise settles. The promise map below
// only helps a screen that mounts while the fetch is still running; by the time
// the morph pushes, the press-in prefetch has usually already answered, and a
// promise that has answered still costs a microtask — which is one extra render
// of the profile, landing inside the crossfade, swapping placeholders for the
// medical file. This is the synchronous read that lets the first commit be the
// final one.
const settled = new Map<string, PetProfileData>();

export function cachedPetProfile(id: string): PetProfileData | null {
  return settled.get(id) ?? null;
}

async function fetchProfile(id: string): Promise<PetProfileData> {
  const [pet, events, appts] = await Promise.all([getPet(id), listCareEvents(id), listAppointments()]);
  const data = { pet, events, appts: appts.filter((a) => a.pet_id === id) };
  settled.set(id, data);
  return data;
}

// The profile's load, startable before the screen that needs it exists. Waiting
// for the screen to mount meant the queries left a quarter second after the tap
// (the morph pushes late on purpose) and answered after the photo had already
// landed — so the page assembled itself in two beats, which is what read as the
// transition lagging. Started on press-in instead, the finger lift plus the
// morph's travel covers the network.
const inflight = new Map<string, { p: Promise<PetProfileData>; at: number }>();

// A press that never became a tap leaves an entry behind. Older than this and
// it's someone else's stale answer, not a head start.
const STALE_MS = 10_000;

export function prefetchPetProfile(id: string): Promise<PetProfileData> {
  const hit = inflight.get(id);
  if (hit && Date.now() - hit.at < STALE_MS) return hit.p;
  const p = fetchProfile(id);
  // A rejection nobody consumed is still a rejection — swallow it here (the
  // consumer's own `await` rethrows) and drop the entry so a retry retries.
  p.catch(() => {
    if (inflight.get(id)?.p === p) inflight.delete(id);
  });
  inflight.set(id, { p, at: Date.now() });
  return p;
}

// Consumed once: the prefetch answers the first paint, and a later refocus
// (coming back from Edit) does a real refetch instead of replaying a settled
// promise.
export function loadPetProfile(id: string): Promise<PetProfileData> {
  const hit = inflight.get(id);
  inflight.delete(id);
  if (hit && Date.now() - hit.at < STALE_MS) return hit.p;
  return fetchProfile(id);
}

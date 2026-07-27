import { t } from '@/lib/i18n';
import type { Appointment, VisitType } from '@/lib/types';

// Whether a visit is finished: explicitly completed, or its time has passed.
export function isApptDone(appt: Appointment, now = Date.now()): boolean {
  return appt.status === 'completed' || new Date(appt.scheduled_at).getTime() < now;
}

// Which pet home's booking pill was pressed for, handed to the Appointments tab
// as it opens. ponytail: a module var and not a route param — home lands on the
// Appointments *tab*, whose params merge on every tab switch, so a param would
// outlive the booking it was picked for. Read once and cleared, so arriving from
// the tab bar later is "no pet chosen" and the wizard asks who it's for.
// The name rides along so the tab can title itself without a second query.
export type PendingPet = { id: string; name: string };
let pendingPet: PendingPet | null = null;

export function setPendingPet(pet: PendingPet): void {
  pendingPet = { id: pet.id, name: pet.name };
}

export function takePendingPet(): PendingPet | null {
  const pet = pendingPet;
  pendingPet = null;
  return pet;
}

// Who the Appointments tab is for. A pet handed over by home or a pet profile
// wins; otherwise a single-pet owner needs no asking — it can only be that pet.
// null means "ask": several pets and nobody has said which.
export function bookingPetFor(pending: PendingPet | null, pets: { id: string; name: string }[]): PendingPet | null {
  if (pending) return pending;
  return pets.length === 1 ? { id: pets[0].id, name: pets[0].name } : null;
}

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const TIMES = [
  { label: '9:00 AM', h: 9, m: 0 },
  { label: '10:00 AM', h: 10, m: 0 },
  { label: '11:00 AM', h: 11, m: 0 },
  { label: '2:00 PM', h: 14, m: 0 },
  { label: '3:30 PM', h: 15, m: 30 },
];

export type TimeSlot = (typeof TIMES)[number];

// Getters so t() re-evaluates at render time. Eager t() would run at module load,
// before loadLang() sets the active language, freezing the labels to English.
export const CTA_LABEL: Record<VisitType, string> = {
  get 'In-Clinic'() {
    return t('booking.ctaInClinic');
  },
  get 'Home Visit'() {
    return t('booking.ctaHomeVisit');
  },
  get Virtual() {
    return t('booking.ctaVirtual');
  },
};

// Combine a calendar day with a time-of-day slot into a concrete Date.
export function slotDate(day: Date, t: { h: number; m: number }): Date {
  const d = new Date(day);
  d.setHours(t.h, t.m, 0, 0);
  return d;
}

// Whether a day+slot combination has already passed.
export function isSlotPast(day: Date, t: TimeSlot, now = Date.now()): boolean {
  return slotDate(day, t).getTime() <= now;
}

// The next `count` days starting today, each normalized to midnight.
export function nextDays(count: number): Date[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    return d;
  });
}

// Scheduled visits still in the future.
export function upcomingAppointments(appts: Appointment[], now = Date.now()): Appointment[] {
  return appts.filter((a) => a.status === 'scheduled' && new Date(a.scheduled_at).getTime() >= now);
}

// Completed or past (non-cancelled) visits, newest first.
export function recentAppointments(appts: Appointment[], now = Date.now()): Appointment[] {
  return appts
    .filter((a) => a.status !== 'cancelled' && (a.status === 'completed' || new Date(a.scheduled_at).getTime() < now))
    .sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime());
}

const newestFirst = (a: Appointment, b: Appointment) =>
  new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime();

// Visits the pet actually turned up for — the only ones that count as history.
export function attendedAppointments(appts: Appointment[]): Appointment[] {
  return appts.filter((a) => a.status === 'completed').sort(newestFirst);
}

// Booked but never happened: cancelled, or the slot passed while still merely
// scheduled (a no-show).
// ponytail: derived from the three existing statuses instead of a 'no-show'
// migration. Ceiling: a visit the vet forgot to mark completed reads as missed,
// and a cancellation for a future date lands here right away. Add the status if
// that ambiguity starts mattering.
export function missedAppointments(appts: Appointment[], now = Date.now()): Appointment[] {
  return appts
    .filter((a) => a.status === 'cancelled' || (a.status === 'scheduled' && new Date(a.scheduled_at).getTime() < now))
    .sort(newestFirst);
}

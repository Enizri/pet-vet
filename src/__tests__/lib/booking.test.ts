import {
  attendedAppointments,
  bookingPetFor,
  isApptDone,
  isSlotPast,
  missedAppointments,
  nextDays,
  recentAppointments,
  setPendingPet,
  slotDate,
  slotsForDay,
  takePendingPet,
  upcomingAppointments,
} from '@/lib/booking';
import type { Appointment } from '@/lib/types';

const NOW = new Date('2026-07-17T12:00:00').getTime();

function makeAppt(overrides: Partial<Appointment>): Appointment {
  return {
    id: 'appt-1',
    owner_id: 'owner-1',
    pet_id: 'pet-1',
    service_name: 'Checkup',
    price: null,
    visit_type: 'In-Clinic',
    scheduled_at: '2026-07-17T12:00:00',
    vet_id: 'vet-1',
    vet_name: 'Dr. Vet',
    status: 'scheduled',
    notes: null,
    created_at: '2026-07-01T00:00:00',
    ...overrides,
  };
}

describe('isApptDone', () => {
  it('is done when status is completed, regardless of time', () => {
    const appt = makeAppt({ status: 'completed', scheduled_at: '2099-01-01T00:00:00' });
    expect(isApptDone(appt, NOW)).toBe(true);
  });

  it('is done when the scheduled time has passed, even if still "scheduled"', () => {
    const appt = makeAppt({ status: 'scheduled', scheduled_at: '2026-07-16T00:00:00' });
    expect(isApptDone(appt, NOW)).toBe(true);
  });

  it('is not done for a future scheduled appointment', () => {
    const appt = makeAppt({ status: 'scheduled', scheduled_at: '2026-07-18T00:00:00' });
    expect(isApptDone(appt, NOW)).toBe(false);
  });
});

describe('slotDate', () => {
  it('combines a calendar day with a time slot', () => {
    const day = new Date('2026-07-17T00:00:00');
    const result = slotDate(day, { h: 9, m: 0 });
    expect(result.getHours()).toBe(9);
    expect(result.getMinutes()).toBe(0);
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(6);
    expect(result.getDate()).toBe(17);
  });

  it('does not mutate the input day', () => {
    const day = new Date('2026-07-17T00:00:00');
    slotDate(day, { h: 10, m: 0 });
    expect(day.getHours()).toBe(0);
  });
});

describe('slotsForDay', () => {
  // 2026-07-17 is a Friday (weekday 5); 2026-07-18 a Saturday.
  const friday = new Date('2026-07-17T00:00:00');
  const saturday = new Date('2026-07-18T00:00:00');
  const week = [{ weekday: 5, open_min: 540, close_min: 780, slot_min: 60 }];

  it('generates slots from open to close at slot_min strides', () => {
    const slots = slotsForDay(week, friday);
    expect(slots.map((s) => [s.h, s.m])).toEqual([
      [9, 0],
      [10, 0],
      [11, 0],
      [12, 0],
    ]);
    expect(slots[0].label).toBe('9:00 AM');
  });

  it('returns no slots for a day with no hours row (closed)', () => {
    expect(slotsForDay(week, saturday)).toEqual([]);
  });

  it('drops a final slot that would run past closing', () => {
    // 9:00–12:30 with 60-minute slots: 12:00 would end 13:00 > 12:30.
    const slots = slotsForDay([{ weekday: 5, open_min: 540, close_min: 750, slot_min: 60 }], friday);
    expect(slots.map((s) => s.h)).toEqual([9, 10, 11]);
  });

  it('keeps a final slot that ends exactly at closing', () => {
    const slots = slotsForDay([{ weekday: 5, open_min: 540, close_min: 660, slot_min: 30 }], friday);
    expect(slots.map((s) => [s.h, s.m])).toEqual([
      [9, 0],
      [9, 30],
      [10, 0],
      [10, 30],
    ]);
  });
});

describe('isSlotPast', () => {
  const day = new Date('2026-07-17T00:00:00');

  it('is past when the slot time is at or before now', () => {
    expect(isSlotPast(day, { label: '9:00 AM', h: 9, m: 0 }, NOW)).toBe(true);
    expect(isSlotPast(day, { label: '12:00 PM', h: 12, m: 0 }, NOW)).toBe(true);
  });

  it('is not past for a slot later the same day', () => {
    expect(isSlotPast(day, { label: '3:30 PM', h: 15, m: 30 }, NOW)).toBe(false);
  });
});

describe('nextDays', () => {
  afterEach(() => jest.useRealTimers());

  it('returns `count` consecutive days starting today, normalized to midnight', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-07-17T15:45:00'));

    const days = nextDays(3);

    expect(days).toHaveLength(3);
    expect(days.map((d) => d.getDate())).toEqual([17, 18, 19]);
    for (const d of days) {
      expect([d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()]).toEqual([0, 0, 0, 0]);
    }
  });
});

describe('upcomingAppointments', () => {
  it('keeps only scheduled appointments at or after now', () => {
    const future = makeAppt({ id: 'future', status: 'scheduled', scheduled_at: '2026-07-18T00:00:00' });
    const past = makeAppt({ id: 'past', status: 'scheduled', scheduled_at: '2026-07-16T00:00:00' });
    const completed = makeAppt({ id: 'completed', status: 'completed', scheduled_at: '2026-07-18T00:00:00' });

    expect(upcomingAppointments([future, past, completed], NOW)).toEqual([future]);
  });
});

describe('recentAppointments', () => {
  it('excludes cancelled and future-scheduled, sorts newest first', () => {
    const cancelled = makeAppt({ id: 'cancelled', status: 'cancelled', scheduled_at: '2026-07-10T00:00:00' });
    const futureScheduled = makeAppt({
      id: 'future-scheduled',
      status: 'scheduled',
      scheduled_at: '2026-07-20T00:00:00',
    });
    const older = makeAppt({ id: 'older', status: 'completed', scheduled_at: '2026-07-01T00:00:00' });
    const newer = makeAppt({ id: 'newer', status: 'completed', scheduled_at: '2026-07-15T00:00:00' });
    const pastScheduled = makeAppt({
      id: 'past-scheduled',
      status: 'scheduled',
      scheduled_at: '2026-07-16T00:00:00',
    });

    const result = recentAppointments([cancelled, futureScheduled, older, newer, pastScheduled], NOW);

    expect(result.map((a) => a.id)).toEqual(['past-scheduled', 'newer', 'older']);
  });
});

// A booking the owner cancelled, or one whose slot passed while still merely
// scheduled, must not read as a visit the pet attended.
describe('attendedAppointments / missedAppointments', () => {
  const cancelled = makeAppt({ id: 'cancelled', status: 'cancelled', scheduled_at: '2026-07-10T00:00:00' });
  const cancelledFuture = makeAppt({
    id: 'cancelled-future',
    status: 'cancelled',
    scheduled_at: '2026-07-25T00:00:00',
  });
  const futureScheduled = makeAppt({ id: 'future', status: 'scheduled', scheduled_at: '2026-07-20T00:00:00' });
  const pastScheduled = makeAppt({ id: 'no-show', status: 'scheduled', scheduled_at: '2026-07-16T00:00:00' });
  const older = makeAppt({ id: 'older', status: 'completed', scheduled_at: '2026-07-01T00:00:00' });
  const newer = makeAppt({ id: 'newer', status: 'completed', scheduled_at: '2026-07-15T00:00:00' });
  const all = [cancelled, cancelledFuture, futureScheduled, pastScheduled, older, newer];

  it('counts only completed visits as attended, newest first', () => {
    expect(attendedAppointments(all).map((a) => a.id)).toEqual(['newer', 'older']);
  });

  it('files cancellations and no-shows as missed, and never a future booking', () => {
    expect(missedAppointments(all, NOW).map((a) => a.id)).toEqual(['cancelled-future', 'no-show', 'cancelled']);
  });

  it('puts every past appointment in exactly one bucket', () => {
    const attended = attendedAppointments(all).map((a) => a.id);
    const missed = missedAppointments(all, NOW).map((a) => a.id);
    expect(attended.filter((id) => missed.includes(id))).toEqual([]);
    expect([...attended, ...missed].sort()).toEqual(['cancelled', 'cancelled-future', 'newer', 'no-show', 'older']);
  });
});

describe('pending pet handoff', () => {
  it('hands the picked pet over once, name and all', () => {
    setPendingPet({ id: 'pet-2', name: 'Luna' });
    expect(takePendingPet()).toEqual({ id: 'pet-2', name: 'Luna' });
    // Opening the tab from the bar must not inherit it — that path asks who the
    // visit is for instead.
    expect(takePendingPet()).toBeNull();
  });

  const luna = { id: 'pet-2', name: 'Luna' };
  const rex = { id: 'pet-1', name: 'Rex' };

  it('only asks which pet when there is actually a choice', () => {
    // One pet: nothing to ask, the tab names it straight away.
    expect(bookingPetFor(null, [rex])).toEqual(rex);
    // Several: the tab shows the picker until one is chosen.
    expect(bookingPetFor(null, [rex, luna])).toBeNull();
    // A pet handed over by home or a pet profile wins over both.
    expect(bookingPetFor(luna, [rex, luna])).toEqual(luna);
    // No pets at all books nobody — the wizard's "add a pet first" catches it.
    expect(bookingPetFor(null, [])).toBeNull();
  });
});

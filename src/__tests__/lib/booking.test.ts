import {
  isApptDone,
  isSlotPast,
  isTimePast,
  nextDays,
  recentAppointments,
  slotDate,
  TIMES,
  upcomingAppointments,
} from '@/lib/booking';
import type { Appointment } from '@/lib/types';

const NOW = new Date('2026-07-17T12:00:00').getTime();

function makeAppt(overrides: Partial<Appointment>): Appointment {
  return {
    id: 'appt-1',
    owner_id: 'owner-1',
    vet_id: 'vet-1',
    pet_id: 'pet-1',
    slot_id: null,
    service_name: 'Checkup',
    price: null,
    visit_type: 'In-Clinic',
    scheduled_at: '2026-07-17T12:00:00',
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
    const result = slotDate(day, TIMES[0]);
    expect(result.getHours()).toBe(9);
    expect(result.getMinutes()).toBe(0);
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(6);
    expect(result.getDate()).toBe(17);
  });

  it('does not mutate the input day', () => {
    const day = new Date('2026-07-17T00:00:00');
    slotDate(day, TIMES[1]);
    expect(day.getHours()).toBe(0);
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

describe('isTimePast', () => {
  it('treats an equal timestamp as past', () => {
    expect(isTimePast(new Date(NOW), NOW)).toBe(true);
  });

  it('treats a later timestamp as not past', () => {
    expect(isTimePast(new Date(NOW + 1000), NOW)).toBe(false);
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

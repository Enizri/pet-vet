// Small date/format helpers. (Plain Date is fine in app runtime.)

import { getLang, t } from '@/lib/i18n';

function locale(): string {
  return getLang() === 'he' ? 'he-IL' : 'en-US';
}

// Constructing an Intl formatter is a native ICU call, not a JS one, and these
// are called from render — the pet profile built four of them in the commit the
// morph transition lands on. Cached per locale+shape; two locales and a handful
// of shapes, so no eviction.
const formatters = new Map<string, Intl.DateTimeFormat>();

function fmt(opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const loc = locale();
  const key = loc + JSON.stringify(opts);
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(loc, opts);
    formatters.set(key, f);
  }
  return f;
}

// Time-of-day greeting for the home hero.
export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return t('format.greetingMorning');
  if (h < 18) return t('format.greetingAfternoon');
  return t('format.greetingEvening');
}

export function ageString(birthdate: string | null): string {
  if (!birthdate) return '';
  const b = new Date(birthdate);
  const now = new Date();
  let years = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) years--;
  if (years < 1) {
    const months = Math.max(1, Math.round((now.getTime() - b.getTime()) / (1000 * 60 * 60 * 24 * 30)));
    return t('format.ageMonths', { count: months });
  }
  return years === 1 ? t('format.ageYear', { count: years }) : t('format.ageYears', { count: years });
}

export function formatTime(iso: string): string {
  return fmt({ hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

// "9:00 AM" / "9:00" for a bare hour+minute pair (locale-aware) — slot labels.
export function formatSlotLabel(h: number, m: number): string {
  return fmt({ hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, h, m));
}

// ₪ display for a vet_services.price, and the snapshot text an appointment
// persists. Whole shekels stay whole; anything else keeps two decimals.
export function formatILS(price: number): string {
  return `₪${Number.isInteger(price) ? price : price.toFixed(2)}`;
}

// "Sunday" / "ראשון" for a Date.getDay() index (2023-01-01 was a Sunday).
export function weekdayName(weekday: number): string {
  return fmt({ weekday: 'long' }).format(new Date(2023, 0, 1 + weekday));
}

// "Sun" / "א׳" — the day strip and booking confirmations.
export function weekdayShort(date: Date): string {
  return fmt({ weekday: 'short' }).format(date);
}

// "Wed, May 22 • 10:00 AM" (locale-aware)
export function formatApptDateTime(iso: string): string {
  const day = fmt({ weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(iso));
  return `${day} • ${formatTime(iso)}`;
}

// "May 22, 2024" (locale-aware)
export function formatLongDate(iso: string): string {
  return fmt({ month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso));
}

// Chat timestamp: time today, otherwise weekday + time
export function formatChatTime(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  if (sameDay) return formatTime(iso);
  const dow = fmt({ weekday: 'short' }).format(d);
  return `${dow} ${formatTime(iso)}`;
}

// Relative-ish due label for reminders: "in 5 days", "Tomorrow", "Today"
export function dueLabel(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const days = Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return t('format.today');
  if (days === 1) return t('format.tomorrow');
  if (days < 7) return t('format.inDays', { count: days });
  if (days < 30) return t('format.inWeeks', { count: Math.round(days / 7) });
  return formatLongDate(iso);
}

// Small date/format helpers. (Plain Date is fine in app runtime.)

import { getLang, t } from '@/lib/i18n';

function locale(): string {
  return getLang() === 'he' ? 'he-IL' : 'en-US';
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
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(d);
}

// "Wed, May 22 • 10:00 AM" (locale-aware)
export function formatApptDateTime(iso: string): string {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat(locale(), { weekday: 'short', month: 'short', day: 'numeric' }).format(d);
  return `${day} • ${formatTime(iso)}`;
}

// "May 22, 2024" (locale-aware)
export function formatLongDate(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale(), { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
}

// Chat timestamp: time today, otherwise weekday + time
export function formatChatTime(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  if (sameDay) return formatTime(iso);
  const dow = new Intl.DateTimeFormat(locale(), { weekday: 'short' }).format(d);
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

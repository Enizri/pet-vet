// Small date/format helpers. (Plain Date is fine in app runtime.)

// Time-of-day greeting for the home hero.
export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export function ageString(birthdate: string | null): string {
  if (!birthdate) return '';
  const b = new Date(birthdate);
  const now = new Date();
  let years = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) years--;
  if (years < 1) {
    const months = Math.max(
      1,
      Math.round((now.getTime() - b.getTime()) / (1000 * 60 * 60 * 24 * 30)),
    );
    return `${months} mo`;
  }
  return `${years} yr${years === 1 ? '' : 's'}`;
}

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatTime(iso: string): string {
  const d = new Date(iso);
  let h = d.getHours();
  const min = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${min} ${ampm}`;
}

// "Wed, May 22 • 10:00 AM"
export function formatApptDateTime(iso: string): string {
  const d = new Date(iso);
  return `${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()} • ${formatTime(iso)}`;
}

// "May 22, 2024"
export function formatLongDate(iso: string): string {
  const d = new Date(iso);
  return `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

// Chat timestamp: "10:24 AM" today, otherwise "Mon 10:24 AM"
export function formatChatTime(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay ? formatTime(iso) : `${DOW[d.getDay()]} ${formatTime(iso)}`;
}

// Relative-ish due label for reminders: "in 5 days", "Tomorrow", "Today"
export function dueLabel(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const days = Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return `In ${days} days`;
  if (days < 30) return `In ${Math.round(days / 7)} wk`;
  return formatLongDate(iso);
}

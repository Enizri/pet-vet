import type { ApptStatus } from '@/lib/types';

// Display label + Badge tone for each appointment status. Shared by the vet
// list and the appointment detail screen.
export const STATUS_LABELS: Record<ApptStatus, string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-show',
};

export function statusLabel(status: ApptStatus): string {
  return STATUS_LABELS[status];
}

// Badge tones are limited to 'neutral' | 'scheduled' | 'done'.
export const STATUS_TONE: Record<ApptStatus, 'neutral' | 'scheduled' | 'done'> = {
  scheduled: 'scheduled',
  completed: 'done',
  cancelled: 'neutral',
  no_show: 'neutral',
};

// The outcomes a vet can set from an appointment, in display order.
export const VET_STATUS_OPTIONS: ApptStatus[] = ['scheduled', 'completed', 'no_show', 'cancelled'];

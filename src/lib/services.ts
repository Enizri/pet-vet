import type { VisitType } from '@/lib/types';

// The service menu itself lives in the vet_services table (0007) — each vet
// curates their own in app/services.tsx and the booking wizard reads it per
// vet. Only the visit-type vocabulary and icon names remain code.

export const VISIT_TYPES: VisitType[] = ['In-Clinic', 'Home Visit', 'Virtual'];

// Narrow a route param (arrives as an arbitrary string) back to a VisitType.
export function asVisitType(v: unknown): VisitType {
  return VISIT_TYPES.includes(v as VisitType) ? (v as VisitType) : 'In-Clinic';
}

export type ServiceIcon = 'heart' | 'shield' | 'cross' | 'paw' | 'brain' | 'bowl';

// Canned care-team replies — picked in rotation so "send → get a reply" lands
// without a vet client. Translation keys (not literals) so the reply is rendered
// in the active language at pick time in useChat. ponytail: client-side stand-in,
// replace when a real care-team app posts live.
export const CANNED_REPLIES = ['svc.reply1', 'svc.reply2', 'svc.reply3', 'svc.reply4'] as const;

import { t } from '@/lib/i18n';
import type { VisitType } from '@/lib/types';

// The curated service menu is a static constant — it never changes at runtime,
// so it lives in code, not the database. Appointments persist service_name +
// price as text.

export const VISIT_TYPES: VisitType[] = ['In-Clinic', 'Home Visit', 'Virtual'];

// Narrow a route param (arrives as an arbitrary string) back to a VisitType.
export function asVisitType(v: unknown): VisitType {
  return VISIT_TYPES.includes(v as VisitType) ? (v as VisitType) : 'In-Clinic';
}

export type ServiceIcon = 'heart' | 'shield' | 'cross' | 'paw' | 'brain' | 'bowl';

export type Service = {
  name: string;
  desc: string;
  price: string;
  icon: ServiceIcon;
};

// name/desc resolve through t() at property read, not module load — same getter
// trick as CTA_LABEL in lib/booking, so the menu follows the active language.
// Bookings persist service_name as the text the client saw when booking.
function svc(name: Parameters<typeof t>[0], desc: Parameters<typeof t>[0], price: string, icon: ServiceIcon): Service {
  return {
    get name() {
      return t(name);
    },
    get desc() {
      return t(desc);
    },
    price,
    icon,
  };
}

// Exact menu from the petVet prototype (In-Clinic & Home Visit share the
// same services; only the description wording for "Wellness Check" differs by venue).
export const SERVICES: Record<VisitType, Service[]> = {
  'In-Clinic': [
    svc('svc.wellness', 'svc.wellnessClinicDesc', '$250', 'heart'),
    svc('svc.vaccine', 'svc.vaccineDesc', '$275', 'shield'),
    svc('svc.sick', 'svc.sickDesc', '$300', 'cross'),
    svc('svc.senior', 'svc.seniorDesc', '$350', 'paw'),
  ],
  'Home Visit': [
    svc('svc.wellness', 'svc.wellnessHomeDesc', '$250', 'heart'),
    svc('svc.vaccine', 'svc.vaccineDesc', '$275', 'shield'),
    svc('svc.sick', 'svc.sickDesc', '$300', 'cross'),
    svc('svc.senior', 'svc.seniorDesc', '$350', 'paw'),
  ],
  Virtual: [
    svc('svc.behavior', 'svc.behaviorDesc', '$200', 'brain'),
    svc('svc.skin', 'svc.skinDesc', '$175', 'shield'),
    svc('svc.nutrition', 'svc.nutritionDesc', '$150', 'bowl'),
    svc('svc.virtualWellness', 'svc.virtualWellnessDesc', '$150', 'heart'),
  ],
};

// Canned care-team replies — picked in rotation so "send → get a reply" lands
// without a vet client. Translation keys (not literals) so the reply is rendered
// in the active language at pick time in useChat. ponytail: client-side stand-in,
// replace when a real care-team app posts live.
export const CANNED_REPLIES = ['svc.reply1', 'svc.reply2', 'svc.reply3', 'svc.reply4'] as const;

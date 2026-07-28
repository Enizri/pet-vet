import { t } from '@/lib/i18n';
import type { TKey } from '@/lib/i18n/en';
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

// The exact EN strings seed_vet_defaults (0007) stamps into every new vet's
// menu, mapped back to their catalog keys so the STOCK menu follows the app
// language. A row the vet edited or created themselves won't match and renders
// as typed — their words, one language, by design.
const SEED_TEXT: Record<string, TKey> = {
  'Wellness Check': 'svc.wellness',
  'Routine exam and wellness review in the comfort of our clinic.': 'svc.wellnessClinicDesc',
  'Routine exam and wellness review in the comfort of your home.': 'svc.wellnessHomeDesc',
  'Vaccine & Prevention': 'svc.vaccine',
  'Core vaccines and parasite prevention.': 'svc.vaccineDesc',
  'Sick Visit': 'svc.sick',
  'For new or existing health concerns.': 'svc.sickDesc',
  'Senior Pet Care': 'svc.senior',
  'Comprehensive senior wellness and diagnostics.': 'svc.seniorDesc',
  'Behavior Consultation': 'svc.behavior',
  'Anxiety, behavior changes, or training support.': 'svc.behaviorDesc',
  'Skin & Allergy Support': 'svc.skin',
  'Itching, rashes, or skin irritations.': 'svc.skinDesc',
  'Nutrition Guidance': 'svc.nutrition',
  'Diet, weight management, or feeding questions.': 'svc.nutritionDesc',
  'General Wellness Check': 'svc.virtualWellness',
  'General questions & wellness advice.': 'svc.virtualWellnessDesc',
};

export function localizeServiceText(text: string | null): string {
  if (!text) return '';
  const key = SEED_TEXT[text];
  return key ? t(key) : text;
}

// Canned care-team replies — picked in rotation so "send → get a reply" lands
// without a vet client. Translation keys (not literals) so the reply is rendered
// in the active language at pick time in useChat. ponytail: client-side stand-in,
// replace when a real care-team app posts live.
export const CANNED_REPLIES = ['svc.reply1', 'svc.reply2', 'svc.reply3', 'svc.reply4'] as const;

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

// Exact menu from the petVet prototype (In-Clinic & Home Visit share the
// same services; only the description wording for "Wellness Check" differs by venue).
export const SERVICES: Record<VisitType, Service[]> = {
  'In-Clinic': [
    {
      name: 'Wellness Check',
      desc: 'Routine exam and wellness review in the comfort of our clinic.',
      price: '$250',
      icon: 'heart',
    },
    {
      name: 'Vaccine & Prevention',
      desc: 'Core vaccines and parasite prevention.',
      price: '$275',
      icon: 'shield',
    },
    {
      name: 'Sick Visit',
      desc: 'For new or existing health concerns.',
      price: '$300',
      icon: 'cross',
    },
    {
      name: 'Senior Pet Care',
      desc: 'Comprehensive senior wellness and diagnostics.',
      price: '$350',
      icon: 'paw',
    },
  ],
  'Home Visit': [
    {
      name: 'Wellness Check',
      desc: 'Routine exam and wellness review in the comfort of your home.',
      price: '$250',
      icon: 'heart',
    },
    {
      name: 'Vaccine & Prevention',
      desc: 'Core vaccines and parasite prevention.',
      price: '$275',
      icon: 'shield',
    },
    {
      name: 'Sick Visit',
      desc: 'For new or existing health concerns.',
      price: '$300',
      icon: 'cross',
    },
    {
      name: 'Senior Pet Care',
      desc: 'Comprehensive senior wellness and diagnostics.',
      price: '$350',
      icon: 'paw',
    },
  ],
  Virtual: [
    {
      name: 'Behavior Consultation',
      desc: 'Anxiety, behavior changes, or training support.',
      price: '$200',
      icon: 'brain',
    },
    {
      name: 'Skin & Allergy Support',
      desc: 'Itching, rashes, or skin irritations.',
      price: '$175',
      icon: 'shield',
    },
    {
      name: 'Nutrition Guidance',
      desc: 'Diet, weight management, or feeding questions.',
      price: '$150',
      icon: 'bowl',
    },
    {
      name: 'General Wellness Check',
      desc: 'General questions & wellness advice.',
      price: '$150',
      icon: 'heart',
    },
  ],
};

// Canned care-team replies — picked in rotation so "send → get a reply" lands
// without a vet client. Translation keys (not literals) so the reply is rendered
// in the active language at pick time in useChat. ponytail: client-side stand-in,
// replace when a real care-team app posts live.
export const CANNED_REPLIES = ['svc.reply1', 'svc.reply2', 'svc.reply3', 'svc.reply4'] as const;

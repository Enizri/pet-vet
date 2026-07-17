import type { ComponentType } from 'react';
import { Calendar, CalendarPlus, Ellipsis, MessageCircle, type IconProps } from '@/lib/icons';
import type { Role } from '@/lib/types';

export type NavItem = {
  name: string; // route/segment name (matches the Tabs.Screen name)
  label: string;
  href: string; // group-qualified href for router navigation from anywhere
  Icon: ComponentType<IconProps>;
};

export const CLIENT_NAV: NavItem[] = [
  { name: 'book', label: 'Book', href: '/(client)/book', Icon: CalendarPlus },
  { name: 'visits', label: 'My Visits', href: '/(client)/visits', Icon: Calendar },
  { name: 'messages', label: 'Messages', href: '/(client)/messages', Icon: MessageCircle },
  { name: 'more', label: 'More', href: '/(client)/more', Icon: Ellipsis },
];

export const VET_NAV: NavItem[] = [
  { name: 'appointments', label: 'Appointments', href: '/(vet)/appointments', Icon: Calendar },
  { name: 'schedule', label: 'Schedule', href: '/(vet)/schedule', Icon: CalendarPlus },
  { name: 'messages', label: 'Messages', href: '/(vet)/messages', Icon: MessageCircle },
  { name: 'more', label: 'Profile', href: '/(vet)/more', Icon: Ellipsis },
];

export const navForRole = (role: Role): NavItem[] => (role === 'vet' ? VET_NAV : CLIENT_NAV);

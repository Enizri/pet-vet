import type { ComponentType } from 'react';
import Svg, { Ellipse, Path } from 'react-native-svg';
import {
  Bell,
  Brain,
  Calendar,
  CalendarPlus,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  FileText,
  Heart,
  House,
  KeyRound,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  Scale,
  Send,
  Settings,
  ShieldCheck,
  ShieldPlus,
  Star,
  Stethoscope,
  Syringe,
  Pill,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react-native';
import type { CareIcon, ReminderIcon } from '@/lib/types';
import type { ServiceIcon } from '@/lib/services';
import { colors } from './theme';

export type IconProps = { size?: number; color?: string; strokeWidth?: number };

// The brand paw — the prototype's exact shape, kept as bespoke SVG.
export function Paw({ size = 22, color = colors.gold }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Ellipse cx="6.5" cy="12" rx="1.7" ry="2.3" />
      <Ellipse cx="10" cy="9" rx="1.7" ry="2.5" />
      <Ellipse cx="14" cy="9" rx="1.7" ry="2.5" />
      <Ellipse cx="17.5" cy="12" rx="1.7" ry="2.3" />
      <Path d="M12 13c-2.6 0-4.7 2-4.7 4 0 1.4 1.2 2.1 2.5 2.1.9 0 1.4-.4 2.2-.4s1.3.4 2.2.4c1.3 0 2.5-.7 2.5-2.1 0-2-2.1-4-4.7-4Z" />
    </Svg>
  );
}

export {
  Bell,
  Calendar,
  CalendarPlus,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  FileText,
  Heart,
  House,
  KeyRound,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  Scale,
  Send,
  Settings,
  ShieldPlus,
  Star,
  Stethoscope,
  User,
  X,
};

type IconCmp = ComponentType<IconProps>;

// tab name → 3D icon for the client dial (PagerTabBar). Microsoft Fluent Emoji
// 3D renders (MIT — see assets/images/tabIcons3d/LICENSE.md). Tabs missing here
// fall back to their lucide Icon.
export const TabIconMap: Record<string, number> = {
  home: require('../../assets/images/tabIcons3d/home.png'),
  pets: require('../../assets/images/tabIcons3d/pets.png'),
  appointments: require('../../assets/images/tabIcons3d/appointments.png'),
  messages: require('../../assets/images/tabIcons3d/messages.png'),
  more: require('../../assets/images/tabIcons3d/more.png'),
};

// service.icon → component
export const ServiceIconMap: Record<ServiceIcon, IconCmp> = {
  heart: Heart,
  shield: ShieldPlus,
  cross: Stethoscope,
  paw: Paw,
  brain: Brain,
  bowl: UtensilsCrossed,
};

// care_event.icon → component
export const CareIconMap: Record<CareIcon, IconCmp> = {
  shieldcheck: ShieldCheck,
  syringe: Syringe,
  pill: Pill,
  star: Star,
};

// reminder.icon → component
export const ReminderIconMap: Record<ReminderIcon, IconCmp> = {
  shield: ShieldPlus,
  heart: Heart,
  calendar: Calendar,
};

import type { ComponentType } from 'react';
import Svg, { Ellipse, Path } from 'react-native-svg';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import {
  Bell,
  Brain,
  Calendar,
  CalendarPlus,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Ellipsis,
  FileCheck,
  FileText,
  FolderOpen,
  GalleryHorizontalEnd,
  Heart,
  House,
  KeyRound,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageCircle,
  Paperclip,
  Phone,
  Plus,
  Scale,
  Send,
  Settings,
  ShieldCheck,
  ShieldPlus,
  SquarePen,
  Star,
  Stethoscope,
  Syringe,
  TestTubes,
  Pill,
  User,
  Users,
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

// Outline line-icons for the client dial (PagerTabBar), hand-authored — lucide
// components don't expose their raw path `d`, and DrawIcon strokes each path
// itself. `len` is the subpath's total length (getTotalLength on the 24×24
// path); it seeds the stroke-dash so the draw-on needs no per-frame measuring.
// Re-measure `len` if a `d` changes. `more` uses menu lines, not dots — filled
// dots have no stroke to draw.
export const TAB_ICON_PATHS: Record<string, { d: string; len: number }[]> = {
  messages: [{ d: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z', len: 63.5 }],
  appointments: [
    {
      d: 'M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 5 4.5Z',
      len: 63.5,
    },
    { d: 'M3.5 9.5h17', len: 17 },
    { d: 'M8 3v3', len: 3 },
    { d: 'M16 3v3', len: 3 },
  ],
  home: [
    { d: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z', len: 59.6 },
    { d: 'M9.5 21v-6h5v6', len: 17 },
  ],
  // Outline of the brand paw (same geometry as the filled Paw above): four toe
  // ellipses + the pad blob, each its own stroked subpath.
  pets: [
    { d: 'M5.9 9.6A1.7 2.3 -18 0 1 5.9 14.2A1.7 2.3 -18 0 1 5.9 9.6Z', len: 13 },
    { d: 'M9.8 6.3A1.7 2.5 -6 0 1 9.8 11.3A1.7 2.5 -6 0 1 9.8 6.3Z', len: 13.5 },
    { d: 'M14.2 6.3A1.7 2.5 6 0 1 14.2 11.3A1.7 2.5 6 0 1 14.2 6.3Z', len: 13.5 },
    { d: 'M18.1 9.6A1.7 2.3 18 0 1 18.1 14.2A1.7 2.3 18 0 1 18.1 9.6Z', len: 13 },
    {
      d: 'M12 13.4c-2.6 0-4.7 2-4.7 4 0 1.4 1.2 2.1 2.5 2.1.9 0 1.4-.4 2.2-.4s1.3.4 2.2.4c1.3 0 2.5-.7 2.5-2.1 0-2-2.1-4-4.7-4Z',
      len: 25,
    },
  ],
  more: [
    { d: 'M4 7h16', len: 16 },
    { d: 'M4 12h16', len: 16 },
    { d: 'M4 17h16', len: 16 },
  ],
};

const AnimatedPath = Animated.createAnimatedComponent(Path);

// One stroked subpath that draws itself in as `draw` goes 0→1 (offset len→0).
function DrawPath({
  d,
  len,
  color,
  strokeWidth,
  draw,
}: {
  d: string;
  len: number;
  color: string;
  strokeWidth: number;
  draw: SharedValue<number>;
}) {
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: (1 - draw.value) * len }));
  return (
    <AnimatedPath
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={len}
      animatedProps={animatedProps}
    />
  );
}

// Line-icon that self-draws on focus. At rest pass draw=1 (fully drawn); reset to
// 0 and animate to 1 to replay the draw. Subpaths draw together (proportional to
// their own length), so multi-stroke icons finish in sync.
export function DrawIcon({
  tab,
  size,
  color,
  // 1.7 keeps the loopy paw's holes open at small sizes; simple icons look the same.
  strokeWidth = 1.7,
  draw,
}: {
  tab: string;
  size: number;
  color: string;
  strokeWidth?: number;
  draw: SharedValue<number>;
}) {
  const paths = TAB_ICON_PATHS[tab] ?? [];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {paths.map((p, i) => (
        <DrawPath key={i} d={p.d} len={p.len} color={color} strokeWidth={strokeWidth} draw={draw} />
      ))}
    </Svg>
  );
}

export {
  Bell,
  Calendar,
  CalendarPlus,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Ellipsis,
  FileCheck,
  FileText,
  FolderOpen,
  GalleryHorizontalEnd,
  Heart,
  House,
  KeyRound,
  LayoutGrid,
  LogOut,
  MapPin,
  MessageCircle,
  Paperclip,
  Phone,
  Plus,
  Scale,
  Send,
  Settings,
  ShieldCheck,
  ShieldPlus,
  SquarePen,
  Star,
  Stethoscope,
  Syringe,
  TestTubes,
  User,
  Users,
  X,
};

type IconCmp = ComponentType<IconProps>;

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

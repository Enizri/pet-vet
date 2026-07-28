import { router } from 'expo-router';
import type { ComponentType } from 'react';
import { Alert } from 'react-native';
import { t } from '@/lib/i18n';
import {
  CalendarPlus,
  ClipboardList,
  Clock,
  FolderOpen,
  MessageCircle,
  Settings,
  SquarePen,
  Stethoscope,
  User,
  Users,
  type IconProps,
} from '@/lib/icons';
import type { Role } from '@/lib/types';

// Everything a clinic can do, in one list — the "All operations" tab renders it
// grouped, the vet dashboard renders the first few as shortcuts. One source, so
// the two can't drift.
//
// A function, not a const: labels come from t(), and a module-level t() runs
// before loadLang() sets the language — the same trap ui/TabBar documents.

export type VetOp = {
  key: string;
  Icon: ComponentType<IconProps>;
  label: string;
  // Shown dimmed with a "soon" badge; tapping says so rather than doing nothing.
  soon?: boolean;
  // Worth a dashboard shortcut — i.e. somewhere the tab bar can't already reach.
  quick?: boolean;
  onPress: () => void;
};
export type VetOpSection = { title: string; items: VetOp[] };

const soon = (label: string) => () => Alert.alert(label, t('vet.soonBody'));

export function vetOperations(role: Role | null): VetOpSection[] {
  return [
    {
      title: t('vet.opsVisits'),
      items: [
        {
          key: 'today',
          Icon: ClipboardList,
          label: t('vet.opTodayVisits'),
          onPress: () => router.navigate('/(vet)/dashboard'),
        },
        {
          key: 'schedule',
          Icon: Clock,
          label: t('vet.opSchedule'),
          onPress: () => router.navigate('/(vet)/schedule'),
        },
        // Booking on a client's behalf needs an RPC that takes an owner_id —
        // book_appointment defaults it to auth.uid(), so a vet would book
        // themselves. Until that migration exists this tile only explains itself.
        {
          key: 'new-visit',
          Icon: CalendarPlus,
          label: t('vet.opNewVisit'),
          soon: true,
          onPress: soon(t('vet.opNewVisit')),
        },
      ],
    },
    {
      title: t('vet.opsClients'),
      items: [
        {
          key: 'clients',
          Icon: User,
          label: t('vet.viewClients'),
          onPress: () => router.navigate('/(vet)/clients'),
        },
        {
          key: 'message',
          Icon: MessageCircle,
          label: t('vet.opMessageClient'),
          soon: true,
          onPress: soon(t('vet.opMessageClient')),
        },
        {
          key: 'records',
          Icon: FolderOpen,
          label: t('vet.opRecords'),
          soon: true,
          onPress: soon(t('vet.opRecords')),
        },
      ],
    },
    {
      title: t('vet.opsClinic'),
      items: [
        {
          key: 'services',
          Icon: Stethoscope,
          label: t('vet.manageServices'),
          quick: true,
          onPress: () => router.push('/services'),
        },
        { key: 'hours', Icon: Clock, label: t('vet.workingHours'), quick: true, onPress: () => router.push('/hours') },
        ...(role === 'manager'
          ? [{ key: 'team', Icon: Users, label: t('team.title'), quick: true, onPress: () => router.push('/team') }]
          : []),
      ],
    },
    {
      title: t('vet.opsAccount'),
      items: [
        {
          key: 'details',
          Icon: SquarePen,
          label: t('more.tileDetails'),
          quick: true,
          onPress: () => router.push('/account/details'),
        },
        {
          key: 'help',
          Icon: Settings,
          label: t('settings.helpSupport'),
          onPress: () =>
            Alert.alert(t('settings.helpSupport'), t('settings.helpSupportBody', { email: 'care@preferredpaws.com' })),
        },
      ],
    },
  ];
}

// The dashboard's shortcut row. Deliberately not "the first few": the tabs are
// already one tap away, so a shortcut to one of them is a wasted slot.
export function vetShortcuts(role: Role | null): VetOp[] {
  return vetOperations(role)
    .flatMap((s) => s.items)
    .filter((op) => op.quick && !op.soon);
}

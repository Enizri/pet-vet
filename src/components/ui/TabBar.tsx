import type { ComponentType } from 'react';
import { I18nManager } from 'react-native';
import { Calendar, Ellipsis, House, MessageCircle, Paw, Plus, User, type IconProps } from '@/lib/icons';
import { t } from '@/lib/i18n';

// The tab definitions for both roles. The bar that paints them is
// ui/PagerTabBar — this file is data only.
// `emphasis: 'filled'` paints the icon in a filled accent circle that rotates a
// quarter turn while focused — the vet's "All operations" entry. Client tabs
// never set it, so their bar is unchanged by construction.
export type Tab = { name: string; label: string; Icon: ComponentType<IconProps>; emphasis?: 'filled' };

// `label` is a getter so t() re-evaluates at render time. An eager t() here would
// run at module load — before loadLang() sets the active language — freezing every
// tab to English.
// home sits in the middle so the dial rests centered on it
export const CLIENT_TABS: Tab[] = [
  {
    name: 'messages',
    get label() {
      return t('ui.tabMessages');
    },
    Icon: MessageCircle,
  },
  {
    name: 'appointments',
    get label() {
      return t('ui.tabAppointments');
    },
    Icon: Calendar,
  },
  {
    name: 'home',
    get label() {
      return t('ui.tabHome');
    },
    Icon: House,
  },
  {
    name: 'pets',
    get label() {
      return t('ui.tabPets');
    },
    Icon: Paw,
  },
  {
    name: 'more',
    get label() {
      return t('more.title');
    },
    Icon: Ellipsis,
  },
];

// Reading order for the dial + its page strip. Both are physical-LTR (orbs
// positioned in pixels, page i at i * width), so mirroring only the dial made it
// scrub *against* the page swipe in RTL. Mirror the order instead: in Hebrew the
// tabs run right→left and every index downstream stays physical.
export const CLIENT_TABS_ORDERED: Tab[] = I18nManager.isRTL ? [...CLIENT_TABS].reverse() : CLIENT_TABS;

// 'account', not 'more' — and 'dashboard', not 'home': route groups are silent
// URL segments, so a (vet)/more or (vet)/home would share its path with the
// client tab of the same name and make that URL ambiguous.
export const VET_TABS: Tab[] = [
  {
    name: 'dashboard',
    get label() {
      return t('ui.tabHome');
    },
    Icon: House,
  },
  {
    name: 'schedule',
    get label() {
      return t('ui.tabSchedule');
    },
    Icon: Calendar,
  },
  // Dead centre of the five, so the reversal below leaves it centred in RTL too.
  {
    name: 'operations',
    get label() {
      return t('vet.allOps');
    },
    Icon: Plus,
    emphasis: 'filled',
  },
  {
    name: 'clients',
    get label() {
      return t('ui.tabClients');
    },
    Icon: User,
  },
  {
    name: 'account',
    get label() {
      return t('account.title');
    },
    Icon: Ellipsis,
  },
];

// Same mirroring as CLIENT_TABS_ORDERED — the bar is physically LTR, so RTL
// flips the order rather than the layout.
export const VET_TABS_ORDERED: Tab[] = I18nManager.isRTL ? [...VET_TABS].reverse() : VET_TABS;

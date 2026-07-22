import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentType } from 'react';
import { I18nManager, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Ellipsis, House, MessageCircle, Paw, User, type IconProps } from '@/lib/icons';
import { t } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';

export type Tab = { name: string; label: string; Icon: ComponentType<IconProps> };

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

// 'account', not 'more': route groups are silent URL segments, so a (vet)/more
// would share the /more path with the client tab and make that URL ambiguous.
export const VET_TABS: Tab[] = [
  {
    name: 'schedule',
    get label() {
      return t('ui.tabSchedule');
    },
    Icon: Calendar,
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

export function TabBar({ state, navigation, tabs = CLIENT_TABS }: BottomTabBarProps & { tabs?: Tab[] }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.forest,
        paddingTop: 13,
        paddingHorizontal: 12,
        paddingBottom: Math.max(insets.bottom, 12),
        shadowColor: '#14120C',
        shadowOpacity: 0.3,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: -6 },
        elevation: 12,
      }}
    >
      {state.routes.map((route, index) => {
        const tab = tabs.find((t) => t.name === route.name);
        if (!tab) return null;
        const focused = state.index === index;
        const color = focused ? colors.cream : 'rgba(241,236,222,0.5)';
        const Icon = tab.Icon;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };

        return (
          <Pressable key={route.key} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 5, paddingTop: 2 }}>
            <Icon size={22} color={color} strokeWidth={1.7} />
            <Text style={{ fontFamily: fonts.sansMed, fontSize: 10, color, letterSpacing: 0.2 }}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

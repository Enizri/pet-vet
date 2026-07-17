import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentType } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Ellipsis, House, MessageCircle, Paw, User, type IconProps } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

export type Tab = { name: string; label: string; Icon: ComponentType<IconProps> };

export const CLIENT_TABS: Tab[] = [
  { name: 'home', label: 'Home', Icon: House },
  { name: 'pets', label: 'My Pets', Icon: Paw },
  { name: 'appointments', label: 'Appointments', Icon: Calendar },
  { name: 'messages', label: 'Messages', Icon: MessageCircle },
  { name: 'more', label: 'More', Icon: Ellipsis },
];

// 'account', not 'more': route groups are silent URL segments, so a (vet)/more
// would share the /more path with the client tab and make that URL ambiguous.
export const VET_TABS: Tab[] = [
  { name: 'schedule', label: 'Schedule', Icon: Calendar },
  { name: 'clients', label: 'Clients', Icon: User },
  { name: 'account', label: 'Account', Icon: Ellipsis },
];

export function TabBar({ state, navigation, tabs = CLIENT_TABS }: BottomTabBarProps & { tabs?: Tab[] }) {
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

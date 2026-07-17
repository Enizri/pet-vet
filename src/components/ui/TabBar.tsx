import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentType } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CountBadge } from '@/components/ui/CountBadge';
import { type IconProps } from '@/lib/icons';
import { useResponsive } from '@/lib/responsive';
import { colors, fonts } from '@/lib/theme';
import { useUnread } from '@/lib/unread';

export type TabDef = { name: string; label: string; Icon: ComponentType<IconProps> };

// Phone bottom tab bar. On desktop web the persistent root SideNav handles
// navigation, so this renders nothing there.
export function TabBar({ state, navigation, tabs }: BottomTabBarProps & { tabs: TabDef[] }) {
  const { isDesktop } = useResponsive();
  const { total: unread } = useUnread();
  const insets = useSafeAreaInsets();

  if (isDesktop) return null;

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
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };
        return (
          <Pressable key={route.key} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 5, paddingTop: 2 }}>
            <View>
              <Icon size={22} color={color} strokeWidth={1.7} />
              {tab.name === 'messages' && unread > 0 ? (
                <View style={{ position: 'absolute', top: -6, right: -10 }}>
                  <CountBadge count={unread} size={16} />
                </View>
              ) : null}
            </View>
            <Text style={{ fontFamily: fonts.sansMed, fontSize: 10, color, letterSpacing: 0.2 }}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

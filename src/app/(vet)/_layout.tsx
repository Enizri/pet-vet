import { Redirect } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { PagerTabBar } from '@/components/ui/PagerTabBar';
import { VET_TABS_ORDERED } from '@/components/ui/TabBar';
import { expandTabBar, TabBarVisibilityProvider } from '@/components/ui/TabBarVisibility';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { colors } from '@/lib/theme';
import { isVetSide } from '@/lib/types';

// The client's bar takes a display index; expo-router's Tabs speaks route
// names. Navigate by name so the RTL-reversed display order stays decoupled
// from the (fixed) route order.
function VetTabBar({ state, navigation, collapsed }: BottomTabBarProps & { collapsed: SharedValue<number> }) {
  const current = state.routes[state.index]?.name;
  const selected = VET_TABS_ORDERED.findIndex((tab) => tab.name === current);
  // Where the minus goes back to. Operations is an overlay in spirit — it just
  // happens to be a route, so the bar can stay put and the plus can flip.
  const back = useRef('dashboard');
  useEffect(() => {
    if (current && current !== 'operations') back.current = current;
  }, [current]);
  return (
    <PagerTabBar
      tabs={VET_TABS_ORDERED}
      selected={selected}
      onTabPress={(i) => {
        // Each screen tracks its own scroll direction, so a tab arrived at from
        // a scrolled-down one would otherwise open with no bar.
        expandTabBar(collapsed);
        const name = VET_TABS_ORDERED[i].name;
        navigation.navigate(name === 'operations' && current === 'operations' ? back.current : name);
      }}
    />
  );
}

export default function VetLayout() {
  useLang(); // re-render tab bar labels when language changes
  const { session, role } = useAuth();
  // Owned here, not in the bar, so a tab change can open it back up.
  const collapsed = useSharedValue(0);

  if (!session) return <Redirect href="/(auth)/login" />;
  // A manager lives here too — same tabs, plus Team in the operations hub.
  if (role && !isVetSide(role)) return <Redirect href="/(tabs)/home" />;
  // Role still loading — render nothing rather than flash a tab bar the user may
  // not be entitled to.
  if (!role) return null;

  // ponytail: plain Tabs, not the client's page-strip pager. That exists for
  // five tabs that must stay mounted (pet reels mid-decode, a chat draft) under
  // one unbroken wash; three stateless lists don't need it. The look is the
  // same either way — same bar, same palette, same auto-hide.
  return (
    <TabBarVisibilityProvider value={collapsed}>
      <Tabs
        tabBar={(props) => <VetTabBar {...props} collapsed={collapsed} />}
        // Same reason as the client tabs — see ISSUE 003 there.
        screenOptions={{
          headerShown: false,
          animation: 'none' as const,
          // Same fill as the root stack now that both roles share a palette, so
          // this can't flash — kept explicit so a future palette split doesn't
          // silently regress it.
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        <Tabs.Screen name="dashboard" />
        <Tabs.Screen name="schedule" />
        <Tabs.Screen name="operations" />
        <Tabs.Screen name="clients" />
        <Tabs.Screen name="account" />
      </Tabs>
    </TabBarVisibilityProvider>
  );
}

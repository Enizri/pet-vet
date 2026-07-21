import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { TabBar, VET_TABS } from '@/components/ui/TabBar';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';

export default function VetLayout() {
  useLang(); // re-render tab bar labels when language changes
  const { session, role } = useAuth();

  if (!session) return <Redirect href="/(auth)/login" />;
  if (role && role !== 'vet') return <Redirect href="/(tabs)/home" />;
  // Role still loading — render nothing rather than flash a tab bar the user may
  // not be entitled to.
  if (!role) return null;

  // ponytail: no fling-to-navigate here (the client tabs have it) — three tabs,
  // and the gesture isn't what makes this side work. Lift it from (tabs) if a
  // vet asks.
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} tabs={VET_TABS} />}
      // Same reason as the client tabs — see ISSUE 003 there.
      screenOptions={{ headerShown: false, animation: 'none' as const }}
    >
      <Tabs.Screen name="schedule" />
      <Tabs.Screen name="clients" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}

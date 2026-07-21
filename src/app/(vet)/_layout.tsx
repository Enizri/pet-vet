import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { TabBar, VET_TABS } from '@/components/ui/TabBar';
import { useAuth } from '@/lib/auth';
import { useLang } from '@/lib/i18n';
import { ThemeProvider, vetTheme } from '@/lib/theme';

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
    <ThemeProvider value={vetTheme}>
      <Tabs
        tabBar={(props) => <TabBar {...props} tabs={VET_TABS} />}
        // Same reason as the client tabs — see ISSUE 003 there.
        screenOptions={{
          headerShown: false,
          animation: 'none' as const,
          // Root stack contentStyle is the client bg — repaint so vet never
          // flashes it between tabs.
          sceneStyle: { backgroundColor: vetTheme.colors.bg },
        }}
      >
        <Tabs.Screen name="schedule" />
        <Tabs.Screen name="clients" />
        <Tabs.Screen name="account" />
      </Tabs>
    </ThemeProvider>
  );
}

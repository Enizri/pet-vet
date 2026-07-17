import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Loading } from '@/components/ui/Loading';
import { TabBar } from '@/components/ui/TabBar';
import { useAuth } from '@/lib/auth';
import { VET_NAV } from '@/lib/nav';

export default function VetLayout() {
  const { session, role, profile } = useAuth();

  if (!session) return <Redirect href="/(auth)/login" />;
  if (!profile) return <Loading />;
  if (role === 'client') return <Redirect href="/(client)/book" />;

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} tabs={VET_NAV} />}
      screenOptions={{ headerShown: false, animation: 'none' as const }}
    >
      <Tabs.Screen name="appointments" />
      <Tabs.Screen name="schedule" />
      <Tabs.Screen name="messages" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}

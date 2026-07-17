import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Loading } from '@/components/ui/Loading';
import { TabBar } from '@/components/ui/TabBar';
import { useAuth } from '@/lib/auth';
import { CLIENT_NAV } from '@/lib/nav';

export default function ClientLayout() {
  const { session, role, profile } = useAuth();

  if (!session) return <Redirect href="/(auth)/login" />;
  if (!profile) return <Loading />;
  if (role === 'vet') return <Redirect href="/(vet)/appointments" />;

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} tabs={CLIENT_NAV} />}
      screenOptions={{ headerShown: false, animation: 'none' as const }}
    >
      <Tabs.Screen name="book" />
      <Tabs.Screen name="visits" />
      <Tabs.Screen name="messages" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}

import { Redirect } from 'expo-router';
import { Loading } from '@/components/ui/Loading';
import { useAuth } from '@/lib/auth';

export default function Index() {
  const { session, role } = useAuth();
  if (!session) return <Redirect href="/(auth)/welcome" />;
  // Role decides which app you land in, so wait for it — redirecting on a guess
  // would bounce a vet through the client tabs.
  if (!role) return <Loading />;
  return <Redirect href={role === 'vet' ? '/(vet)/schedule' : '/(tabs)/home'} />;
}

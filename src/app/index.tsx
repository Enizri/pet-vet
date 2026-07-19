import { Redirect } from 'expo-router';
import { Loading } from '@/components/ui/Loading';
import { useAuth } from '@/lib/auth';

// Entry gate: no session → auth; otherwise wait for the profile (role), then
// route. A client with no vet yet must pick one first (the code gate).
export default function Index() {
  const { session, role, profile } = useAuth();

  if (!session) return <Redirect href="/(auth)/login" />;
  // Session exists but the profile (role) hasn't loaded yet.
  if (!profile) return <Loading />;
  if (role === 'client' && !profile.selected_vet_id) return <Redirect href="/(auth)/vet-code" />;
  return <Redirect href={role === 'vet' ? '/(vet)/appointments' : '/(client)/book'} />;
}

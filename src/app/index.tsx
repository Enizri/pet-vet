import { Redirect } from 'expo-router';
import { Loading } from '@/components/ui/Loading';
import { useAuth } from '@/lib/auth';
import { useVetSelection } from '@/lib/vetSelection';

// Entry gate: first open → vet code; no session → auth; otherwise wait for
// the profile (which carries the role) and route to the client or vet app.
export default function Index() {
  const { session, role, profile } = useAuth();
  const { vetGateComplete } = useVetSelection();

  if (!vetGateComplete) return <Redirect href="/(auth)/vet-code" />;
  if (!session) return <Redirect href="/(auth)/login" />;
  // Session exists but the profile (role) hasn't loaded yet.
  if (!profile) return <Loading />;
  return <Redirect href={role === 'vet' ? '/(vet)/appointments' : '/(client)/book'} />;
}

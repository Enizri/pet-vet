import { Redirect, Stack, usePathname } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { useVetSelection } from '@/lib/vetSelection';

export default function AuthLayout() {
  const { session } = useAuth();
  const { vetGateComplete } = useVetSelection();
  const pathname = usePathname();
  if (session && vetGateComplete) return <Redirect href="/" />;
  if (!vetGateComplete && pathname !== '/vet-code') return <Redirect href="/(auth)/vet-code" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}

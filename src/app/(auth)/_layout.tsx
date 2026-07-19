import { Redirect, Stack, usePathname } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

export default function AuthLayout() {
  const { session, role, profile } = useAuth();
  const pathname = usePathname();

  // A signed-in client with no vet yet is sent to the code gate (which lives in
  // this group); everyone else who's signed in belongs in the app.
  const needsVet = role === 'client' && !!profile && !profile.selected_vet_id;
  if (session && !needsVet) return <Redirect href="/" />;
  if (session && needsVet && pathname !== '/vet-code') return <Redirect href="/(auth)/vet-code" />;

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}

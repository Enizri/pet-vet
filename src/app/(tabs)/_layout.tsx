import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

export default function TabsLayout() {
  const { session, role } = useAuth();

  if (!session) return <Redirect href="/(auth)/login" />;
  if (role === 'vet') return <Redirect href="/(vet)/schedule" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        // Same back-swipe + slide as the root stack (nested stacks don't inherit).
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
        animation: 'slide_from_right',
      }}
    />
  );
}

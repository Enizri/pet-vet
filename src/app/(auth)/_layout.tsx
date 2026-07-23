import { Redirect } from 'expo-router';
import { Stack as JsStack } from 'expo-router/js-stack';
import { useWindowDimensions } from 'react-native';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

export default function AuthLayout() {
  const { session } = useAuth();
  const { width } = useWindowDimensions();
  // Bounce through index rather than straight to the tabs — it owns the
  // client-vs-vet decision and needs the role to resolve first.
  if (session) return <Redirect href="/" />;
  // Same finger-tracking back swipe as the root stack (nested stacks don't inherit).
  return (
    <JsStack
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: colors.bg },
        gestureEnabled: true,
        gestureResponseDistance: width,
        animation: 'slide_from_right',
      }}
    />
  );
}

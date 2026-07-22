import {
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
} from '@expo-google-fonts/cormorant-garamond';
import { Heebo_400Regular, Heebo_500Medium, Heebo_600SemiBold, Heebo_700Bold } from '@expo-google-fonts/heebo';
import { Mulish_400Regular, Mulish_600SemiBold, Mulish_700Bold } from '@expo-google-fonts/mulish';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/lib/auth';
import { LanguageProvider, loadLang, useLang, type Lang } from '@/lib/i18n';
import { colors } from '@/lib/theme';
import { useInviteCapture } from '@/lib/useInviteCapture';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  // Subscribe so the whole Stack re-renders when language changes — every t()
  // call (tab labels, headers, body copy) picks up the new catalog without
  // sprinkling useLang() into each screen.
  useLang();
  const { initializing } = useAuth();
  // Capture a vet-invite code from the launch URL / QR before any screen mounts.
  useInviteCapture();

  useEffect(() => {
    if (!initializing) SplashScreen.hideAsync();
  }, [initializing]);

  if (initializing) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(vet)" />
      <Stack.Screen name="pet/[id]" options={{ presentation: 'card' }} />
      <Stack.Screen name="book/vet" options={{ presentation: 'card' }} />
      <Stack.Screen name="book/service" options={{ presentation: 'card' }} />
      <Stack.Screen name="book/date" options={{ presentation: 'card' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    CormorantGaramond_500Medium,
    CormorantGaramond_500Medium_Italic,
    CormorantGaramond_600SemiBold,
    Mulish_400Regular,
    Mulish_600SemiBold,
    Mulish_700Bold,
    Heebo_400Regular,
    Heebo_500Medium,
    Heebo_600SemiBold,
    Heebo_700Bold,
  });

  // Seed the active language (and native RTL flag) from storage before the tree
  // mounts, so the first render is already in the right language and direction.
  const [lang, setLang] = useState<Lang | null>(null);
  useEffect(() => {
    loadLang().then(setLang);
  }, []);

  if (!fontsLoaded || lang === null) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <LanguageProvider initial={lang}>
          <AuthProvider>
            <StatusBar style="dark" />
            <RootNavigator />
          </AuthProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

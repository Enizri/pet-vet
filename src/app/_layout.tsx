import {
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
} from '@expo-google-fonts/cormorant-garamond';
import { Mulish_400Regular, Mulish_600SemiBold, Mulish_700Bold } from '@expo-google-fonts/mulish';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DialogHost } from '@/components/ui/DialogHost';
import { SideNav } from '@/components/ui/SideNav';
import { AuthProvider, useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import { UnreadProvider } from '@/lib/unread';
import { useVetSelection, VetSelectionProvider } from '@/lib/vetSelection';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { initializing: authInitializing } = useAuth();
  const { initializing: vetInitializing } = useVetSelection();
  const initializing = authInitializing || vetInitializing;

  useEffect(() => {
    if (!initializing) SplashScreen.hideAsync();
  }, [initializing]);

  if (initializing) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(client)" />
      <Stack.Screen name="(vet)" />
      <Stack.Screen name="pet/[id]" options={{ presentation: 'card' }} />
      <Stack.Screen name="appointment/[id]" options={{ presentation: 'card' }} />
      <Stack.Screen name="chat/[peerId]" options={{ presentation: 'card' }} />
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
  });

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <VetSelectionProvider>
          <AuthProvider>
            <UnreadProvider>
              <StatusBar style="dark" />
              {/* Row so the desktop sidebar sits beside every screen (it renders null
                  on phones / when signed out, leaving content full-width). */}
              <View style={{ flex: 1, flexDirection: 'row' }}>
                <SideNav />
                <View style={{ flex: 1 }}>
                  <RootNavigator />
                </View>
              </View>
              <DialogHost />
            </UnreadProvider>
          </AuthProvider>
        </VetSelectionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

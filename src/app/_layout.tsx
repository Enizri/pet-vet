import {
  CormorantGaramond_500Medium,
  CormorantGaramond_500Medium_Italic,
  CormorantGaramond_600SemiBold,
} from '@expo-google-fonts/cormorant-garamond';
import { Heebo_400Regular, Heebo_500Medium, Heebo_600SemiBold, Heebo_700Bold } from '@expo-google-fonts/heebo';
import { Mulish_400Regular, Mulish_600SemiBold, Mulish_700Bold } from '@expo-google-fonts/mulish';
import { useFonts } from 'expo-font';
import { Stack as JsStack } from 'expo-router/js-stack';
import type { StackCardInterpolationProps, StackNavigationOptions } from 'expo-router/build/react-navigation/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Easing, LogBox, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PhotoMorphLayer } from '@/components/ui/PhotoMorph';
import { AuthProvider, useAuth } from '@/lib/auth';
import { LanguageProvider, loadLang, useLang, type Lang } from '@/lib/i18n';
import { colors } from '@/lib/theme';
import { useInviteCapture } from '@/lib/useInviteCapture';

SplashScreen.preventAutoHideAsync();

// expo-router's bundled JS stack still uses InteractionManager (deprecated in
// RN 0.82) for its swipe-back card — upstream fix pending, warning is noise.
LogBox.ignoreLogs(['InteractionManager has been deprecated']);

// `presentation: 'modal'` brings the vertical dismiss gesture and the parent's
// scale-back with it; the animation name has to be set too, or the stack-wide
// slide_from_right below wins and the sheet arrives sideways.
const SHEET = { presentation: 'modal', animation: 'slide_from_bottom' } as const;

// The pet profile opens Airbnb-style: the tapped card's photo morphs up into
// the profile hero on the PhotoMorphLayer floating above the navigator — the
// growing image IS the transition. The route itself stays invisible until the
// sheet has all but covered the screen (fading it in any earlier
// double-exposes the hero photo around the growing sheet, over the deck),
// then pops in underneath for the sheet's dissolve to reveal. Linear open
// progress over the sheet's own 620ms, so the reveal window is
// wall-clock-aligned with the grow; close is a quick plain fade. Card styles
// ride the native Animated driver, so only transform/opacity are allowed
// here. An explicit cardStyleInterpolator beats the stack-wide `animation`
// shorthand, so this fully replaces slide_from_right for the profile.
const EXPAND: StackNavigationOptions = {
  transitionSpec: {
    open: { animation: 'timing', config: { duration: 620, easing: Easing.linear } },
    close: { animation: 'timing', config: { duration: 300, easing: Easing.out(Easing.cubic) } },
  },
  cardStyleInterpolator: ({ current }: StackCardInterpolationProps) => ({
    cardStyle: {
      // By 70% of the open the sheet is ~96% grown — the page fades in behind
      // slivers, not around a half-grown card.
      opacity: current.progress.interpolate({ inputRange: [0, 0.7, 0.98, 1], outputRange: [0, 0, 1, 1] }),
    },
  }),
};

function RootNavigator() {
  // Subscribe so the whole Stack re-renders when language changes — every t()
  // call (tab labels, headers, body copy) picks up the new catalog without
  // sprinkling useLang() into each screen.
  useLang();
  const { width } = useWindowDimensions();
  const { initializing } = useAuth();
  // Capture a vet-invite code from the launch URL / QR before any screen mounts.
  useInviteCapture();

  useEffect(() => {
    if (!initializing) SplashScreen.hideAsync();
  }, [initializing]);

  if (initializing) return null;

  return (
    <JsStack
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: colors.bg },
        // JS stack (expo-router's fork — plain @react-navigation imports are
        // banned since SDK 56): its back swipe follows the finger on Android
        // too, so pushed screens drag back interactively instead of snapping.
        // Response distance = full width → swipe from anywhere, not just the
        // edge. The screen you land back on is left exactly as it was — see
        // Reveal, which no longer replays on stack focus.
        gestureEnabled: true,
        gestureResponseDistance: width,
        animation: 'slide_from_right',
      }}
    >
      <JsStack.Screen name="index" />
      <JsStack.Screen name="(auth)" />
      <JsStack.Screen name="(tabs)" />
      <JsStack.Screen name="(vet)" />
      <JsStack.Screen name="pet/new" />
      {/* Manager-only, reached from the vet account screen. A root route, not a
          fourth (vet) tab — see team.tsx. */}
      <JsStack.Screen name="team" />
      {/* The vet's own menu + hours editors, reached from the vet home tab.
          Root routes for the same reason as team. */}
      <JsStack.Screen name="services" />
      <JsStack.Screen name="hours" />
      {/* The clients tab drills down here: a town's households, then one
          client's file. Root routes for the same reason as team — and
          `[ownerId]`, not `[id]`, which pet/[id] already owns (see
          records/[petId]). Destinations, so they push sideways. */}
      <JsStack.Screen name="clients/[city]" />
      <JsStack.Screen name="client/[ownerId]" />
      {/* Every route into the profile — Home's hero and circles, the Pets tab,
          deep links — opens with the centre-bloom above. */}
      <JsStack.Screen name="pet/[id]/index" options={EXPAND} />
      <JsStack.Screen name="pet/[id]/edit" />
      {/* Secondary panels, not destinations: they rise as a sheet over the
          screen that opened it, which stays visible scaled back behind a dim,
          and drag down to dismiss. Airbnb's "Price details" / "About this
          space" (Mobbin: Airbnb — Listing detail) present exactly this way,
          while a listing itself pushes sideways like the screens above. */}
      <JsStack.Screen name="records/[petId]" options={SHEET} />
      <JsStack.Screen name="account/[panel]" options={SHEET} />
      <JsStack.Screen name="book/vet" />
      <JsStack.Screen name="book/service" />
      <JsStack.Screen name="book/date" />
    </JsStack>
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
            {/* Shared-element stand-in for the pet-card → profile open. */}
            <PhotoMorphLayer />
          </AuthProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

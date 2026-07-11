import { Redirect, useRouter, useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useRef } from 'react';
import { View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { TabBar } from '@/components/ui/TabBar';
import { useAuth } from '@/lib/auth';

const ORDER = ['home', 'pets', 'appointments', 'messages', 'more'];

export default function TabsLayout() {
  const { session } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const lastNav = useRef(0);
  if (!session) return <Redirect href="/(auth)/login" />;

  const go = (dir: number) => {
    // ponytail: 350ms debounce is the cheap stand-in for reading real
    // navigator transition state — blocks double-navigation mid-slide.
    if (Date.now() - lastNav.current < 350) return;
    const current = ORDER.indexOf(segments[segments.length - 1] as string);
    if (current === -1) return;
    const next = current + dir;
    if (next >= 0 && next < ORDER.length) {
      lastNav.current = Date.now();
      router.navigate(`/${ORDER[next]}` as any);
    }
  };

  // Fling-to-navigate. Horizontal-only so vertical scroll is untouched.
  const fling = Gesture.Race(
    Gesture.Fling().direction(Directions.LEFT).runOnJS(true).onEnd(() => go(1)),
    Gesture.Fling().direction(Directions.RIGHT).runOnJS(true).onEnd(() => go(-1)),
  );

  return (
    <GestureDetector gesture={fling}>
      <View collapsable={false} style={{ flex: 1 }}>
        <Tabs
          tabBar={(props) => <TabBar {...props} />}
          // ISSUE 003: any animation preset styles scenes off a per-route progress
          // value that interrupted transitions park at ±1 — stock 'shift' fades,
          // so a parked focused scene renders at opacity 0 (blank tab). 'none' is
          // the only interpolator-free mode; instant swap matches native tab bars.
          screenOptions={{ headerShown: false, animation: 'none' as const }}>
          <Tabs.Screen name="home" />
          <Tabs.Screen name="pets" />
          <Tabs.Screen name="appointments" />
          <Tabs.Screen name="messages" />
          <Tabs.Screen name="more" />
        </Tabs>
      </View>
    </GestureDetector>
  );
}

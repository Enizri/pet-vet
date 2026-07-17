import { Redirect, useRouter, useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { TabBar } from '@/components/ui/TabBar';
import { useAuth } from '@/lib/auth';

const ORDER = ['home', 'pets', 'appointments', 'messages', 'more'];

// Module-level debounce state: a 350ms stand-in for reading real navigator
// transition state, blocking double-navigation mid-slide. Lives outside the
// component (rather than a ref) so the render body never touches Date.now().
let lastNavAt = 0;

function nextTabIndex(current: number, dir: number, now = Date.now()): number | null {
  if (now - lastNavAt < 350) return null;
  const next = current + dir;
  if (next < 0 || next >= ORDER.length) return null;
  lastNavAt = now;
  return next;
}

export default function TabsLayout() {
  const { session, role } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  const go = (dir: number) => {
    const current = ORDER.indexOf(segments[segments.length - 1] as string);
    if (current === -1) return;
    const next = nextTabIndex(current, dir);
    if (next != null) router.navigate(`/${ORDER[next]}` as any);
  };

  if (!session) return <Redirect href="/(auth)/welcome" />;
  if (role === 'vet') return <Redirect href="/(vet)/schedule" />;

  // Fling-to-navigate. Horizontal-only so vertical scroll is untouched.
  const fling = Gesture.Race(
    Gesture.Fling()
      .direction(Directions.LEFT)
      .runOnJS(true)
      .onEnd(() => go(1)),
    Gesture.Fling()
      .direction(Directions.RIGHT)
      .runOnJS(true)
      .onEnd(() => go(-1)),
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
          screenOptions={{ headerShown: false, animation: 'none' as const }}
        >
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

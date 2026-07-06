import { Redirect, useRouter, useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useRef } from 'react';
import { Easing, useWindowDimensions, View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { TabBar } from '../../components/TabBar';
import { useAuth } from '../../lib/auth';

const ORDER = ['home', 'pets', 'appointments', 'messages', 'more'];

export default function TabsLayout() {
  const { session } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const width = useWindowDimensions().width;
  const lastNav = useRef(0);
  if (!session) return <Redirect href="/(auth)/login" />;

  // Full-width horizontal slide, native-driven (60fps). progress: -1 left, 0 active, 1 right.
  // Clamped so an interrupted transition can never park a scene off-screen.
  const slide = {
    animation: 'shift' as const,
    transitionSpec: {
      animation: 'timing' as const,
      config: { duration: 300, easing: Easing.out(Easing.cubic) },
    },
    sceneStyleInterpolator: ({ current: { progress } }: any) => ({
      sceneStyle: {
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: [-width, 0, width],
              extrapolate: 'clamp',
            }),
          },
        ],
      },
    }),
  };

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

  // Fling-to-navigate; triggers the same slide animation. Horizontal-only so vertical scroll is untouched.
  const fling = Gesture.Race(
    Gesture.Fling().direction(Directions.LEFT).runOnJS(true).onEnd(() => go(1)),
    Gesture.Fling().direction(Directions.RIGHT).runOnJS(true).onEnd(() => go(-1)),
  );

  return (
    <GestureDetector gesture={fling}>
      <View collapsable={false} style={{ flex: 1 }}>
        <Tabs
          tabBar={(props) => <TabBar {...props} />}
          screenOptions={{ headerShown: false, ...slide }}>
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

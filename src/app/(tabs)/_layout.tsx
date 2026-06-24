import { Redirect, useRouter, useSegments } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Dimensions, Easing, View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { TabBar } from '../../components/TabBar';
import { useAuth } from '../../lib/auth';

const ORDER = ['home', 'pets', 'appointments', 'messages', 'more'];
const WIDTH = Dimensions.get('window').width;

// Full-width horizontal slide, native-driven (60fps). progress: -1 left, 0 active, 1 right.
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
            outputRange: [-WIDTH, 0, WIDTH],
          }),
        },
      ],
    },
  }),
};

export default function TabsLayout() {
  const { session } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  if (!session) return <Redirect href="/(auth)/login" />;

  const current = ORDER.indexOf(segments[segments.length - 1] as string);
  const go = (dir: number) => {
    const next = current + dir;
    if (next >= 0 && next < ORDER.length) router.navigate(`/${ORDER[next]}` as any);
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

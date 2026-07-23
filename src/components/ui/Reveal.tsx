import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { PageActiveContext } from '@/lib/useLoad';

// Staggered entrance: the block fades in and slides up in `order` sequence.
// Replays every time the screen takes focus — pager page becoming active
// (PageActiveContext) or the navigator returning to this screen (isFocused,
// so popping back cascades again). Opacity+transform only — no layout shift.
export function Reveal({ order, children }: { order: number; children: ReactNode }) {
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const active = useContext(PageActiveContext) && focused;
  const v = useSharedValue(0);
  useEffect(() => {
    if (!active) {
      v.value = 0;
      return;
    }
    v.value = 0;
    v.value = withDelay(80 + order * 90, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [active, order, v]);
  const style = useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateY: (1 - v.value) * 18 }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

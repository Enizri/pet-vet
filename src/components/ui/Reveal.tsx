import { useContext, useEffect, type ReactNode } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { PageActiveContext } from '@/lib/useLoad';

// Staggered entrance: the block fades in and slides up in `order` sequence.
// Replays when the pager page becomes active, so switching tabs cascades.
//
// Deliberately PageActiveContext and not usePageVisible: a pushed stack screen
// blurs the page underneath, and gating on that meant the page snapped to
// invisible while it was still sliding out, then re-assembled itself card by
// card under the finger on the drag back. A page you left is still the page you
// come back to. Opacity+transform only — no layout shift.
export function Reveal({ order, children }: { order: number; children: ReactNode }) {
  const active = useContext(PageActiveContext);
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

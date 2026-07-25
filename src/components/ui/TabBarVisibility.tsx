import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

// Collapsing tab bar: 0 = the full five-orb dial, 1 = every orb folded into one
// plus button at the `more` position. Scrolling down collapses it, scrolling up
// or tapping the plus opens it back out. Every scrollable client screen feeds
// its offset to applyHideOnScroll; PagerTabBar reads the same shared value.
// Kept on the UI thread — a JS round-trip per scroll frame would stutter the
// very gesture driving it.
const TabBarCollapsedContext = createContext<SharedValue<number> | null>(null);

const EASE = { duration: 260, easing: Easing.out(Easing.cubic) };

// The value is created by the caller so the pager can also reset it — see
// expandTabBar, called when the page changes.
export function TabBarVisibilityProvider({ value, children }: { value: SharedValue<number>; children: ReactNode }) {
  return <TabBarCollapsedContext.Provider value={value}>{children}</TabBarCollapsedContext.Provider>;
}

// Open the dial regardless of scroll state. Each page tracks its own direction,
// so without this a tab switched to from a scrolled-down page would open still
// collapsed, with no scroll of its own to restore it.
export function expandTabBar(collapsed: SharedValue<number>) {
  collapsed.value = withTiming(0, EASE);
}

// null outside the client tabs (the vet stack has no dial) — consumers no-op.
export const useTabBarCollapsed = () => useContext(TabBarCollapsedContext);
// Scroll noise below this doesn't count as a direction — otherwise the dial
// flickers on the tiny jitter a finger makes while holding still. Low, because
// collapsing is cheap to undo: a flick up opens it again.
const DELTA = 3;
// Within this much of the top the dial always opens — the page has barely
// moved, so there's no content worth the extra room yet.
const TOP_ZONE = 8;

export type TabBarAutoHide = {
  collapsed: SharedValue<number> | null;
  lastY: SharedValue<number>;
  target: SharedValue<number>;
};

// Paired with applyHideOnScroll rather than returning a callback: the writes
// have to happen inside the caller's useAnimatedScrollHandler, which is where
// the compiler allows shared values to be mutated.
export function useTabBarAutoHide(): TabBarAutoHide {
  const collapsed = useTabBarCollapsed();
  const lastY = useSharedValue(0);
  const target = useSharedValue(0);
  // Stable identity: callers pass this as a scroll-handler dependency, and a
  // fresh object each render would re-register the handler every render.
  return useMemo(() => ({ collapsed, lastY, target }), [collapsed, lastY, target]);
}

export function applyHideOnScroll(s: TabBarAutoHide, y: number) {
  'worklet';
  if (!s.collapsed) return;
  const dy = y - s.lastY.value;
  s.lastY.value = y;
  const next = y <= TOP_ZONE ? 0 : dy > DELTA ? 1 : dy < -DELTA ? 0 : s.target.value;
  // Only on a flip: re-issuing withTiming every frame restarts the curve and
  // the dial never arrives.
  if (next !== s.target.value) {
    s.target.value = next;
    s.collapsed.value = withTiming(next, EASE);
  }
}

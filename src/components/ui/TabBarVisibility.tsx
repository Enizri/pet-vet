import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

// Auto-hiding tab bar: 0 = bar resting at the bottom edge, 1 = slid fully off
// screen. Scrolling down hides it, scrolling up brings it back. Every
// scrollable client screen feeds its offset to applyHideOnScroll; PagerTabBar
// reads the same shared value.
// Kept on the UI thread — a JS round-trip per scroll frame would stutter the
// very gesture driving it.
const TabBarCollapsedContext = createContext<SharedValue<number> | null>(null);

// Eased *start* as well as end: out-cubic leaves at full speed on frame one,
// which on the hide (fired mid-scroll, while the content is already moving)
// reads as the bar being yanked off rather than travelling.
// Same curve both ways, but coming back is a touch quicker than leaving — the
// bar is what you're reaching for when you scroll up, and waiting on it is worse
// than watching it go.
const HIDE_EASE = { duration: 440, easing: Easing.inOut(Easing.cubic) };
const SHOW_EASE = { duration: 360, easing: Easing.inOut(Easing.cubic) };

// The value is created by the caller so the pager can also reset it — see
// expandTabBar, called when the page changes.
export function TabBarVisibilityProvider({ value, children }: { value: SharedValue<number>; children: ReactNode }) {
  return <TabBarCollapsedContext.Provider value={value}>{children}</TabBarCollapsedContext.Provider>;
}

// Show the bar regardless of scroll state. Each page tracks its own direction,
// so without this a tab switched to from a scrolled-down page would open with
// the bar still hidden, and no scroll of its own to restore it.
export function expandTabBar(collapsed: SharedValue<number>) {
  collapsed.value = withTiming(0, SHOW_EASE);
}

// null outside the client tabs (the vet stack has no auto-hide) — consumers no-op.
export const useTabBarCollapsed = () => useContext(TabBarCollapsedContext);
// Scroll noise below this doesn't count as a direction — otherwise the bar
// flickers on the tiny jitter a finger makes while holding still. Low, because
// collapsing is cheap to undo: a flick up opens it again.
const DELTA = 3;
// Within this much of the top the bar always shows — the page has barely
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
    s.collapsed.value = withTiming(next, next ? HIDE_EASE : SHOW_EASE);
  }
}

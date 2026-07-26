import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, useWindowDimensions, View } from 'react-native';
import Animated, {
  runOnJS,
  runOnUI,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { PagerTabBar } from '@/components/ui/PagerTabBar';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { SharedScreenBackgroundContext } from '@/components/ui/SharedScreenBackground';
import { expandTabBar, TabBarVisibilityProvider } from '@/components/ui/TabBarVisibility';
import { CLIENT_TABS_ORDERED } from '@/components/ui/TabBar';
import { useLang } from '@/lib/i18n';
import { PageActiveContext, TabBarLoadingContext } from '@/lib/useLoad';
import Appointments from '@/screens/appointments';
import Home from '@/screens/home';
import Messages from '@/screens/messages';
import More from '@/screens/more';
import Pets from '@/screens/pets';

// Same order the dial paints (reversed in RTL), so page index ↔ orb index stay 1:1.
const ORDER = CLIENT_TABS_ORDERED.map((tab) => tab.name);
const SCREEN_BY_TAB: Record<string, () => React.JSX.Element> = {
  home: Home,
  pets: Pets,
  appointments: Appointments,
  messages: Messages,
  more: More,
};
const SCREENS = ORDER.map((name) => SCREEN_BY_TAB[name]);
const HOME_INDEX = ORDER.indexOf('home');
const LAST_INDEX = SCREENS.length - 1;

// A page and the two a single swipe can reach.
function neighbourhood(index: number): number[] {
  const pages: number[] = [];
  for (let i = Math.max(0, index - 1); i <= Math.min(LAST_INDEX, index + 1); i++) pages.push(i);
  return pages;
}

export default function TabPager() {
  // Subscribe so dial labels + every page re-render on language switch.
  // RootNavigator's useLang alone doesn't reach these screens — expo-router
  // keeps them outside that parent's render cascade.
  useLang();
  const { tab } = useLocalSearchParams<{ tab: string }>();
  const { width } = useWindowDimensions();
  const paramIndex = ORDER.indexOf(tab ?? '');
  const startIndex = paramIndex === -1 ? HOME_INDEX : paramIndex;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  // First-paint position only. Frozen: re-applying contentOffset on the
  // setParams re-render snaps the ScrollView and kills the animated scrollTo.
  const [initialOffsetX] = useState(() => startIndex * width);
  const selectedRef = useRef(startIndex);
  const [selected, setSelected] = useState(startIndex);
  const progress = useSharedValue(startIndex);
  const pageWidth = useSharedValue(width);
  // Last index the live scroll offset has crossed into — guards markActive so it
  // fires once per crossing, not every scroll frame.
  const activeIdx = useSharedValue(startIndex);
  const [loadingCount, setLoadingCount] = useState(0);
  const reportLoading = useCallback((delta: 1 | -1) => setLoadingCount((c) => c + delta), []);
  // Which pages have been built. The strip is five full screens side by side and
  // nothing here ever unmounts them, so opening on Home used to leave the pet
  // reels decoding window-sized photos and every other tab's frosted cards
  // compositing behind whatever you were actually looking at — which is the
  // frame budget the pet-photo morph then has to animate inside of.
  //
  // Build the current page and its two neighbours, and keep whatever has been
  // built: a page one swipe away is always ready, so the strip still scrubs
  // without mounting mid-gesture, and a tab you return to is exactly as you left
  // it (scroll position, chat draft, fetched data) rather than remounting.
  const [built, setBuilt] = useState(() => new Set(neighbourhood(startIndex)));
  // Widen before the scroll starts, not after it lands — a page added once the
  // offset has already crossed into it mounts inside the running animation.
  const build = useCallback((index: number) => {
    setBuilt((prev) => {
      const next = neighbourhood(index);
      if (next.every((i) => prev.has(i))) return prev;
      const merged = new Set(prev);
      for (const i of next) merged.add(i);
      return merged;
    });
  }, []);
  // Dial collapse state, owned here so a page change can open it back up.
  const tabBarCollapsed = useSharedValue(0);

  useEffect(() => {
    pageWidth.value = width;
  }, [width, pageWidth]);

  // Flip `selected` the moment a swipe crosses into a new page, so the dial
  // icon's draw + colour fire mid-swipe instead of waiting for momentum to
  // settle. The URL param still updates only on settle (onSelected).
  // Also un-hides the dial: each page tracks its own scroll direction, so a tab
  // arrived at from a scrolled-down one would otherwise open with no bar.
  const markActive = useCallback(
    (index: number) => {
      selectedRef.current = index;
      setSelected(index);
      build(index);
      expandTabBar(tabBarCollapsed);
    },
    [build, tabBarCollapsed],
  );

  const scrollHandler = useAnimatedScrollHandler(
    {
      onScroll: (e) => {
        const w = pageWidth.value || 1;
        progress.value = e.contentOffset.x / w;
        const idx = Math.min(LAST_INDEX, Math.max(0, Math.round(progress.value)));
        if (idx !== activeIdx.value) {
          activeIdx.value = idx;
          runOnJS(markActive)(idx);
        }
      },
    },
    [markActive],
  );

  const goToPage = useCallback(
    (index: number, animated: boolean) => {
      const x = index * width;
      runOnUI(() => {
        'worklet';
        scrollTo(scrollRef, x, 0, animated);
      })();
    },
    [scrollRef, width],
  );

  // External navigation (router.navigate('/appointments') from home's quick
  // actions) updates the param on this mounted screen; animate to match.
  // Build the destination first: this jumps whole pages at a time (Home's quick
  // actions land on Appointments), so the target isn't a neighbour and would
  // otherwise mount part-way through the scroll it's the destination of.
  useEffect(() => {
    if (paramIndex >= 0 && paramIndex !== selectedRef.current) {
      build(paramIndex);
      goToPage(paramIndex, true);
    }
  }, [paramIndex, build, goToPage]);

  // Sync initial page after layout (contentOffset alone is flaky on first paint).
  useEffect(() => {
    goToPage(startIndex, false);
    // mount / rotation only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  // Parity with the old tab bar's backBehavior 'firstRoute': back from a
  // non-home page slides home; back from home exits.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedRef.current !== HOME_INDEX) {
        goToPage(HOME_INDEX, true);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [goToPage]);

  if (paramIndex === -1) return <Redirect href="/home" />;

  const onSelected = (index: number) => {
    selectedRef.current = index;
    setSelected(index);
    build(index);
    expandTabBar(tabBarCollapsed); // a tap lands on a page: bar comes back
    if (ORDER[index] !== tab) router.setParams({ tab: ORDER[index] });
  };

  return (
    <TabBarLoadingContext.Provider value={reportLoading}>
      <TabBarVisibilityProvider value={tabBarCollapsed}>
        <SharedScreenBackgroundContext.Provider value={true}>
          {/* ponytail: a plain view. It used to shrink and dim while a pet photo
              grew out of it into the profile — the prototype's receding feed —
              which is one more thing moving during a transition that is meant to
              read as a single sheet growing. Home simply stays put behind it. */}
          <View style={{ flex: 1, backgroundColor: 'transparent' }}>
            {/* One wash for every client tab — same canvas as home, continuous while scrubbing. */}
            <ScreenBackground />
            {/* LTR page strip so dial index ↔ offset stay 1:1 even when the app is RTL. */}
            <Animated.ScrollView
              ref={scrollRef}
              horizontal
              // Tabs change by tapping the bar only. The strip stays a
              // ScrollView because scrollTo is still what animates between
              // pages — it just doesn't take a finger.
              scrollEnabled={false}
              bounces={false}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={scrollHandler}
              style={{
                flex: 1,
                direction: 'ltr',
                backgroundColor: 'transparent',
              }}
              contentOffset={{ x: initialOffsetX, y: 0 }}
            >
              {SCREENS.map((PageScreen, i) => (
                <View key={ORDER[i]} style={{ width, flex: 1, backgroundColor: 'transparent' }} collapsable={false}>
                  {/* Empty slot keeps the strip's geometry — page i must stay at
                      i * width for the dial and snapToInterval to line up. */}
                  {built.has(i) ? (
                    <PageActiveContext.Provider value={i === selected}>
                      <PageScreen />
                    </PageActiveContext.Provider>
                  ) : null}
                </View>
              ))}
            </Animated.ScrollView>
            {/* Overlay: bar floats over the pages; content pads via useTabBarSpace.
            Hidden while the visible page still shows its full-screen loader. */}
            {loadingCount === 0 && (
              <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
                <PagerTabBar
                  selected={selected}
                  onTabPress={(i) => {
                    // Built before the scroll, not by onSelected after it.
                    build(i);
                    goToPage(i, true);
                    onSelected(i);
                  }}
                />
              </View>
            )}
          </View>
        </SharedScreenBackgroundContext.Provider>
      </TabBarVisibilityProvider>
    </TabBarLoadingContext.Provider>
  );
}

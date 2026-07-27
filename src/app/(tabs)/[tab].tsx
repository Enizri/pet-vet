import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, useWindowDimensions, View } from 'react-native';
import Animated, { runOnUI, scrollTo, useAnimatedRef, useSharedValue } from 'react-native-reanimated';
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
  // setParams re-render fights the scrollTo that actually places the page.
  const [initialOffsetX] = useState(() => startIndex * width);
  const selectedRef = useRef(startIndex);
  const [selected, setSelected] = useState(startIndex);
  const [loadingCount, setLoadingCount] = useState(0);
  const reportLoading = useCallback((delta: 1 | -1) => setLoadingCount((c) => c + delta), []);
  // Which pages have been built. Only the tab you picked: swiping is off, so no
  // neighbour is ever one gesture away and mounting them just leaves pet reels
  // decoding window-sized photos and other tabs' frosted cards compositing
  // behind whatever you're actually looking at.
  //
  // Whatever has been built stays built, so a tab you return to is exactly as
  // you left it (scroll position, chat draft, fetched data).
  const [built, setBuilt] = useState(() => new Set([startIndex]));
  const build = useCallback((index: number) => {
    setBuilt((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
  }, []);
  // Dial collapse state, owned here so a page change can open it back up.
  const tabBarCollapsed = useSharedValue(0);

  // Single entry point for a page change: build it, light up its dial icon, and
  // let the effect below put the strip on it.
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

  const goToPage = useCallback(
    (index: number) => {
      const x = index * width;
      runOnUI(() => {
        'worklet';
        scrollTo(scrollRef, x, 0, false);
      })();
    },
    [scrollRef, width],
  );

  // Cut, don't scrub: the strip is an implementation detail, so land on the page
  // that was tapped instead of sliding the three between it and here past the
  // user. Runs after the render that mounts the page, so the cut never lands on
  // an empty slot. Re-runs on rotation (goToPage closes over width), which also
  // covers the flaky first-paint contentOffset.
  useEffect(() => {
    goToPage(selected);
  }, [selected, goToPage]);

  // External navigation (router.navigate('/appointments') from home's quick
  // actions) updates the param on this mounted screen; follow it.
  useEffect(() => {
    if (paramIndex >= 0 && paramIndex !== selectedRef.current) markActive(paramIndex);
  }, [paramIndex, markActive]);

  // Parity with the old tab bar's backBehavior 'firstRoute': back from a
  // non-home page goes home; back from home exits.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedRef.current !== HOME_INDEX) {
        markActive(HOME_INDEX);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [markActive]);

  if (paramIndex === -1) return <Redirect href="/home" />;

  const onSelected = (index: number) => {
    markActive(index); // a tap lands on a page: bar comes back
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
            {/* One wash for every client tab — same canvas as home, unbroken across tab changes. */}
            <ScreenBackground />
            {/* LTR page strip so dial index ↔ offset stay 1:1 even when the app is RTL. */}
            <Animated.ScrollView
              ref={scrollRef}
              horizontal
              // Tabs change by tapping the bar only. The strip stays a
              // ScrollView because scrollTo is still how a page is put on
              // screen — it just cuts there instead of taking a finger.
              scrollEnabled={false}
              bounces={false}
              showsHorizontalScrollIndicator={false}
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
                      i * width for the dial and the jump offset to line up. */}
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
                <PagerTabBar selected={selected} onTabPress={onSelected} />
              </View>
            )}
          </View>
        </SharedScreenBackgroundContext.Provider>
      </TabBarVisibilityProvider>
    </TabBarLoadingContext.Provider>
  );
}

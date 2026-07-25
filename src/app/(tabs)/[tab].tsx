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
      expandTabBar(tabBarCollapsed);
    },
    [tabBarCollapsed],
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
  useEffect(() => {
    if (paramIndex >= 0 && paramIndex !== selectedRef.current) goToPage(paramIndex, true);
  }, [paramIndex, goToPage]);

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
    expandTabBar(tabBarCollapsed); // tap / rail drag lands on a page: bar comes back
    if (ORDER[index] !== tab) router.setParams({ tab: ORDER[index] });
  };

  const settleFromOffset = (x: number) => {
    const w = width || 1;
    const index = Math.min(SCREENS.length - 1, Math.max(0, Math.round(x / w)));
    onSelected(index);
  };

  return (
    <TabBarLoadingContext.Provider value={reportLoading}>
      <TabBarVisibilityProvider value={tabBarCollapsed}>
        <SharedScreenBackgroundContext.Provider value={true}>
          <View style={{ flex: 1, backgroundColor: 'transparent' }}>
            {/* One wash for every client tab — same canvas as home, continuous while scrubbing. */}
            <ScreenBackground />
            {/* LTR page strip so dial index ↔ offset stay 1:1 even when the app is RTL. */}
            <Animated.ScrollView
              ref={scrollRef}
              horizontal
              snapToInterval={width}
              snapToAlignment="start"
              decelerationRate="fast"
              disableIntervalMomentum
              bounces={false}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={scrollHandler}
              onMomentumScrollEnd={(e) => settleFromOffset(e.nativeEvent.contentOffset.x)}
              onScrollEndDrag={(e) => {
                if (e.nativeEvent.velocity && Math.abs(e.nativeEvent.velocity.x) > 0.05) return;
                settleFromOffset(e.nativeEvent.contentOffset.x);
              }}
              style={{ flex: 1, direction: 'ltr', backgroundColor: 'transparent' }}
              contentOffset={{ x: initialOffsetX, y: 0 }}
            >
              {SCREENS.map((PageScreen, i) => (
                <View key={ORDER[i]} style={{ width, flex: 1, backgroundColor: 'transparent' }} collapsable={false}>
                  <PageActiveContext.Provider value={i === selected}>
                    <PageScreen />
                  </PageActiveContext.Provider>
                </View>
              ))}
            </Animated.ScrollView>
            {/* Overlay: bar floats over the pages; content pads via useTabBarSpace.
            Hidden while the visible page still shows its full-screen loader. */}
            {loadingCount === 0 && (
              <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
                <PagerTabBar
                  progress={progress}
                  scrollRef={scrollRef}
                  pageWidth={pageWidth}
                  onTabPress={(i) => {
                    goToPage(i, true);
                    onSelected(i);
                  }}
                  onDragSettle={onSelected}
                />
              </View>
            )}
          </View>
        </SharedScreenBackgroundContext.Provider>
      </TabBarVisibilityProvider>
    </TabBarLoadingContext.Provider>
  );
}

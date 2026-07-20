import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, I18nManager, View } from 'react-native';
import PagerView, { type PagerViewProps } from 'react-native-pager-view';
import Animated, { useEvent, useHandler, useSharedValue } from 'react-native-reanimated';
import { PagerTabBar } from '@/components/ui/PagerTabBar';
import { CLIENT_TABS } from '@/components/ui/TabBar';
import { PageActiveContext, TabBarLoadingContext } from '@/lib/useLoad';
import Appointments from '@/screens/appointments';
import Home from '@/screens/home';
import Messages from '@/screens/messages';
import More from '@/screens/more';
import Pets from '@/screens/pets';

const ORDER = CLIENT_TABS.map((tab) => tab.name);
const SCREEN_BY_TAB: Record<string, () => React.JSX.Element> = {
  home: Home,
  pets: Pets,
  appointments: Appointments,
  messages: Messages,
  more: More,
};
const SCREENS = ORDER.map((name) => SCREEN_BY_TAB[name]);
const HOME_INDEX = ORDER.indexOf('home');
const AnimatedPager = Animated.createAnimatedComponent(PagerView);

type PageScrollEvent = { position: number; offset: number };

// pager-view's onPageScroll fires on the UI thread; useHandler/useEvent is the
// documented bridge to feed it into a Reanimated shared value without JS-thread
// round-trips mid-drag.
function usePagerScrollHandler(onPageScroll: (e: PageScrollEvent) => void, deps: unknown[] = []) {
  const { doDependenciesDiffer } = useHandler({ onPageScroll }, deps);
  return useEvent<PageScrollEvent>(
    (event) => {
      'worklet';
      onPageScroll(event);
    },
    ['onPageScroll'],
    doDependenciesDiffer,
  );
}

export default function TabPager() {
  const { tab } = useLocalSearchParams<{ tab: string }>();
  const paramIndex = ORDER.indexOf(tab ?? '');
  const startIndex = paramIndex === -1 ? HOME_INDEX : paramIndex;
  const pagerRef = useRef<PagerView>(null);
  const selectedRef = useRef(startIndex);
  const [selected, setSelected] = useState(startIndex);
  const progress = useSharedValue(startIndex);
  const [loadingCount, setLoadingCount] = useState(0);
  const reportLoading = useCallback((delta: 1 | -1) => setLoadingCount((c) => c + delta), []);

  const scrollHandler = usePagerScrollHandler((e) => {
    'worklet';
    progress.value = e.position + e.offset;
  });

  // External navigation (router.navigate('/appointments') from home's quick
  // actions) updates the param on this mounted screen; animate to match.
  useEffect(() => {
    if (paramIndex >= 0 && paramIndex !== selectedRef.current) pagerRef.current?.setPage(paramIndex);
  }, [paramIndex]);

  // Parity with the old tab bar's backBehavior 'firstRoute': back from a
  // non-home page slides home; back from home exits.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedRef.current !== HOME_INDEX) {
        pagerRef.current?.setPage(HOME_INDEX);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  if (paramIndex === -1) return <Redirect href="/home" />;

  const onSelected = (index: number) => {
    selectedRef.current = index;
    setSelected(index);
    if (ORDER[index] !== tab) router.setParams({ tab: ORDER[index] });
  };

  return (
    <TabBarLoadingContext.Provider value={reportLoading}>
      <View style={{ flex: 1 }}>
        <AnimatedPager
          ref={pagerRef}
          style={{ flex: 1 }}
          initialPage={startIndex}
          offscreenPageLimit={4}
          layoutDirection={I18nManager.isRTL ? 'rtl' : 'ltr'}
          onPageScroll={scrollHandler as unknown as PagerViewProps['onPageScroll']}
          onPageSelected={(e) => onSelected(e.nativeEvent.position)}
        >
          {SCREENS.map((PageScreen, i) => (
            <View key={ORDER[i]} style={{ flex: 1 }} collapsable={false}>
              <PageActiveContext.Provider value={i === selected}>
                <PageScreen />
              </PageActiveContext.Provider>
            </View>
          ))}
        </AnimatedPager>
        {/* Overlay: bar floats over the pages; content pads via useTabBarSpace.
          Hidden while the visible page still shows its full-screen loader. */}
        {loadingCount === 0 && (
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
            <PagerTabBar progress={progress} onTabPress={(i) => pagerRef.current?.setPage(i)} />
          </View>
        )}
      </View>
    </TabBarLoadingContext.Provider>
  );
}

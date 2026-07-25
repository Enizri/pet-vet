import { Children, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedScrollHandler, type SharedValue } from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { TAB_FADE_RAMP, useTabBarSpace } from '@/components/ui/PagerTabBar';
import { Reveal } from '@/components/ui/Reveal';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { useSharedScreenBackground } from '@/components/ui/SharedScreenBackground';
import { applyHideOnScroll, useTabBarAutoHide } from '@/components/ui/TabBarVisibility';
import { useTheme } from '@/lib/theme';

// Standard cream screen with a top safe-area inset and bottom padding that
// clears the custom tab bar. Most tab screens scroll. Ambient wash lives in
// ScreenBackground — skipped when a parent already paints a shared wash.

// Writing a caller's shared value has to happen through a plain worklet: the
// compiler rejects assignments to a prop inside the handler itself.
function publish(target: SharedValue<number> | undefined, y: number) {
  'worklet';
  if (target) target.value = y;
}

export function Screen({
  children,
  contentStyle,
  refreshControl,
  scrollEnabled = true,
  edges = ['top'],
  background = true,
  stagger = true,
  scrollY,
}: {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<any>;
  scrollEnabled?: boolean;
  edges?: Edge[]; // pass [] for full-bleed content under the status bar
  // Opt out to keep a flat cream fill (rare — e.g. a full-bleed photo modal).
  background?: boolean;
  // Each direct child cascades in (fade + slide-up, see Reveal) when the screen
  // takes focus. Opt out for screens that hand-roll their own Reveal order.
  stagger?: boolean;
  // Screen owns the one scroll handler — so the tab-bar auto-hide can't be
  // forgotten by a screen that adds its own. Pass a shared value to read the
  // offset for parallax/fade work (e.g. the home photo hero).
  scrollY?: SharedValue<number>;
}) {
  const { colors } = useTheme();
  const tabBarSpace = useTabBarSpace();
  const sharedBg = useSharedScreenBackground();
  const showBg = background && !sharedBg;
  const autoHide = useTabBarAutoHide();
  const scrollHandler = useAnimatedScrollHandler(
    {
      onScroll: (e) => {
        applyHideOnScroll(autoHide, e.contentOffset.y);
        publish(scrollY, e.contentOffset.y);
      },
    },
    [autoHide, scrollY],
  );
  return (
    <View style={{ flex: 1, backgroundColor: showBg ? colors.bg : 'transparent' }}>
      {showBg ? <ScreenBackground /> : null}
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        <Animated.ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          scrollEnabled={scrollEnabled}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          contentContainerStyle={[
            // + ramp so resting cards clear the dial's fade veil entirely.
            { paddingHorizontal: 20, paddingTop: 8, paddingBottom: tabBarSpace + TAB_FADE_RAMP + 12 },
            contentStyle,
          ]}
        >
          {stagger
            ? Children.map(children, (child, i) =>
                child == null || typeof child === 'boolean' ? child : <Reveal order={i}>{child}</Reveal>,
              )
            : children}
        </Animated.ScrollView>
      </SafeAreaView>
    </View>
  );
}

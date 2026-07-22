import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type ScrollHandlerProcessed } from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { TAB_FADE_RAMP, useTabBarSpace } from '@/components/ui/PagerTabBar';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { useSharedScreenBackground } from '@/components/ui/SharedScreenBackground';
import { useTheme } from '@/lib/theme';

// Standard cream screen with a top safe-area inset and bottom padding that
// clears the custom tab bar. Most tab screens scroll. Ambient wash lives in
// ScreenBackground — skipped when a parent already paints a shared wash.
export function Screen({
  children,
  contentStyle,
  refreshControl,
  scrollEnabled = true,
  edges = ['top'],
  background = true,
  onScroll,
}: {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<any>;
  scrollEnabled?: boolean;
  edges?: Edge[]; // pass [] for full-bleed content under the status bar
  // Opt out to keep a flat cream fill (rare — e.g. a full-bleed photo modal).
  background?: boolean;
  // Reanimated scroll handler — for screens that parallax/fade against scroll
  // (e.g. the home photo hero).
  onScroll?: ScrollHandlerProcessed;
}) {
  const { colors } = useTheme();
  const tabBarSpace = useTabBarSpace();
  const sharedBg = useSharedScreenBackground();
  const showBg = background && !sharedBg;
  return (
    <View style={{ flex: 1, backgroundColor: showBg ? colors.bg : 'transparent' }}>
      {showBg ? <ScreenBackground /> : null}
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        <Animated.ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          scrollEnabled={scrollEnabled}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[
            // + ramp so resting cards clear the dial's fade veil entirely.
            { paddingHorizontal: 20, paddingTop: 8, paddingBottom: tabBarSpace + TAB_FADE_RAMP + 12 },
            contentStyle,
          ]}
        >
          {children}
        </Animated.ScrollView>
      </SafeAreaView>
    </View>
  );
}

import { I18nManager, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CLIENT_TABS, type Tab } from '@/components/ui/TabBar';
import { colors, fonts } from '@/lib/theme';

// Dial tab bar ("Scrollable Button Tabs" design): buttons ride a large circle
// whose center sits far below the screen, so the strip reads as a rotating
// dial. The focused button lands top-center on the arc, scaled up with a gold
// glow; neighbors sink and fade along the curve. The dial follows the pager's
// continuous progress, or the finger while the rail itself is being dragged.
// Positions are physical pixels, so RTL is handled by DIR alone — progress
// stays the logical index in both directions.
const R = 330;
const STEP = (27 * Math.PI) / 180; // angular spacing between buttons
const TOP_Y = 78; // y of the focused circle's center, from rail top
const BTN_W = 84;
const CIRCLE = 58;
const CIRCLE_CY = 29; // circle center inside the button box; scale origin
const RAIL_H = 206;
const DRAG_PX = 78; // finger px per tab step
const MAX = CLIENT_TABS.length - 1;
const DIR = I18nManager.isRTL ? -1 : 1;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// The bar overlays the pager, so content that must stay reachable (scroll
// ends, the chat composer) pads itself by this height.
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return RAIL_H + Math.max(insets.bottom - 10, 0);
}

function TabButton({
  tab,
  index,
  cx,
  progress,
  dragging,
  dragPos,
  onPress,
}: {
  tab: Tab;
  index: number;
  cx: number;
  progress: SharedValue<number>;
  dragging: SharedValue<number>;
  dragPos: SharedValue<number>;
  onPress: () => void;
}) {
  const slide = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const off = index - pos;
    const ad = Math.abs(off);
    const theta = off * STEP;
    return {
      transform: [
        { translateX: cx + DIR * R * Math.sin(theta) - BTN_W / 2 },
        { translateY: TOP_Y + R - R * Math.cos(theta) - CIRCLE_CY },
        { scale: Math.max(0.5, 1.32 - ad * 0.32) },
      ],
      opacity: Math.max(0, 1 - ad / 2.6),
      zIndex: Math.round(100 - ad * 10),
      pointerEvents: ad > 2.3 ? ('none' as const) : ('auto' as const),
    };
  });
  // ponytail: glow animates on iOS only; Android keeps a static elevation
  const glow = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const a = Math.max(0, 1 - Math.min(1, Math.abs(index - pos)));
    return { shadowOpacity: 0.14 + 0.31 * a, shadowRadius: 10 + 6 * a };
  });
  const label = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    return { opacity: Math.max(0, 1 - Math.abs(index - pos) / 1.3) };
  });
  const Icon = tab.Icon;

  return (
    <AnimatedPressable
      onPress={onPress}
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: BTN_W,
          alignItems: 'center',
          gap: 9,
          transformOrigin: ['50%', CIRCLE_CY, 0],
        },
        slide,
      ]}
    >
      <Animated.View
        style={[
          {
            width: CIRCLE,
            height: CIRCLE,
            borderRadius: CIRCLE / 2,
            backgroundColor: colors.gold,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: colors.gold,
            shadowOffset: { width: 0, height: 10 },
            elevation: 6,
          },
          glow,
        ]}
      >
        <Icon size={26} color={colors.cream} strokeWidth={1.7} />
      </Animated.View>
      {/* ponytail: mockup bolds the active label; opacity fade covers it */}
      <Animated.View style={label}>
        <Text
          numberOfLines={1}
          style={{ fontFamily: fonts.sansMed, fontSize: 12, color: colors.forest, letterSpacing: 0.2 }}
        >
          {tab.label}
        </Text>
      </Animated.View>
    </AnimatedPressable>
  );
}

export function PagerTabBar({
  progress,
  onTabPress,
}: {
  progress: SharedValue<number>;
  onTabPress: (index: number) => void;
}) {
  const { width } = useWindowDimensions();
  const cx = width / 2;
  const railH = useTabBarSpace();

  const dragging = useSharedValue(0);
  const dragPos = useSharedValue(0);
  const dragBase = useSharedValue(0);

  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .onStart(() => {
      dragBase.value = progress.value;
      dragPos.value = progress.value;
      dragging.value = 1;
    })
    .onUpdate((e) => {
      dragPos.value = Math.min(MAX, Math.max(0, dragBase.value - (DIR * e.translationX) / DRAG_PX));
    })
    .onFinalize(() => {
      if (!dragging.value) return; // touch never activated the pan (plain tap)
      const target = Math.round(dragPos.value);
      dragPos.value = withTiming(target, { duration: 420, easing: Easing.out(Easing.cubic) }, () => {
        dragging.value = 0;
      });
      runOnJS(onTabPress)(target);
    });

  return (
    <GestureDetector gesture={pan}>
      <View style={{ height: railH, overflow: 'hidden' }}>
        {CLIENT_TABS.map((tab, i) => (
          <TabButton
            key={tab.name}
            tab={tab}
            index={i}
            cx={cx}
            progress={progress}
            dragging={dragging}
            dragPos={dragPos}
            onPress={() => onTabPress(i)}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

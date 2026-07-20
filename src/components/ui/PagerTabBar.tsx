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
import { fonts } from '@/lib/theme';

// Dial tab bar matching the parking-style dial: solid colored orbs on a shallow
// arc. Settled focus ~2× neighbors — soft colored halo, label inside the circle.
// Neighbors: icon in circle + caption underneath. Dial follows pager progress or
// rail drag. Positions are physical pixels; RTL via DIR only.
const R = 360;
const STEP = (18 * Math.PI) / 180; // focus ↔ ±1 spacing
const OUTER_STEP = (12 * Math.PI) / 180; // ±1 ↔ ±2 tighter so outer icons tuck in
const TOP_Y = 72;
const BTN_W = 104;
const CIRCLE = 66;
const CIRCLE_CY = 33;
const RAIL_H = 210;
const DRAG_PX = 78;
// Neighbors stay mid-size; focus stays dominant but leaves room for ±2 icon peeks.
const REGULAR_SCALE = 0.98;
const FALL_OFF = 0.08;
const EXTRA_SCALE = 0.52; // settled → ~1.5
const MAX = CLIENT_TABS.length - 1;
const DIR = I18nManager.isRTL ? -1 : 1;

// Colors keyed by tab name so they stay with the feature after order swaps.
const TAB_COLORS: Record<string, { base: string; glow: string }> = {
  messages: { base: '#2BB8A8', glow: '#2BB8A8' }, // teal
  appointments: { base: '#F0B429', glow: '#F0B429' }, // gold
  home: { base: '#3B6FE0', glow: '#3B6FE0' }, // royal blue
  pets: { base: '#E85D5D', glow: '#E85D5D' }, // coral
  more: { base: '#5BA8E8', glow: '#5BA8E8' }, // sky
};

function focusBoost(ad: number) {
  'worklet';
  return Math.pow(Math.max(0, 1 - Math.min(1, ad)), 2.5);
}

// Full STEP to the first neighbor; outer slots use OUTER_STEP so far icons sit closer.
function dialTheta(off: number) {
  'worklet';
  const ad = Math.abs(off);
  const sign = off < 0 ? -1 : off > 0 ? 1 : 0;
  if (ad <= 1) return off * STEP;
  return sign * (STEP + (ad - 1) * OUTER_STEP);
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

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
  const tint = TAB_COLORS[tab.name] ?? TAB_COLORS.home;

  const slide = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const off = index - pos;
    const ad = Math.abs(off);
    const boost = focusBoost(ad);
    const theta = dialTheta(off);
    return {
      transform: [
        { translateX: cx + DIR * R * Math.sin(theta) - BTN_W / 2 },
        { translateY: TOP_Y + R - R * Math.cos(theta) - CIRCLE_CY },
        { scale: Math.max(0.55, REGULAR_SCALE - ad * FALL_OFF) + boost * EXTRA_SCALE },
      ],
      opacity: Math.max(0.35, 1 - ad / 3.2),
      zIndex: Math.round(100 - ad * 10),
      pointerEvents: ad > 2.5 ? ('none' as const) : ('auto' as const),
    };
  });
  // Soft colored halo — always present, stronger on the settled focus (like the mock).
  const glow = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const boost = focusBoost(Math.abs(index - pos));
    return {
      shadowOpacity: 0.28 + 0.32 * boost,
      shadowRadius: 12 + 16 * boost,
    };
  });
  const iconFade = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const boost = focusBoost(Math.abs(index - pos));
    return { opacity: 1 - boost };
  });
  const innerLabel = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const boost = focusBoost(Math.abs(index - pos));
    return { opacity: boost };
  });
  const outerLabel = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const ad = Math.abs(index - pos);
    // Band-pass: strong captions only on ±1 neighbors; 0 on focus and far tabs.
    const caption = Math.max(0, 1 - Math.abs(ad - 1));
    return { opacity: caption };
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
          gap: 10,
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
            backgroundColor: tint.base,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: tint.glow,
            shadowOffset: { width: 0, height: 10 },
            elevation: 8,
          },
          glow,
        ]}
      >
        <Animated.View style={[{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }, iconFade]}>
          <Icon size={28} color="#FFFFFF" strokeWidth={1.8} />
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 10,
              right: 10,
              top: 10,
              bottom: 10,
              alignItems: 'center',
              justifyContent: 'center',
            },
            innerLabel,
          ]}
        >
          <Text
            numberOfLines={2}
            style={{
              fontFamily: fonts.sansBold,
              fontSize: 14,
              lineHeight: 17,
              color: '#FFFFFF',
              textAlign: 'center',
              letterSpacing: 0.2,
            }}
          >
            {tab.label}
          </Text>
        </Animated.View>
      </Animated.View>
      <Animated.View style={[{ alignItems: 'center', width: BTN_W, paddingHorizontal: 4 }, outerLabel]}>
        <Text
          numberOfLines={2}
          style={{
            fontFamily: fonts.sansMed,
            fontSize: 13,
            lineHeight: 16,
            color: '#4A4A4A',
            textAlign: 'center',
            letterSpacing: 0.1,
          }}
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
      if (!dragging.value) return;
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

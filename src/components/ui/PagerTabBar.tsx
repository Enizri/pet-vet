import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CLIENT_TABS_ORDERED, type Tab } from '@/components/ui/TabBar';
import { DrawIcon } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

// Floating pill tab bar (Bravence-style): a glass capsule docked above the safe
// area, five black line icons in a row. The focused icon rises above the pill
// with a soft white shine (both follow the pager's `progress`, easing over
// during swipes) and replays its stroke draw-on. No captions, no discs —
// bare icons only.
// The row is forced LTR; RTL mirrors the *tab order* (CLIENT_TABS_ORDERED)
// instead, so bar index ↔ LTR page strip offset stay 1:1.

const BAR_H = 70;
const MARGIN = 20;
const ICON = 32;
const LIFT = 14; // focused icon rises this far above the row
const INK = '#000';
// Pets uses the loader paw lottie (black recolor) instead of a DrawIcon; its
// artwork has canvas padding, so it renders larger to sit optically ~ICON.
const PAW_LOTTIE = require('../../../assets/animations/paw-loader-black.json');
const PAW_SIZE = 58;

// Real Apple liquid glass on iOS 26+; translucent white elsewhere.
const LIQUID_GLASS = isLiquidGlassAvailable();

// One glass surface, rounded by the caller's style (overflow hidden there).
function Glass({ style, children }: { style: ViewStyle; children?: ReactNode }) {
  return LIQUID_GLASS ? (
    <GlassView glassEffectStyle="regular" tintColor="rgba(255,255,255,0.3)" colorScheme="light" style={style}>
      {children}
    </GlassView>
  ) : (
    <View style={[{ backgroundColor: 'rgba(255,255,255,0.65)' }, style]}>{children}</View>
  );
}

// Height of the transparent→wash ramp above the bar (see TabBarFade). Screen
// adds it to the bottom padding so resting cards sit fully above the fade.
export const TAB_FADE_RAMP = 56;

export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 10) + BAR_H + LIFT + 18;
}

// Linear mix of two #RRGGBB colors → [r, g, b].
function mixRgb(a: string, b: string, t: number): [number, number, number] {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return [ch(16), ch(8), ch(0)];
}

// ScreenBackground's wash ([bg → promoBg → borderSoft] at [0, .55, 1]) sampled
// at a 0..1 screen-height fraction — same trick as the home hero dissolve, so
// the fade below lands on the exact tone painted behind it.
function washAt(f: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, f));
  return t <= 0.55
    ? mixRgb(colors.bg, colors.promoBg, t / 0.55)
    : mixRgb(colors.promoBg, colors.borderSoft, (t - 0.55) / 0.45);
}

// Wash-tone veil behind the bar: cards scrolling under it melt into the
// background instead of colliding with the pill. Rendered under PagerTabBar in
// the pager overlay; pointerEvents none so bar touches are unaffected.
export function TabBarFade() {
  const { height: winH } = useWindowDimensions();
  const barSpace = useTabBarSpace();
  const h = barSpace + TAB_FADE_RAMP;
  const top = Math.max(0, (winH - h) / winH); // screen fraction at the fade's top edge
  const at = (s: number, a: number) => {
    const [r, g, b] = washAt(top + (s * h) / winH);
    return `rgba(${r},${g},${b},${a})`;
  };
  const ramp = TAB_FADE_RAMP / h;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[at(0, 0), at(ramp, 0.92), at(1, 1)]}
      locations={[0, ramp, 1]}
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h }}
    />
  );
}

function TabButton({
  tab,
  index,
  progress,
  focused,
  onPress,
}: {
  tab: Tab;
  index: number;
  progress: SharedValue<number>;
  // Settled selection (JS state): replays the stroke draw-on.
  focused: boolean;
  onPress: () => void;
}) {
  const draw = useSharedValue(1); // rest = fully drawn
  const isPaw = tab.name === 'pets';
  const paw = useRef<LottieView>(null);

  useEffect(() => {
    if (!focused) return;
    // Replay the focus one-shot each time the tab retakes focus (mount too):
    // pets bounces its lottie paw, the rest redraw their stroke.
    if (isPaw) {
      paw.current?.reset();
      paw.current?.play();
      return;
    }
    draw.value = 0;
    draw.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [focused, draw, isPaw]);

  // Focus lift + white shine, eased off distance-to-progress so they hand over
  // during swipes. Shine is the icon's own shadow (follows the stroke's alpha);
  // iOS-only — Android elevation shadows are dark, focus reads via lift there.
  const lift = useAnimatedStyle(() => {
    const ad = Math.min(1, Math.abs(index - progress.value));
    const boost = Math.pow(1 - ad, 2);
    return {
      transform: [{ translateY: -LIFT * boost }],
      shadowOpacity: boost,
    };
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tab.label}
      onPress={onPress}
      style={{ flex: 1, height: BAR_H, alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View
        style={[
          { alignItems: 'center', shadowColor: '#fff', shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
          lift,
        ]}
      >
        {isPaw ? (
          // Negative margins pull the lottie's canvas padding in so its label
          // sits as close as the DrawIcon ones.
          <LottieView
            ref={paw}
            source={PAW_LOTTIE}
            autoPlay={false}
            loop={false}
            style={{ width: PAW_SIZE, height: PAW_SIZE, marginVertical: (ICON - PAW_SIZE) / 2 }}
          />
        ) : (
          <DrawIcon tab={tab.name} size={ICON} color={INK} draw={draw} />
        )}
        <Text numberOfLines={1} style={{ fontFamily: fonts.sansMed, fontSize: 10, color: colors.muted, marginTop: 3 }}>
          {tab.label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function PagerTabBar({
  progress,
  selected,
  onTabPress,
}: {
  progress: SharedValue<number>;
  // Settled page index — the icon draw-on fires off this, not off the scrub.
  selected: number;
  onTabPress: (index: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const bottomGap = Math.max(insets.bottom, 10);

  return (
    <View pointerEvents="box-none" style={{ height: useTabBarSpace() }}>
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: MARGIN, right: MARGIN, bottom: bottomGap, height: BAR_H }}
      >
        {/* Capsule background — clipped glass inside a shadowed wrapper. */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: BAR_H / 2,
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <Glass style={{ flex: 1, borderRadius: BAR_H / 2, overflow: 'hidden' }} />
        </View>
        {/* Physical LTR row — RTL mirrors the tab order, not the layout. */}
        <View style={{ flexDirection: 'row', direction: 'ltr', flex: 1 }}>
          {CLIENT_TABS_ORDERED.map((tab, i) => (
            <TabButton
              key={tab.name}
              tab={tab}
              index={i}
              progress={progress}
              focused={selected === i}
              onPress={() => onTabPress(i)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

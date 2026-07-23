import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  scrollTo,
  useAnimatedStyle,
  useSharedValue,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { CLIENT_TABS_ORDERED, type Tab } from '@/components/ui/TabBar';
import { colors, fonts } from '@/lib/theme';

// Orb dial tab bar: five solid colored orbs at fixed, even X positions — all
// visible and tappable at rest. Their *height* rises toward the focused tab, so
// the row forms a shallow triangle/arc that peaks on the focused orb (captions
// stay on a straight baseline; only the orbs arc). The peak — plus a colored
// bloom and an icon→word crossfade inside the focused circle — slides smoothly
// across the orbs as you swipe, because it's all driven by the pager `progress`.
// The row is also a scrub rail: drag it left/right and the pager tracks the
// finger. Orbs stay one size (focus never grows into a neighbor).
// The row is forced LTR; RTL mirrors the *tab order* (CLIENT_TABS_ORDERED), so
// bar index ↔ LTR page strip offset stay 1:1.

const CIRCLE = 64; // orb diameter — sized so all 5 + captions fit ~360px wide
const ICON = 26;
const GLOW = Math.round(CIRCLE * 2.4); // bloom disc diameter (aura spread)
const ARC_RISE = 30; // how far the apex (focused) orb lifts above the baseline
const MARGIN = 8; // row side inset
const BOTTOM_LIFT = 16; // float the row above the safe area
const MAX = CLIENT_TABS_ORDERED.length - 1;

// Per-tab colors, keyed by name so they follow the feature after order swaps.
// Muted coral→clay→plum sweep (client palette family), each deep enough for the
// white icon. `glow` is a brighter sibling used by the focused orb's bloom.
const TAB_COLORS: Record<string, { base: string; glow: string }> = {
  messages: { base: '#785070', glow: '#B865A0' }, // deep plum
  appointments: { base: '#B75F74', glow: '#F26B8B' }, // dusty rose
  home: { base: '#C96453', glow: '#FF7A55' }, // dusty coral (matches primary)
  pets: { base: '#B37A57', glow: '#F59A55' }, // muted clay
  more: { base: '#9F7186', glow: '#D488AB' }, // mauve
};

// Sharp focus signal (1 at focus, 0 by ±1): drives bloom + icon↔word crossfade.
function focusBoost(ad: number) {
  'worklet';
  return Math.pow(Math.max(0, 1 - Math.min(1, ad)), 2.5);
}

// Broad tent curve spanning ±2 so every orb takes part in the triangle: 1 at the
// focused orb, easing to 0 two tabs out. Peaks on `progress`, slides with it.
function arcRise(ad: number) {
  'worklet';
  return Math.pow(Math.max(0, 1 - ad / 2.4), 1.4);
}

// Height of the transparent→wash ramp above the bar (see TabBarFade). Screen
// adds it to the bottom padding so resting cards sit fully above the fade.
export const TAB_FADE_RAMP = 56;

export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 10) + BOTTOM_LIFT + ARC_RISE + CIRCLE + 6 + 16 + 14;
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
// background instead of colliding with the orbs. Rendered under PagerTabBar in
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
  onPress,
}: {
  tab: Tab;
  index: number;
  progress: SharedValue<number>;
  onPress: () => void;
}) {
  const tint = TAB_COLORS[tab.name] ?? TAB_COLORS.home;
  const Icon = tab.Icon;

  // Orb height on the tent — apex at the focused tab, easing down with distance.
  const rise = useAnimatedStyle(() => ({
    transform: [{ translateY: -ARC_RISE * arcRise(Math.abs(index - progress.value)) }],
  }));
  // Bloom fades in on focus — a gradient disc, not an animated shadow, so only
  // opacity animates (GPU-cheap, identical iOS/Android).
  const halo = useAnimatedStyle(() => ({
    opacity: focusBoost(Math.abs(index - progress.value)),
  }));
  // Icon fades out and the word fades in inside the circle — the crossfade.
  const iconFade = useAnimatedStyle(() => ({
    opacity: 1 - focusBoost(Math.abs(index - progress.value)),
  }));
  const innerWord = useAnimatedStyle(() => ({
    opacity: focusBoost(Math.abs(index - progress.value)),
  }));
  // Caption under the orb rides opposite the word: it names unfocused tabs and
  // fades out as the word takes over inside the focused orb.
  const caption = useAnimatedStyle(() => ({
    opacity: 1 - focusBoost(Math.abs(index - progress.value)),
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tab.label}
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
    >
      {/* Only the orb rises on the arc; the caption keeps a straight baseline. */}
      <Animated.View style={[{ width: CIRCLE, height: CIRCLE, alignItems: 'center', justifyContent: 'center' }, rise]}>
        {/* Radial-gradient bloom, centered over the orb; overflows the box
            (RN default overflow visible), pointerEvents none. */}
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', top: (CIRCLE - GLOW) / 2, left: (CIRCLE - GLOW) / 2 }, halo]}
        >
          <Svg width={GLOW} height={GLOW}>
            <Defs>
              <RadialGradient id={`bloom-${tab.name}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={tint.glow} stopOpacity={0.42} />
                <Stop offset="0.45" stopColor={tint.glow} stopOpacity={0.18} />
                <Stop offset="1" stopColor={tint.glow} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill={`url(#bloom-${tab.name})`} />
          </Svg>
        </Animated.View>
        <View
          style={{
            width: CIRCLE,
            height: CIRCLE,
            borderRadius: CIRCLE / 2,
            backgroundColor: tint.base,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: tint.glow,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.2,
            shadowRadius: 6,
            elevation: 8,
          }}
        >
          <Animated.View style={[{ position: 'absolute' }, iconFade]}>
            <Icon size={ICON} color="#FFFFFF" strokeWidth={1.8} />
          </Animated.View>
          <Animated.Text
            numberOfLines={2}
            style={[
              {
                position: 'absolute',
                left: 8,
                right: 8,
                fontFamily: fonts.sansBold,
                fontSize: 13,
                lineHeight: 16,
                color: '#FFFFFF',
                textAlign: 'center',
                letterSpacing: 0.2,
              },
              innerWord,
            ]}
          >
            {tab.label}
          </Animated.Text>
        </View>
      </Animated.View>
      <Animated.Text
        numberOfLines={1}
        style={[
          { fontFamily: fonts.sansMed, fontSize: 11, color: tint.base, marginTop: 6, textAlign: 'center' },
          caption,
        ]}
      >
        {tab.label}
      </Animated.Text>
    </Pressable>
  );
}

export function PagerTabBar({
  progress,
  scrollRef,
  pageWidth,
  onTabPress,
  onDragSettle,
}: {
  progress: SharedValue<number>;
  scrollRef: AnimatedRef<Animated.ScrollView>;
  pageWidth: SharedValue<number>;
  // Accepted for the call site; focus reads off `progress` so it eases mid-swipe.
  selected?: number;
  onTabPress: (index: number) => void;
  // Fired when a rail drag settles on a tab (updates URL param / active page).
  onDragSettle?: (index: number) => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomGap = Math.max(insets.bottom, 10) + BOTTOM_LIFT;
  // Finger travel that advances one tab = one orb column. Drag tracks the pager
  // ~1:1 instead of skipping ahead.
  const colW = (width - 2 * MARGIN) / CLIENT_TABS_ORDERED.length;

  const dragBase = useSharedValue(0);
  const dragging = useSharedValue(0); // gates onFinalize so taps don't settle

  const pan = Gesture.Pan()
    // Only a clear horizontal slide scrubs; taps fall through to the Pressables.
    .activeOffsetX([-18, 18])
    .failOffsetY([-24, 24])
    .onStart(() => {
      dragBase.value = progress.value;
      dragging.value = 1;
    })
    .onUpdate((e) => {
      const pos = Math.min(MAX, Math.max(0, dragBase.value - e.translationX / colW));
      scrollTo(scrollRef, pos * pageWidth.value, 0, false); // pages track the finger
    })
    .onFinalize(() => {
      if (!dragging.value) return; // never activated → it was a tap
      dragging.value = 0;
      const w = pageWidth.value || 1;
      const target = Math.round(Math.min(MAX, Math.max(0, progress.value)));
      scrollTo(scrollRef, target * w, 0, true); // snap; onScroll eases progress in
      if (onDragSettle) runOnJS(onDragSettle)(target);
      else runOnJS(onTabPress)(target);
    });

  // ponytail: orbs read straight off `progress` (fed by the pager's onScroll at
  // ~60fps). If the ~1-frame scroll round-trip ever shows as lag, drive them off
  // a dedicated dragPos shared value updated in onUpdate.
  return (
    <View pointerEvents="box-none" style={{ height: useTabBarSpace() }}>
      <GestureDetector gesture={pan}>
        {/* Physical LTR row — RTL mirrors the tab order, not the layout. */}
        <View
          style={{
            position: 'absolute',
            left: MARGIN,
            right: MARGIN,
            bottom: bottomGap,
            flexDirection: 'row',
            direction: 'ltr',
            alignItems: 'flex-end',
          }}
        >
          {CLIENT_TABS_ORDERED.map((tab, i) => (
            <TabButton key={tab.name} tab={tab} index={i} progress={progress} onPress={() => onTabPress(i)} />
          ))}
        </View>
      </GestureDetector>
    </View>
  );
}

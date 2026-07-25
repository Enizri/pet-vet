import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { I18nManager, Pressable, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  scrollTo,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { CLIENT_TABS_ORDERED, type Tab } from '@/components/ui/TabBar';
import { expandTabBar, useTabBarCollapsed } from '@/components/ui/TabBarVisibility';
import { t } from '@/lib/i18n';
import { Plus } from '@/lib/icons';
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
const FOLDED = 56; // the plus that stands in for the whole dial when collapsed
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
  collapsed,
  collapseDx,
  onPress,
}: {
  tab: Tab;
  index: number;
  progress: SharedValue<number>;
  // 0 = dial open, 1 = folded into the plus. See PagerTabBar.
  collapsed: SharedValue<number> | null;
  // Distance this orb travels to reach the plus's column.
  collapseDx: number;
  onPress: () => void;
}) {
  const tint = TAB_COLORS[tab.name] ?? TAB_COLORS.home;
  const Icon = tab.Icon;

  // Orb height on the tent — apex at the focused tab, easing down with
  // distance — plus the fold: every orb slides to the plus's column and
  // shrinks out as it collapses.
  const rise = useAnimatedStyle(() => {
    const c = collapsed?.value ?? 0;
    return {
      opacity: 1 - c,
      transform: [
        { translateY: -ARC_RISE * arcRise(Math.abs(index - progress.value)) },
        { translateX: collapseDx * c },
        { scale: 1 - 0.45 * c },
      ],
    };
  });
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
    opacity: (1 - focusBoost(Math.abs(index - progress.value))) * (1 - (collapsed?.value ?? 0)),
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
  const barSpace = useTabBarSpace();
  // Scrolling down folds the five orbs into a single plus on the leading edge;
  // scrolling up — or tapping the plus — opens them back out.
  const collapsed = useTabBarCollapsed();
  // Mirrored to JS purely to hand touches to whichever of the two is showing:
  // pointerEvents isn't animatable, so it needs a render, not a worklet.
  const [folded, setFolded] = useState(false);
  useAnimatedReaction(
    () => (collapsed?.value ?? 0) > 0.5,
    (isFolded, was) => {
      if (isFolded !== was) runOnJS(setFolded)(isFolded);
    },
    [collapsed],
  );
  // Finger travel that advances one tab = one orb column. Drag tracks the pager
  // ~1:1 instead of skipping ahead.
  const colW = (width - 2 * MARGIN) / CLIENT_TABS_ORDERED.length;
  // The plus rests on the row's leading edge: physical left in English, right
  // in Hebrew. The row is drawn LTR whatever the language (RTL mirrors the tab
  // *order*), so the leading column is the last one when the app is RTL.
  const foldIndex = I18nManager.isRTL ? MAX : 0;
  const foldCenterX = MARGIN + colW * (foldIndex + 0.5);
  // Wear the colour of the orb whose column it lands in, so the fold reads as
  // the row collecting into that spot rather than a colour arriving from the
  // far end of the bar.
  const foldTint = TAB_COLORS[CLIENT_TABS_ORDERED[foldIndex].name] ?? TAB_COLORS.home;

  // Plus fades and spins in as the orbs fold away. It's placed by translateX
  // off a centred box — NOT by `left`, which RTL mirrors while the orbs'
  // translateX stays physical; the two disagreed and the fold ran away from the
  // plus in Hebrew. Same primitive for both, so they always meet.
  const plusFx = useAnimatedStyle(() => {
    const c = collapsed?.value ?? 0;
    return {
      opacity: c,
      transform: [{ translateX: foldCenterX - width / 2 }, { scale: 0.4 + 0.6 * c }, { rotate: `${(1 - c) * 135}deg` }],
    };
  });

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
    <View pointerEvents="box-none" style={{ height: barSpace }}>
      <GestureDetector gesture={pan}>
        {/* Physical LTR row — RTL mirrors the tab order, not the layout. */}
        <View
          pointerEvents={folded ? 'none' : 'auto'}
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
            <TabButton
              key={tab.name}
              tab={tab}
              index={i}
              progress={progress}
              collapsed={collapsed}
              collapseDx={colW * (foldIndex - i)}
              onPress={() => onTabPress(i)}
            />
          ))}
        </View>
      </GestureDetector>

      {/* The folded state: one plus where the orbs went. Tapping it opens the
          dial back up so the tabs stay reachable without scrolling up. The box
          spans the bar and centres its child; plusFx slides it to the column. */}
      <Animated.View
        pointerEvents="box-none"
        style={[{ position: 'absolute', bottom: bottomGap, left: 0, right: 0, alignItems: 'center' }, plusFx]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ui.tabBarExpand')}
          disabled={!folded}
          pointerEvents={folded ? 'auto' : 'none'}
          onPress={() => collapsed && expandTabBar(collapsed)}
          style={{
            width: FOLDED,
            height: FOLDED,
            borderRadius: FOLDED / 2,
            backgroundColor: foldTint.base,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: foldTint.glow,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.35,
            shadowRadius: 10,
            elevation: 8,
          }}
        >
          <Plus size={26} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

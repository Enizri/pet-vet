import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  scrollTo,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CLIENT_TABS_ORDERED, type Tab } from '@/components/ui/TabBar';
import { TabIconMap } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

// Dial tab bar: bare 3D icons on a shallow arc, no orb behind them — each icon
// is a Blender render in its own tab hue (assets/images/tabIcons3d, built by
// tools/render-tab-icons.py). Settled focus ~1.5× neighbors, caption under
// every icon but the focused one. The scroll offset is the single
// source of truth: rail drag scrubs the pager, and the dial follows `progress`
// (fed by onScroll), so dial and pages can never desync.
// Positions are physical pixels and stay that way in RTL — Hebrew mirrors the
// *tab order* (CLIENT_TABS_ORDERED) instead, so the dial and the LTR page strip
// scrub the same way. Mirroring the arc alone made the dial run against the swipe.
const R = 360;
const STEP = (18 * Math.PI) / 180; // focus ↔ ±1 spacing
const OUTER_STEP = (12 * Math.PI) / 180; // ±1 ↔ ±2 tighter so outer icons tuck in
const TOP_Y = 96;
const BTN_W = 104;
const CIRCLE = 66;
const CIRCLE_CY = 33;
const RAIL_H = 210;
// One index unit of drag = the on-screen distance between focus and its
// neighbor, so orbs track the finger ~1:1 instead of skipping ahead.
const DRAG_PX = R * Math.sin(STEP);
// Taps activate the nearest orb — the rail is a dedicated gesture surface, so
// no radius cap: capping below the ~111px orb spacing left dead zones where
// taps no-oped or resolved to the neighbor orb.
// Neighbors stay mid-size; focus stays dominant but leaves room for ±2 icon peeks.
const REGULAR_SCALE = 0.98;
const FALL_OFF = 0.08;
const EXTRA_SCALE = 0.52; // settled → ~1.5
const MAX = CLIENT_TABS_ORDERED.length - 1;
// One-shot pop the icon plays when its tab takes focus: squash, overshoot,
// settle — ~430ms end to end.
const ICON_PX = 52;
const CENTER = Math.floor(MAX / 2); // home sits centered; paint order fans out from it

// Colors keyed by tab name so they stay with the feature after order swaps.
// Muted coral→clay→plum sweep — same family as the client palette (theme.ts),
// hue-distinct from each other. `base` is the tint the Lottie icons are built
// from (TAB_HUE in tools/gen-tab-lotties.mjs — keep the two in sync) and the
// color of the focused caption. `glow` is unused now the bloom disc is gone.
const TAB_COLORS: Record<string, { base: string; glow: string }> = {
  messages: { base: '#785070', glow: '#B865A0' }, // deep plum
  appointments: { base: '#B75F74', glow: '#F26B8B' }, // dusty rose
  home: { base: '#C96453', glow: '#FF7A55' }, // dusty coral (matches primary)
  pets: { base: '#B37A57', glow: '#F59A55' }, // muted clay
  more: { base: '#9F7186', glow: '#D488AB' }, // mauve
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

// Height of the transparent→wash ramp above the rail (see TabBarFade). Screen
// adds it to the bottom padding so resting cards sit fully above the fade.
export const TAB_FADE_RAMP = 56;

export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return RAIL_H + Math.max(insets.bottom - 10, 0);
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

// Wash-tone veil behind the dial: cards scrolling under the rail melt into the
// background instead of colliding with the orbs. Rendered under PagerTabBar in
// the pager overlay; pointerEvents none so rail gestures are unaffected.
export function TabBarFade() {
  const { height: winH } = useWindowDimensions();
  const railH = useTabBarSpace();
  const h = railH + TAB_FADE_RAMP;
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
  dragging,
  dragPos,
  focused,
  onActivate,
}: {
  tab: Tab;
  index: number;
  progress: SharedValue<number>;
  // Live finger position during a rail drag, and the flag selecting it over
  // `progress` — so the orb tracks the finger without the onScroll round-trip.
  dragging: SharedValue<number>;
  dragPos: SharedValue<number>;
  // Settled selection (JS state, not the scrub position): drives the one-shot.
  focused: boolean;
  onActivate: () => void;
}) {
  const tint = TAB_COLORS[tab.name] ?? TAB_COLORS.home;
  const art = TabIconMap[tab.name];
  const pop = useSharedValue(1);
  const tilt = useSharedValue(0);

  useEffect(() => {
    if (!focused || !art) return;
    pop.value = withSequence(
      withTiming(0.86, { duration: 90, easing: Easing.out(Easing.quad) }),
      withTiming(1.12, { duration: 150, easing: Easing.out(Easing.back(2)) }),
      withTiming(1, { duration: 190, easing: Easing.out(Easing.quad) }),
    );
    tilt.value = withSequence(
      withTiming(-6, { duration: 90 }),
      withTiming(5, { duration: 150 }),
      withTiming(0, { duration: 190 }),
    );
    // Runs on mount too — that's the "appear" case for the tab you land on.
  }, [focused, art, pop, tilt]);

  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }, { rotate: `${tilt.value}deg` }],
  }));

  const slide = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const off = index - pos;
    const ad = Math.abs(off);
    const boost = focusBoost(ad);
    const theta = dialTheta(off);
    return {
      transform: [
        // Offset from the rail's centre — the box spans the full width and
        // centres its orb, so no left/right anchor is involved and RTL can't
        // flip it (transforms are physical on both platforms).
        { translateX: R * Math.sin(theta) },
        { translateY: TOP_Y + R - R * Math.cos(theta) - CIRCLE_CY },
        { scale: Math.max(0.55, REGULAR_SCALE - ad * FALL_OFF) + boost * EXTRA_SCALE },
      ],
      opacity: Math.max(0.35, 1 - ad / 3.2),
    };
  });
  // Captions ride under every icon except the focused one — at 1.5× it names
  // itself, and the page it opened is already on screen. Fades back in as soon
  // as the icon leaves focus, and thins out with distance.
  const outerLabel = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    const ad = Math.abs(index - pos);
    return { opacity: (1 - focusBoost(ad)) * Math.max(0, 1 - ad / 2.4) };
  });
  const Icon = tab.Icon;
  // Static paint/touch order fanning out from the centered (home) slot. Kept off
  // the animated path — animating zIndex forces a native view re-order per frame.
  const staticZ = 100 - Math.abs(index - CENTER) * 10;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        {
          position: 'absolute',
          // Full-width box, orb centred inside it. left+right are symmetric, so
          // RN's RTL left↔right swap is a no-op here — anchoring on one edge
          // put the whole dial off-screen in RTL on at least one platform.
          left: 0,
          right: 0,
          top: 0,
          alignItems: 'center',
          gap: 10,
          zIndex: staticZ,
          transformOrigin: ['50%', CIRCLE_CY, 0],
        },
        slide,
      ]}
    >
      {/* No orb, no bloom — the icon is the button. Its own baked shadow plate
          does the lifting, so nothing here paints a background. */}
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={tab.label}
        onAccessibilityTap={onActivate}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'activate') onActivate();
        }}
        style={{ width: CIRCLE, height: CIRCLE, alignItems: 'center', justifyContent: 'center' }}
      >
        {art ? (
          <Animated.View style={popStyle}>
            <Image source={art} style={{ width: ICON_PX, height: ICON_PX }} contentFit="contain" />
          </Animated.View>
        ) : (
          <Icon size={30} color={tint.base} strokeWidth={1.9} />
        )}
      </View>
      <Animated.View
        pointerEvents="none"
        style={[{ alignItems: 'center', width: BTN_W, paddingHorizontal: 4 }, outerLabel]}
      >
        <Text
          numberOfLines={2}
          style={{
            fontFamily: fonts.sansMed,
            fontSize: 13,
            lineHeight: 16,
            color: '#6B505F',
            textAlign: 'center',
            letterSpacing: 0.1,
          }}
        >
          {tab.label}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

export function PagerTabBar({
  progress,
  scrollRef,
  pageWidth,
  selected,
  onTabPress,
  onDragSettle,
}: {
  progress: SharedValue<number>;
  scrollRef: AnimatedRef<Animated.ScrollView>;
  pageWidth: SharedValue<number>;
  // Settled page index — the icon one-shot fires off this, not off the scrub.
  selected: number;
  onTabPress: (index: number) => void;
  // Called when dial drag ends on a focused tab (router / active page).
  onDragSettle?: (index: number) => void;
}) {
  const { width } = useWindowDimensions();
  const cx = width / 2;
  const railH = useTabBarSpace();

  const dragBase = useSharedValue(0);
  // While the rail is dragged the dial reads `dragPos` — set straight from the
  // finger each frame — instead of `progress`. `progress` only updates via the
  // pager's onScroll, so driving the dial off it lags the finger by that
  // scroll→event round-trip; `dragPos` removes the lag. Pages still scrub live.
  const dragging = useSharedValue(0);
  const dragPos = useSharedValue(0);

  const pan = Gesture.Pan()
    // Only a clear horizontal slide scrubs; smaller drift is left to the tap.
    .activeOffsetX([-18, 18])
    .failOffsetY([-24, 24])
    .onStart(() => {
      dragBase.value = progress.value;
      dragPos.value = progress.value;
      dragging.value = 1;
    })
    .onUpdate((e) => {
      const pos = Math.min(MAX, Math.max(0, dragBase.value - e.translationX / DRAG_PX));
      dragPos.value = pos; // dial follows the finger this frame
      scrollTo(scrollRef, pos * pageWidth.value, 0, false); // pages track the same pos
    })
    .onFinalize(() => {
      // Never activated → it was a tap; the tap recognizer handles it.
      if (!dragging.value) return;
      const w = pageWidth.value || 1;
      const target = Math.round(Math.min(MAX, Math.max(0, dragPos.value)));
      // Hand the dial back to `progress`; the settle animation's onScroll eases
      // it to the target (dragPos ≈ progress here, so the handoff is seamless).
      dragging.value = 0;
      scrollTo(scrollRef, target * w, 0, true);
      if (onDragSettle) runOnJS(onDragSettle)(target);
      else runOnJS(onTabPress)(target);
    });

  // Taps get their own recognizer, raced against the pan. A tap that drifts a
  // few px still lands on the aimed orb instead of activating the pan and
  // rounding back to the current page (what made presses skip / no-op before).
  const tap = Gesture.Tap()
    .maxDistance(18)
    .onEnd((e) => {
      // Nearest orb center (same arc math as rendering); no cap — see above.
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i <= MAX; i++) {
        const orbX = cx + R * Math.sin(dialTheta(i - progress.value));
        const d = Math.abs(e.x - orbX);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      runOnJS(onTabPress)(best);
    });

  return (
    <GestureDetector gesture={Gesture.Race(pan, tap)}>
      {/* overflow visible so colored orb glows aren't clipped into a hard line
          against the screen wash — rail stays transparent and blended. */}
      <View style={{ height: railH, overflow: 'visible' }}>
        {CLIENT_TABS_ORDERED.map((tab, i) => (
          <TabButton
            key={tab.name}
            tab={tab}
            index={i}
            progress={progress}
            dragging={dragging}
            dragPos={dragPos}
            focused={selected === i}
            onActivate={() => onTabPress(i)}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

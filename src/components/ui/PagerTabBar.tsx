import { LinearGradient } from 'expo-linear-gradient';
import { Text, useWindowDimensions, View } from 'react-native';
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

// Dial tab bar matching the parking-style dial: solid colored orbs on a shallow
// arc. Settled focus ~2× neighbors — soft colored halo, label inside the circle.
// Neighbors: icon in circle + caption underneath. The scroll offset is the single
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
const GLOW = CIRCLE * 2.4; // bloom gradient disc diameter (aura spread)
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
const CENTER = Math.floor(MAX / 2); // home sits centered; paint order fans out from it

// Colors keyed by tab name so they stay with the feature after order swaps.
// Muted coral→clay→plum sweep — same family as the client palette (theme.ts),
// all deep enough for the white icons (≥ ~3:1) and hue-distinct from neighbors.
// glow is a brighter sibling of base: the focused orb's bloom disc + shadow use
// it, so the resting dial stays muted while the focused orb visibly shines.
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
  onActivate,
}: {
  tab: Tab;
  index: number;
  progress: SharedValue<number>;
  // Live finger position during a rail drag, and the flag selecting it over
  // `progress` — so the orb tracks the finger without the onScroll round-trip.
  dragging: SharedValue<number>;
  dragPos: SharedValue<number>;
  // Screen-reader activation only — touch taps are hit-tested by the rail gesture.
  onActivate: () => void;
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
  // Focus bloom. Animating shadowRadius/shadowOpacity per frame re-rasterizes the
  // shadow every frame — the main jank source. Instead: a disc with a FIXED soft
  // shadow sits behind the orb and only its opacity fades in on focus (GPU-cheap).
  const halo = useAnimatedStyle(() => {
    const pos = dragging.value ? dragPos.value : progress.value;
    return { opacity: focusBoost(Math.abs(index - pos)) };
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
      {/* Radial-gradient bloom behind the orb; only its opacity animates.
          A gradient (not a shadow) so the tinted aura renders identically on
          iOS and Android and the falloff is tunable via the stops. */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: 0,
            right: 0,
            top: (CIRCLE - GLOW) / 2,
            height: GLOW,
            alignItems: 'center',
          },
          halo,
        ]}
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
        accessible
        accessibilityRole="button"
        accessibilityLabel={tab.label}
        onAccessibilityTap={onActivate}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'activate') onActivate();
        }}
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
          elevation: 14,
        }}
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
  onTabPress,
  onDragSettle,
}: {
  progress: SharedValue<number>;
  scrollRef: AnimatedRef<Animated.ScrollView>;
  pageWidth: SharedValue<number>;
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
            onActivate={() => onTabPress(i)}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

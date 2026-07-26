import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  makeMutable,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Screen } from '@/components/ui/Screen';
import { colors, radius as themeRadius } from '@/lib/theme';

// The sweep every placeholder on screen shares — 0→1 is one pass of the
// highlight, right to left. One module-level value with one repeating timing,
// refcounted by mount: the version of this that got removed ran its own
// withRepeat per pill, so a page with five of them started five loops.
const sweep = makeMutable(0);
let live = 0;
let startTimer: ReturnType<typeof setTimeout> | null = null;

// Matches the prototype's `shimmer 1.5s linear infinite`.
const SWEEP_MS = 1500;
// Deliberately late to start, which the prototype gets for free by not opening a
// skeleton until the sheet has grown. Two reasons: a load that answers quickly
// never flashes an animation at all, and nothing is looping during the first
// frames of an arrival transition.
const SWEEP_DELAY = 420;

// Refcount, so the loop exists only while something is actually waiting. Ending
// it matters more than starting it: an orphaned withRepeat runs for the life of
// the app.
function useSweep() {
  useEffect(() => {
    live += 1;
    if (live === 1 && !startTimer) {
      startTimer = setTimeout(() => {
        startTimer = null;
        if (live === 0) return;
        sweep.value = withRepeat(withTiming(1, { duration: SWEEP_MS, easing: Easing.linear }), -1, false);
      }, SWEEP_DELAY);
    }
    return () => {
      live -= 1;
      if (live > 0) return;
      if (startTimer) {
        clearTimeout(startTimer);
        startTimer = null;
      }
      cancelAnimation(sweep);
      sweep.value = 0;
    };
  }, []);
}

// Placeholder bar for a value that hasn't arrived yet: a tinted pill with a
// highlight passing across it. Used where a screen paints from what it already
// has and one or two lines are still in flight — a placeholder says "coming"
// where a blank says "empty" and a late-arriving string just pops.
//
// The prototype does this with `background-size: 300%` and an animated
// background-position; the same thing here is a gradient laid out three times the
// pill's width and translated by two of them, so the band at 37% crosses the
// visible third exactly once per pass.
export function Skeleton({
  width = 90,
  height = 11,
  radius = 6,
}: {
  width?: number;
  height?: number;
  radius?: number;
}) {
  useSweep();
  // +W to −2W, a full 3W sweep: the band sits at 1.11W inside the gradient, so it
  // starts just off the right edge of the visible third and ends just off the left.
  // A 2W range would leave it partly in frame at rest and jump on each repeat.
  const band = useAnimatedStyle(() => ({
    transform: [{ translateX: width - 3 * width * sweep.value }],
  }));

  return (
    <View
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor: colors.borderAlt,
        overflow: 'hidden',
      }}
    >
      <Animated.View style={[{ width: width * 3, height }, band]}>
        <LinearGradient
          colors={[colors.borderAlt, colors.cardAlt, colors.borderAlt]}
          locations={[0.25, 0.37, 0.63]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ width: '100%', height: '100%' }}
        />
      </Animated.View>
    </View>
  );
}

// Card-shaped placeholders standing in for content that hasn't arrived: the
// page's own blocks, greyed and breathing, rather than a spinner over an empty
// screen. `shapes` is their heights top to bottom, so each caller describes its
// own layout instead of this growing a variant per screen.
//
// Sized for a screen's standard 20px page padding; put it inside that padding.
export function SkeletonBlocks({ shapes }: { shapes: number[] }) {
  const { width } = useWindowDimensions();

  return (
    <>
      {shapes.map((height, i) => (
        <Skeleton
          key={i}
          width={width - 40}
          height={height}
          // Big blocks are cards, short ones are rows — the same corner
          // language as GlassCard vs the record rows.
          radius={height > 90 ? themeRadius.xxl : 16}
        />
      ))}
    </>
  );
}

// The whole-screen version, for a screen that has nothing on it yet. Drop-in
// for <Loading />, but deliberately leaves the tab bar up (Loading asks the
// pager to hide it) — the point is that the screen is already here and filling
// in. In the real Screen, so the blocks sit exactly where the content will.
// Use SkeletonBlocks instead below a header, which has eaten the inset.
export function SkeletonScreen({ shapes }: { shapes: number[] }) {
  return (
    <Screen stagger={false} scrollEnabled={false}>
      <View style={{ gap: 12 }}>
        <SkeletonBlocks shapes={shapes} />
      </View>
    </Screen>
  );
}

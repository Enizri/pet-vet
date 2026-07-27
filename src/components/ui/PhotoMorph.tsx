import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { petPlaceholderImage } from '@/lib/assets';
import { colors, radius } from '@/lib/theme';

export type MorphRect = { x: number; y: number; w: number; h: number; r: number };
type Morph = {
  uri?: string;
  species: string;
  from: MorphRect;
  // Geometry of the page being opened: hero photo height, the seam where the
  // content card rides up over it, and the height of the photo→page wash at
  // the hero's bottom — so the sheet's final frame is a pixel-copy of the
  // profile's skeleton state and the dissolve is invisible.
  heroH: number;
  seam: number;
  fadeH: number;
};

// The card-to-page choreography (Kestrel "Card Expansion" prototype): the tile
// becomes the page. One sheet lifts off the card's rect and grows to full
// bleed; the hero photo stretches with it while a clean detail panel rides up
// underneath; the real page mounts hidden behind, and the sheet dissolves to
// its content floating in. The panel is deliberately empty — an earlier cut
// streamed a skeleton up here, and its shimmer flashing out under the
// dissolve read as a stutter over the content's entrance.
// MD3 standard curve: zero velocity at frame one, long deceleration — the
// sheet is picked up, not launched. (A max-velocity-at-start curve here is
// what read as a splash.)
const GROW_MS = { duration: 620, easing: Easing.bezier(0.2, 0, 0, 1) };
const DISSOLVE_MS = { duration: 160, easing: Easing.out(Easing.quad) };

const AnimatedImage = Animated.createAnimatedComponent(Image);

let fire: ((m: Morph) => void) | null = null;

// Fire-and-forget: no-op if the layer isn't mounted. The route push should
// follow immediately; the sheet covers the transition underneath.
export function morphPhoto(m: Morph) {
  fire?.(m);
}

// Mounted once at the root, above the navigator. Renders nothing at rest.
export function PhotoMorphLayer() {
  const { width, height } = useWindowDimensions();
  const [m, setM] = useState<Morph | null>(null);
  const p = useSharedValue(0);
  const fade = useSharedValue(1);

  useEffect(() => {
    fire = (next) => {
      p.value = 0;
      fade.value = 1;
      setM(next);
      p.value = withTiming(1, GROW_MS, (grown) => {
        if (grown) {
          fade.value = withTiming(0, DISSOLVE_MS, (done) => {
            if (done) runOnJS(setM)(null);
          });
        }
      });
    };
    return () => {
      fire = null;
    };
  }, [p, fade]);

  // Depth behind the lifting sheet, gone by the time the sheet is full bleed.
  const scrimFx = useAnimatedStyle(() => {
    if (!m) return { opacity: 0 };
    return { opacity: fade.value * interpolate(p.value, [0, 0.5], [0, 0.3], Extrapolation.CLAMP) };
  }, [m]);

  const sheetFx = useAnimatedStyle(() => {
    if (!m) return { opacity: 0 };
    return {
      // Soft pickup: the sheet crossfades in over the real card during the
      // first ~8% of the grow, while the geometry has barely moved — the
      // card's caption melts away under it instead of vanishing on frame one.
      opacity: fade.value * interpolate(p.value, [0, 0.08], [0, 1], Extrapolation.CLAMP),
      left: interpolate(p.value, [0, 1], [m.from.x, 0]),
      top: interpolate(p.value, [0, 1], [m.from.y, 0]),
      width: interpolate(p.value, [0, 1], [m.from.w, width]),
      height: interpolate(p.value, [0, 1], [m.from.h, height]),
      borderRadius: interpolate(p.value, [0, 1], [m.from.r, 0]),
    };
  }, [m, width, height]);

  // The clip window the photo shows through: card-height at the start,
  // stretching into the hero's band.
  const heroFx = useAnimatedStyle(() => {
    if (!m) return {};
    return { height: interpolate(p.value, [0, 1], [m.from.h, m.heroH]) };
  }, [m]);

  // The photo itself never relayouts: it sits at its final hero size and rides
  // a pure transform — uniform cover-scale for the window's current size,
  // centred in it. Animating the image's box instead (the first cut) re-laid
  // it out and re-fit the bitmap every frame, which is what stuttered.
  const imgFx = useAnimatedStyle(() => {
    if (!m) return {};
    const w = interpolate(p.value, [0, 1], [m.from.w, width]);
    const h = interpolate(p.value, [0, 1], [m.from.h, m.heroH]);
    return {
      transform: [
        { translateX: (w - width) / 2 },
        { translateY: (h - m.heroH) / 2 },
        { scale: Math.max(w / width, h / m.heroH) },
      ],
    };
  }, [m, width]);

  // The page's photo→card wash arrives late in the grow, so the sheet's final
  // frame already wears it and the dissolve has nothing left to pop in.
  const seamFx = useAnimatedStyle(() => {
    if (!m) return { opacity: 0 };
    return { opacity: interpolate(p.value, [0.55, 0.9], [0, 1], Extrapolation.CLAMP) };
  }, [m]);

  // The detail area streams up under the hero a beat into the grow — the
  // prototype's body: rises 16px, fades in, lands at the card seam.
  const bodyFx = useAnimatedStyle(() => {
    if (!m) return {};
    return {
      top: interpolate(p.value, [0, 1], [m.from.h, m.seam]),
      opacity: interpolate(p.value, [0.18, 0.6], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(p.value, [0.18, 0.8], [16, 0], Extrapolation.CLAMP) }],
    };
  }, [m]);

  if (!m) return null;
  const source = m.uri ? { uri: m.uri } : petPlaceholderImage[m.species];

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 1000, elevation: 1000 }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.ink }, scrimFx]} />
      {/* No drop shadow: a soft shadow repainted every frame on a resizing
          rect is the single most expensive part of the grow, and the scrim
          already lifts the sheet off the page. */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            overflow: 'hidden',
            backgroundColor: colors.bg,
          },
          sheetFx,
        ]}
      >
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' }, heroFx]}>
          {source ? (
            <AnimatedImage
              source={source}
              // Fixed box = one decode, at exactly this resolution; imgFx moves
              // it, nothing ever re-fits.
              style={[{ position: 'absolute', top: 0, left: 0, width, height: m.heroH }, imgFx]}
              contentFit="cover"
              cachePolicy="memory-disk"
              priority="high"
            />
          ) : null}
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: m.fadeH }, seamFx]}
          >
            <LinearGradient colors={['transparent', colors.bg]} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </Animated.View>
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: colors.bg,
              borderTopLeftRadius: radius.xxl,
              borderTopRightRadius: radius.xxl,
              overflow: 'hidden',
            },
            bodyFx,
          ]}
        />
      </Animated.View>
    </Animated.View>
  );
}

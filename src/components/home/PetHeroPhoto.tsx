import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useContext, useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { petPlaceholderImage } from '@/lib/assets';
import { Paw } from '@/lib/icons';
import { colors } from '@/lib/theme';
import type { Pet } from '@/lib/types';
import { PageActiveContext } from '@/lib/useLoad';

// Photo hero. Full-bleed under the status bar — no overflow+radius clip on the
// outer shell (that draws an iOS hairline under the Dynamic Island). Bottom
// dissolves into the screen wash instead of a hard rounded card edge.
const SLIDE_MS = 5000;
const FADE_MS = 900;
// Shorter hero so the cards below peek above the dial at rest.
export const HERO_H = 360;
// Nudge the photo down within the hero. Must stay ≤ the scale-1.1 overflow
// (HERO_H*0.05 = 18px) so the shift never exposes a gap at the top.
const IMG_SHIFT = 14;

// Linear mix of two #RRGGBB colors → [r, g, b].
function mixRgb(a: string, b: string, t: number): [number, number, number] {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return [ch(16), ch(8), ch(0)];
}

export function PetHeroPhoto({ pet, onViewProfile }: { pet: Pet; onViewProfile: () => void }) {
  // Gallery slideshow: photo_urls in order, legacy single photo_url as fallback.
  const photos = pet.photo_urls?.length ? pet.photo_urls : pet.photo_url ? [pet.photo_url] : [];
  const [index, setIndex] = useState(0);
  // Pager keeps every page mounted — pause the slideshow (interval + image
  // crossfades) while home isn't the focused page.
  const active = useContext(PageActiveContext);
  useEffect(() => {
    if (!active || photos.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % photos.length), SLIDE_MS);
    return () => clearInterval(timer);
  }, [photos.length, active]);
  const source = photos.length ? { uri: photos[index % photos.length] } : petPlaceholderImage[pet.species];

  // Sample the ScreenBackground wash ([bg → promoBg] over the first 55% of the
  // screen) at the hero's bottom edge, so the dissolve lands on the exact tone
  // painted behind the content there — no seam, on any screen height.
  const { height: winH } = useWindowDimensions();
  const [wr, wg, wb] = mixRgb(colors.bg, colors.promoBg, Math.min(1, HERO_H / winH / 0.55));
  const washTone = (a: number) => `rgba(${wr},${wg},${wb},${a})`;

  return (
    <Pressable
      onPress={onViewProfile}
      style={{
        // bleed across Screen's 20px horizontal padding; sits flush under the status bar
        marginHorizontal: -20,
        // Pull 2px above the scroll origin so any compositor edge sits under the
        // status-bar chrome, not as a visible line below the Dynamic Island.
        marginTop: -2,
        // Tall editorial hero — content rides up over its lower half through
        // the dissolve below.
        height: HERO_H,
        backgroundColor: colors.cardAlt,
      }}
    >
      {source ? (
        // cover fills the whole block edge-to-edge (crops to fit, no blur bars).
        // scale 1.1 oversizes it so the downward shift stays covered — no top gap.
        <Image
          source={source}
          style={[StyleSheet.absoluteFill, { transform: [{ translateY: IMG_SHIFT }, { scale: 1.1 }] }]}
          contentFit="cover"
          transition={FADE_MS}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Paw size={64} color={colors.sand} />
        </View>
      )}
      {/* Tall soft dissolve into ScreenBackground wash. Fully opaque at the
          hero's edge (hides the photo's hard cut), then overhangs 14px below
          it fading back out — the sampled-tone → true-background handoff is
          spread over that overhang instead of one pixel row, so no hairline
          even where the wash's radial glows shift the real tone slightly. */}
      <LinearGradient
        colors={[washTone(0), washTone(0.12), washTone(0.38), washTone(0.7), washTone(0.92), washTone(1), washTone(0)]}
        locations={[0, 0.27, 0.5, 0.68, 0.82, 0.91, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: -14, height: 154 }}
        pointerEvents="none"
      />
    </Pressable>
  );
}

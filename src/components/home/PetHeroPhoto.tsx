import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useContext, useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { petPlaceholderImage } from '@/lib/assets';
import { Paw } from '@/lib/icons';
import { colors } from '@/lib/theme';
import type { Pet } from '@/lib/types';
import { PageActiveContext } from '@/lib/useLoad';

// Photo hero. Full-bleed under the status bar, ending in a wide rounded sweep —
// the screen wash shows through the corner cutouts, so the "sheet" below needs
// no matching fill and there's no seam to tune.
const SLIDE_MS = 5000;
const FADE_MS = 900;
// Bottom edge lands just past the screen's midpoint — the greeting sits under
// it and the cards below stay reachable by scroll.
export const HERO_H = 448;
// Nudge the photo down within the hero. Must stay ≤ the scale-1.1 overflow
// (HERO_H*0.05 = 18px) so the shift never exposes a gap at the top.
const IMG_SHIFT = 14;
// Bottom sweep. Only the clip layer is rounded — an overflow+radius clip on the
// outer shell draws an iOS hairline under the Dynamic Island, so that layer
// starts 2px above the shell and the square top edge hides in status-bar chrome.
const SWEEP = 38;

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
  // screen) at the hero's bottom edge, so the photo dissolves into the exact
  // tone painted behind the content there — no seam, on any screen height.
  const { height: winH } = useWindowDimensions();
  const [wr, wg, wb] = mixRgb(colors.bg, colors.promoBg, Math.min(1, HERO_H / winH / 0.55));
  const washTone = (a: number) => `rgba(${wr},${wg},${wb},${a})`;

  return (
    <Pressable
      onPress={onViewProfile}
      style={{
        // bleed across Screen's 20px horizontal padding; sits flush under the status bar
        marginHorizontal: -20,
        height: HERO_H,
      }}
    >
      <View
        style={{
          // Extends 2px above the shell so the clip's square top edge lands
          // under the status bar rather than as a line below the Dynamic Island.
          position: 'absolute',
          top: -2,
          left: 0,
          right: 0,
          bottom: 0,
          borderBottomLeftRadius: SWEEP,
          borderBottomRightRadius: SWEEP,
          overflow: 'hidden',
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
        {/* Photo dissolves into the wash before the sweep cuts it — inside the
            clip, so the fade follows the rounded corners instead of squaring
            them off. Fully opaque at the bottom edge, hiding the hard cut. */}
        <LinearGradient
          colors={[washTone(0), washTone(0.14), washTone(0.42), washTone(0.74), washTone(0.93), washTone(1)]}
          locations={[0, 0.3, 0.53, 0.72, 0.87, 1]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 140 }}
          pointerEvents="none"
        />
      </View>
    </Pressable>
  );
}

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeroChip } from '@/components/home/HeroChip';
import { petPlaceholderImage } from '@/lib/assets';
import { t } from '@/lib/i18n';
import { Paw } from '@/lib/icons';
import { prefetchPetProfile } from '@/lib/petProfileData';
import { colors } from '@/lib/theme';
import type { Pet } from '@/lib/types';
import { usePageVisible } from '@/lib/useLoad';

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

// #RRGGBB → [r, g, b].
function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Shared by the photo and the 3D hero so the sweep and the wash stay one shape.
export function HeroFrame({ children, overlay }: { children: ReactNode; overlay?: ReactNode }) {
  const [wr, wg, wb] = hexRgb(colors.bg);
  const washTone = (a: number) => `rgba(${wr},${wg},${wb},${a})`;
  return (
    <View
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
        {children}
        {/* Dissolves into the wash before the sweep cuts it — inside the clip,
            so the fade follows the rounded corners instead of squaring them
            off. Fully opaque at the bottom edge, hiding the hard cut. */}
        <LinearGradient
          colors={[washTone(0), washTone(0.14), washTone(0.42), washTone(0.74), washTone(0.93), washTone(1)]}
          locations={[0, 0.3, 0.53, 0.72, 0.87, 1]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 140 }}
          pointerEvents="none"
        />
      </View>
      {overlay}
    </View>
  );
}

export function PetHeroPhoto({
  pet,
  onViewProfile,
  onShow3D,
}: {
  pet: Pet;
  onViewProfile: () => void;
  onShow3D?: () => void;
}) {
  // Gallery slideshow: photo_urls in order, legacy single photo_url as fallback.
  const photos = pet.photo_urls?.length ? pet.photo_urls : pet.photo_url ? [pet.photo_url] : [];
  const [index, setIndex] = useState(0);
  // Pager keeps every page mounted — pause the slideshow (interval + image
  // crossfades) whenever the user isn't looking at this.
  const visible = usePageVisible();

  useEffect(() => {
    if (!visible || photos.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % photos.length), SLIDE_MS);
    return () => clearInterval(timer);
  }, [photos.length, visible]);
  const uri = photos.length ? photos[index % photos.length] : undefined;
  const source = uri ? { uri } : petPlaceholderImage[pet.species];

  // Start the profile fetch and the photo decode on press-in, so the pushed
  // screen has its data by the time it arrives.
  function warm() {
    prefetchPetProfile(pet.id);
    if (uri) Image.prefetch(uri);
  }

  const insets = useSafeAreaInsets();

  return (
    <HeroFrame
      overlay={onShow3D ? <HeroChip label={t('home.show3d')} onPress={onShow3D} top={insets.top + 10} /> : undefined}
    >
      <Pressable onPressIn={warm} onPress={onViewProfile} style={StyleSheet.absoluteFill}>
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
      </Pressable>
    </HeroFrame>
  );
}

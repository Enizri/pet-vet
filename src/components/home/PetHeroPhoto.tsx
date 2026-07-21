import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { petPlaceholderImage } from '@/lib/assets';
import { ageString } from '@/lib/format';
import { t } from '@/lib/i18n';
import { Paw } from '@/lib/icons';
import { colors, fonts, glass, radius } from '@/lib/theme';
import type { Pet } from '@/lib/types';

// Photo hero. Full-bleed under the status bar — no overflow+radius clip on the
// outer shell (that draws an iOS hairline under the Dynamic Island). Bottom
// dissolves into the screen wash instead of a hard rounded card edge.
const SLIDE_MS = 5000;
const FADE_MS = 900;
const HERO_H = 400;

// Linear mix of two #RRGGBB colors → [r, g, b].
function mixRgb(a: string, b: string, t: number): [number, number, number] {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return [ch(16), ch(8), ch(0)];
}

export function PetHeroPhoto({
  pet,
  onViewProfile,
  scrollY,
}: {
  pet: Pet;
  onViewProfile: () => void;
  // Scroll offset of the surrounding Screen — drives the title reveal.
  scrollY?: SharedValue<number>;
}) {
  // Gallery slideshow: photo_urls in order, legacy single photo_url as fallback.
  const photos = pet.photo_urls?.length ? pet.photo_urls : pet.photo_url ? [pet.photo_url] : [];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (photos.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % photos.length), SLIDE_MS);
    return () => clearInterval(timer);
  }, [photos.length]);
  const source = photos.length ? { uri: photos[index % photos.length] } : petPlaceholderImage[pet.species];

  // Sample the ScreenBackground wash ([bg → promoBg] over the first 55% of the
  // screen) at the hero's bottom edge, so the dissolve lands on the exact tone
  // painted behind the content there — no seam, on any screen height.
  const { height: winH } = useWindowDimensions();
  const [wr, wg, wb] = mixRgb(colors.bg, colors.promoBg, Math.min(1, HERO_H / winH / 0.55));
  const washTone = (a: number) => `rgba(${wr},${wg},${wb},${a})`;

  // Name + chip live top-leading over the photo, hidden at rest; scrolling
  // down fades/slides them in (clean photo first, identity on intent).
  const insets = useSafeAreaInsets();
  const titleFx = useAnimatedStyle(() => {
    if (!scrollY) return { opacity: 1, transform: [{ translateY: 0 }] };
    const v = scrollY.value;
    return {
      opacity: interpolate(v, [25, 100], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(v, [25, 100], [16, 0], Extrapolation.CLAMP) }],
    };
  });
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
        <>
          {/* blurred cover copy fills the card so the contained photo has no empty
              bars; transition crossfades both layers when the slideshow advances */}
          <Image
            source={source}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            blurRadius={18}
            transition={FADE_MS}
          />
          <Image source={source} style={StyleSheet.absoluteFill} contentFit="contain" transition={FADE_MS} />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Paw size={64} color={colors.sand} />
        </View>
      )}
      {/* Title scrim — soft plum-dark from the top, under the reveal block */}
      <LinearGradient
        colors={['rgba(42,30,38,0.42)', 'rgba(42,30,38,0)']}
        locations={[0, 1]}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 190 }}
        pointerEvents="none"
      />
      {/* Tall soft dissolve into ScreenBackground wash, ending on the sampled
          wash tone at this exact edge — photo and page melt together. */}
      <LinearGradient
        colors={[washTone(0), washTone(0.3), washTone(0.8), washTone(1)]}
        locations={[0, 0.5, 0.82, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 }}
        pointerEvents="none"
      />
      {photos.length > 1 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: 132,
            flexDirection: 'row',
            gap: 5,
          }}
        >
          {photos.map((url, i) => (
            <View
              key={url}
              style={{
                width: i === index ? 16 : 5,
                height: 5,
                borderRadius: 3,
                backgroundColor: i === index ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.45)',
              }}
            />
          ))}
        </View>
      ) : null}
      <Animated.View style={[{ position: 'absolute', start: 20, end: 20, top: insets.top + 12 }, titleFx]}>
        <Text
          style={{
            fontFamily: fonts.serif,
            fontSize: 34,
            color: '#fff',
            textShadowColor: 'rgba(43,24,38,0.55)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 6,
          }}
        >
          {pet.name}
        </Text>
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 12.5,
            color: 'rgba(255,255,255,0.95)',
            marginTop: 4,
            textShadowColor: 'rgba(43,24,38,0.55)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 4,
          }}
        >
          {[pet.breed, ageString(pet.birthdate)].filter(Boolean).join(' • ')}
        </Text>
        <ViewProfileChip />
      </Animated.View>
    </Pressable>
  );
}

function ViewProfileChip() {
  const chipStyle = {
    marginTop: 12,
    alignSelf: 'flex-start' as const,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden' as const,
  };
  const label = (
    <Text
      style={{
        fontFamily: fonts.sansBold,
        fontSize: 10,
        letterSpacing: 1.3,
        color: colors.cream,
      }}
    >
      {t('home.viewProfile')}
    </Text>
  );

  if (isLiquidGlassAvailable()) {
    return (
      <GlassView glassEffectStyle="clear" tintColor={glass.tint} colorScheme="dark" style={chipStyle}>
        {label}
      </GlassView>
    );
  }

  return <View style={[chipStyle, { backgroundColor: 'rgba(43,24,38,0.5)' }]}>{label}</View>;
}

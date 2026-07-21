import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { petPlaceholderImage } from '@/lib/assets';
import { ageString } from '@/lib/format';
import { t } from '@/lib/i18n';
import { Paw } from '@/lib/icons';
import { colors, fonts, glass, gradients, radius } from '@/lib/theme';
import type { Pet } from '@/lib/types';

// Photo hero. Full-bleed under the status bar — no overflow+radius clip on the
// outer shell (that draws an iOS hairline under the Dynamic Island). Bottom
// dissolves into the screen wash instead of a hard rounded card edge.
const SLIDE_MS = 5000;
const FADE_MS = 900;

export function PetHeroPhoto({ pet, onViewProfile }: { pet: Pet; onViewProfile: () => void }) {
  // Gallery slideshow: photo_urls in order, legacy single photo_url as fallback.
  const photos = pet.photo_urls?.length ? pet.photo_urls : pet.photo_url ? [pet.photo_url] : [];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (photos.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % photos.length), SLIDE_MS);
    return () => clearInterval(timer);
  }, [photos.length]);
  const source = photos.length ? { uri: photos[index % photos.length] } : petPlaceholderImage[pet.species];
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
        height: 400,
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
      {/* Title scrim */}
      <LinearGradient
        colors={[...gradients.scrim]}
        locations={[...gradients.scrimLocations]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '58%' }}
        pointerEvents="none"
      />
      {/* Tall soft dissolve into ScreenBackground wash. Fades to promoBg, not
          bg: the shared wash gradient has already warmed to that tone at the
          hero's bottom edge (~47% down the screen), so photo and page melt
          together with no tonal seam. */}
      <LinearGradient
        colors={['rgba(239,230,226,0)', 'rgba(239,230,226,0.45)', 'rgba(239,230,226,0.85)', colors.promoBg]}
        locations={[0, 0.45, 0.75, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 240 }}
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
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 148 }}>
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
      </View>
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

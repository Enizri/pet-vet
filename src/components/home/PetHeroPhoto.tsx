import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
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
export function PetHeroPhoto({ pet, onViewProfile }: { pet: Pet; onViewProfile: () => void }) {
  const source = pet.photo_url ? { uri: pet.photo_url } : petPlaceholderImage[pet.species];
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
          {/* blurred cover copy fills the card so the contained photo has no empty bars */}
          <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={18} />
          <Image source={source} style={StyleSheet.absoluteFill} contentFit="contain" />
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
      {/* Tall soft dissolve into ScreenBackground wash — the photo melts into
          the page over ~half its height, no card edge. */}
      <LinearGradient
        colors={['rgba(247,243,242,0)', 'rgba(247,243,242,0.55)', colors.bg]}
        locations={[0, 0.55, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 190 }}
        pointerEvents="none"
      />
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

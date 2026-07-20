import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { petPlaceholderImage } from '@/lib/assets';
import { ageString } from '@/lib/format';
import { t } from '@/lib/i18n';
import { Paw } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Pet } from '@/lib/types';

// Photo hero card. Tapping opens the profile.
export function PetHeroPhoto({ pet, onViewProfile }: { pet: Pet; onViewProfile: () => void }) {
  const source = pet.photo_url ? { uri: pet.photo_url } : petPlaceholderImage[pet.species];
  return (
    <Pressable
      onPress={onViewProfile}
      style={{
        // bleed across Screen's 20px horizontal padding; sits flush under the status bar
        marginHorizontal: -20,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        overflow: 'hidden',
        height: 420,
        backgroundColor: colors.cardAlt,
      }}
    >
      {source ? (
        <>
          {/* blurred cover copy fills the card so the contained photo has no empty bars */}
          <Image
            source={source}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
            contentFit="cover"
            blurRadius={18}
          />
          <Image source={source} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="contain" />
        </>
      ) : (
        <View
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Paw size={64} color={colors.sand} />
        </View>
      )}
      {/* no scrim — text stays legible via shadow so the photo keeps its colors */}
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 18 }}>
        <Text
          style={{
            fontFamily: fonts.serif,
            fontSize: 34,
            color: '#fff',
            textShadowColor: 'rgba(20,18,12,0.75)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 8,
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
            textShadowColor: 'rgba(20,18,12,0.75)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 6,
          }}
        >
          {[pet.breed, ageString(pet.birthdate)].filter(Boolean).join(' • ')}
        </Text>
        <View
          style={{
            marginTop: 12,
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: 'rgba(20,18,12,0.5)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.28)',
            paddingVertical: 9,
            paddingHorizontal: 16,
            borderRadius: 30,
          }}
        >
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
        </View>
      </View>
    </Pressable>
  );
}

import { Image } from 'expo-image';
import { Pressable, ScrollView, View } from 'react-native';
import { petPlaceholderImage } from '@/lib/assets';
import { Paw } from '@/lib/icons';
import { colors } from '@/lib/theme';
import type { Pet } from '@/lib/types';

const SIZE = 72;

// Ringed pet portraits, scrolling edge to edge. One pet needs no picker — the
// hero above already is that pet.
export function PetCircleRow({ pets, onPress }: { pets: Pet[]; onPress: (pet: Pet) => void }) {
  if (pets.length < 2) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // bleed past Screen's padding so the row runs off both edges
      style={{ marginHorizontal: -20, marginTop: 20 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
    >
      {pets.map((pet) => {
        const photo = pet.photo_urls?.length ? pet.photo_urls[0] : pet.photo_url;
        const source = photo ? { uri: photo } : petPlaceholderImage[pet.species];
        return (
          <Pressable
            key={pet.id}
            onPress={() => onPress(pet)}
            style={{
              width: SIZE,
              height: SIZE,
              borderRadius: SIZE / 2,
              borderWidth: 1.5,
              borderColor: colors.tan,
              padding: 3,
              backgroundColor: colors.card,
            }}
          >
            <View
              style={{
                flex: 1,
                borderRadius: SIZE / 2,
                overflow: 'hidden',
                backgroundColor: colors.cardAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {source ? (
                <Image source={source} style={{ width: '100%', height: '100%' }} contentFit="cover" />
              ) : (
                <Paw size={24} color={colors.sand} />
              )}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

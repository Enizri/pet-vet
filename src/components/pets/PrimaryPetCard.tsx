import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { InfoCell } from '@/components/pets/InfoCell';
import { ageString, formatLongDate } from '@/lib/format';
import { CareIconMap, ChevronRight, Heart, Paw, Scale } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Pet } from '@/lib/types';

const ShieldCheck = CareIconMap.shieldcheck;

export function PrimaryPetCard({
  pet,
  lastVisit,
  onViewProfile,
}: {
  pet: Pet;
  lastVisit: string | null;
  onViewProfile: () => void;
}) {
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        {pet.photo_url ? (
          <Image
            source={{ uri: pet.photo_url }}
            style={{ width: 86, height: 86, borderRadius: 20, backgroundColor: colors.cardAlt }}
            contentFit="cover"
          />
        ) : (
          <View
            style={{
              width: 86,
              height: 86,
              borderRadius: 20,
              backgroundColor: colors.cardAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Paw size={34} color={colors.sand} />
          </View>
        )}
        <View style={{ flex: 1, paddingTop: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 25, color: colors.ink }}>
              {pet.name}
            </Text>
            <Paw size={15} color={colors.tan} />
          </View>
          <Text
            style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 4 }}
          >
            {pet.breed}
          </Text>
          <Text
            style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, marginTop: 1 }}
          >
            {[
              ageString(pet.birthdate),
              pet.sex,
              pet.spayed ? (pet.sex === 'Male' ? 'Neutered' : 'Spayed') : null,
            ]
              .filter(Boolean)
              .join(' • ')}
          </Text>
          <View style={{ marginTop: 9, alignSelf: 'flex-start' }}>
            <Badge label="Primary Pet" />
          </View>
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: colors.borderAlt, marginVertical: 15 }} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
        <InfoCell
          icon={<Scale size={18} color={colors.gold} strokeWidth={1.6} />}
          label="Weight"
          value={pet.weight_lbs ? `${pet.weight_lbs} lbs` : '—'}
        />
        <InfoCell
          icon={<Heart size={18} color={colors.gold} strokeWidth={1.6} />}
          label="Allergies"
          value={pet.allergies.length ? pet.allergies.join(', ') : 'None'}
        />
        <InfoCell icon={<Paw size={18} color={colors.gold} />} label="Sex" value={pet.sex || '—'} />
        <InfoCell
          icon={<ShieldCheck size={18} color={colors.gold} strokeWidth={1.6} />}
          label="Last Visit"
          value={lastVisit ? formatLongDate(lastVisit) : '—'}
        />
      </View>

      <View
        style={{ height: 1, backgroundColor: colors.borderAlt, marginTop: 15, marginBottom: 13 }}
      />
      <Pressable
        onPress={onViewProfile}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
      >
        <Text
          style={{ fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1, color: colors.ink }}
        >
          VIEW FULL PROFILE
        </Text>
        <ChevronRight size={15} color={colors.gold} strokeWidth={2} />
      </Pressable>
    </Card>
  );
}

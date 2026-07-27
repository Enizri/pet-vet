import { Pressable, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Reveal } from '@/components/ui/Reveal';
import { ageString } from '@/lib/format';
import { t } from '@/lib/i18n';
import { speciesLabel } from '@/lib/petLabels';
import { colors, fonts, radius } from '@/lib/theme';
import type { Pet } from '@/lib/types';

// Which pet the visit is for, asked on the Appointments tab before it offers
// anything. Same row as VetPicker so the question and the wizard that follows
// read as one flow — photo, name, one grey line under it.
export function PetPicker({ pets, onSelect }: { pets: Pet[]; onSelect: (pet: Pet) => void }) {
  return (
    <View style={{ gap: 10, marginTop: 12 }}>
      {pets.map((pet, i) => (
        <Reveal key={pet.id} order={i}>
          <Pressable
            onPress={() => onSelect(pet)}
            accessibilityRole="button"
            accessibilityLabel={t('home.bookForPet', { name: pet.name })}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 13,
              padding: 13,
              borderRadius: radius.xl,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Avatar uri={pet.photo_urls?.[0] ?? pet.photo_url} name={pet.name} size={42} rounded={13} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }} numberOfLines={1}>
                {pet.name}
              </Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                {[speciesLabel(pet.species), ageString(pet.birthdate)].filter(Boolean).join(' • ')}
              </Text>
            </View>
          </Pressable>
        </Reveal>
      ))}
    </View>
  );
}

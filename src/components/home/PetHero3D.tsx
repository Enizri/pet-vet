import { Pressable, Text, View } from 'react-native';
import { PetModel3D } from '@/components/ui/PetModel3D';
import { CtrlPill } from '@/components/home/CtrlPill';
import { ageString } from '@/lib/format';
import { colors, fonts } from '@/lib/theme';
import type { Pet } from '@/lib/types';

// Interactive 3D hero card. The WebView owns drag gestures (360° orbit);
// navigation lives on the VIEW PROFILE pill below.
export function PetHero3D({
  pet,
  onExpand,
  onShowPhoto,
  onViewProfile,
  onTouchLock,
}: {
  pet: Pet;
  onExpand: () => void;
  onShowPhoto: () => void;
  onViewProfile: () => void;
  onTouchLock: (locked: boolean) => void;
}) {
  return (
    <View
      style={{
        marginTop: 18,
        borderRadius: 24,
        overflow: 'hidden',
        height: 234,
        backgroundColor: colors.cardAlt,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <PetModel3D
        species={pet.species}
        onTouchLock={onTouchLock}
        style={{ position: 'absolute', inset: 0 }}
      />
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 20, right: 20, bottom: 16 }}
      >
        <Text style={{ fontFamily: fonts.serif, fontSize: 30, color: colors.ink }}>{pet.name}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 2 }}>
          {[pet.breed, ageString(pet.birthdate)].filter(Boolean).join(' • ')}
        </Text>
        <Pressable
          onPress={onViewProfile}
          style={{
            marginTop: 10,
            alignSelf: 'flex-start',
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.gold,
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
              color: colors.goldDeep,
            }}
          >
            VIEW PROFILE
          </Text>
        </Pressable>
      </View>
      <View style={{ position: 'absolute', top: 14, right: 14, flexDirection: 'row', gap: 8 }}>
        <CtrlPill label="EXPAND" onPress={onExpand} />
        <CtrlPill label="PHOTO" onPress={onShowPhoto} />
      </View>
    </View>
  );
}

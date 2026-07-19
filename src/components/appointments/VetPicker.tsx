import { Pressable, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import type { VetOption } from '@/lib/api';
import { colors, fonts, radius } from '@/lib/theme';

export function VetPicker({
  vets,
  selectedIdx,
  onSelect,
}: {
  vets: VetOption[];
  selectedIdx: number;
  onSelect: (idx: number) => void;
}) {
  if (vets.length === 0) {
    return (
      <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 12 }}>
        No vets are available yet. Please get in touch and we&apos;ll set up your care team.
      </Text>
    );
  }

  return (
    <View style={{ gap: 10, marginTop: 12 }}>
      {vets.map((vet, i) => {
        const selected = i === selectedIdx;
        return (
          <Pressable
            key={vet.id}
            onPress={() => onSelect(i)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 13,
              padding: 13,
              borderRadius: radius.xl,
              backgroundColor: selected ? colors.field : colors.card,
              borderWidth: selected ? 1.5 : 1,
              borderColor: selected ? colors.gold : colors.border,
            }}
          >
            <Avatar uri={vet.avatar_url} name={vet.full_name} size={42} rounded={13} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>
                {vet.full_name || 'Veterinarian'}
              </Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                Veterinarian
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

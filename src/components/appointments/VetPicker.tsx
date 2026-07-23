import { Pressable, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Reveal } from '@/components/ui/Reveal';
import type { VetOption } from '@/lib/api';
import { t } from '@/lib/i18n';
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
        {t('apptUi.noVets')}
      </Text>
    );
  }

  return (
    <View style={{ gap: 10, marginTop: 12 }}>
      {vets.map((vet, i) => {
        const selected = i === selectedIdx;
        return (
          <Reveal key={vet.id} order={i}>
            <Pressable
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
                  {vet.full_name || t('apptUi.veterinarian')}
                </Text>
                <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                  {t('apptUi.veterinarian')}
                </Text>
              </View>
            </Pressable>
          </Reveal>
        );
      })}
    </View>
  );
}

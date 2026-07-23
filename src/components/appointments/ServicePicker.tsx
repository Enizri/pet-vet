import { Pressable, Text, View } from 'react-native';
import { IconChip } from '@/components/ui/IconChip';
import { Reveal } from '@/components/ui/Reveal';
import { ServiceIconMap } from '@/lib/icons';
import type { Service } from '@/lib/services';
import { colors, fonts, radius } from '@/lib/theme';

export function ServicePicker({
  services,
  selectedIdx,
  onSelect,
}: {
  services: Service[];
  selectedIdx: number;
  onSelect: (idx: number) => void;
}) {
  return (
    <View style={{ gap: 10, marginTop: 12 }}>
      {services.map((svc, i) => {
        const Icon = ServiceIconMap[svc.icon];
        const selected = i === selectedIdx;
        return (
          <Reveal key={svc.name} order={i}>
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
              <IconChip bg={selected ? colors.forest : colors.cardAlt}>
                <Icon size={20} color={selected ? colors.cream : colors.gold} strokeWidth={1.6} />
              </IconChip>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>{svc.name}</Text>
                <Text
                  style={{
                    fontFamily: fonts.sans,
                    fontSize: 10.5,
                    color: colors.muted,
                    marginTop: 2,
                  }}
                >
                  {svc.desc}
                </Text>
              </View>
              <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink }}>{svc.price}</Text>
            </Pressable>
          </Reveal>
        );
      })}
    </View>
  );
}

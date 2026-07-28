import { Pressable, Text, View } from 'react-native';
import { IconChip } from '@/components/ui/IconChip';
import { Reveal } from '@/components/ui/Reveal';
import { formatILS } from '@/lib/format';
import { ServiceIconMap } from '@/lib/icons';
import { localizeServiceText } from '@/lib/services';
import { colors, fonts, radius } from '@/lib/theme';
import type { VetService } from '@/lib/types';

// The chosen vet's own menu (vet_services rows) for one visit type. name and
// description are the vet's words — shown as typed, except the seeded stock
// rows, which localizeServiceText translates into the app language.
export function ServicePicker({
  services,
  selectedId,
  onSelect,
}: {
  services: VetService[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={{ gap: 10, marginTop: 12 }}>
      {services.map((svc, i) => {
        const Icon = ServiceIconMap[svc.icon];
        const selected = svc.id === selectedId;
        return (
          <Reveal key={svc.id} order={i}>
            <Pressable
              onPress={() => onSelect(svc.id)}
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
              <IconChip bg={selected ? colors.forest : undefined}>
                <Icon size={20} color={selected ? colors.cream : colors.gold} strokeWidth={1.6} />
              </IconChip>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>
                  {localizeServiceText(svc.name)}
                </Text>
                {svc.description ? (
                  <Text
                    style={{
                      fontFamily: fonts.sans,
                      fontSize: 10.5,
                      color: colors.muted,
                      marginTop: 2,
                    }}
                  >
                    {localizeServiceText(svc.description)}
                  </Text>
                ) : null}
              </View>
              <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink }}>{formatILS(svc.price)}</Text>
            </Pressable>
          </Reveal>
        );
      })}
    </View>
  );
}

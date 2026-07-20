import { Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconChip } from '@/components/ui/IconChip';
import { Paw } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

// "Add a pet" call-to-action card, shown on Home and My Pets when the owner has
// no pets yet. Copy differs by surface, so title/subtitle are props.
export function EmptyPetState({
  title,
  subtitle,
  onPress,
  style,
}: {
  title: string;
  subtitle: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable onPress={onPress} style={style}>
      <GlassCard style={{ alignItems: 'center', paddingVertical: 32, gap: 10 }}>
        <IconChip size={56} rounded={18}>
          <Paw size={28} color={colors.gold} />
        </IconChip>
        <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: colors.ink }}>{title}</Text>
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 12.5,
            color: colors.muted,
            textAlign: 'center',
          }}
        >
          {subtitle}
        </Text>
      </GlassCard>
    </Pressable>
  );
}

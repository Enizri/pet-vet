import { type ComponentType } from 'react';
import { Pressable, Text, View } from 'react-native';
import { IconChip } from '@/components/ui/IconChip';
import { ChevronRight, type IconProps } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';

// Visit-category card on the Appointments tab — tapping one starts the
// booking wizard for that visit type.
export function CategoryCard({
  Icon,
  title,
  desc,
  onPress,
}: {
  Icon: ComponentType<IconProps>;
  title: string;
  desc: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        padding: 13,
        borderRadius: radius.xl,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <IconChip>
        <Icon size={20} color={colors.gold} strokeWidth={1.6} />
      </IconChip>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>{title}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>{desc}</Text>
      </View>
      <ChevronRight size={18} color={colors.muted} strokeWidth={1.8} />
    </Pressable>
  );
}

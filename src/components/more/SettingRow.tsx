import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { IconChip } from '@/components/ui/IconChip';
import { ChevronRight } from '@/lib/icons';
import { fonts, useTheme } from '@/lib/theme';

export function SettingRow({
  icon,
  label,
  sub,
  right,
  chevron,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  sub?: string;
  right?: ReactNode;
  chevron?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const row = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        paddingVertical: 14,
        paddingHorizontal: 12,
      }}
    >
      <IconChip size={36} rounded={11}>
        {icon}
      </IconChip>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansMed, fontSize: 13.5, color: colors.ink }}>{label}</Text>
        {sub ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 1 }}>{sub}</Text>
        ) : null}
      </View>
      {right ?? (chevron ? <ChevronRight size={17} color={colors.muted2} strokeWidth={1.9} /> : null)}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{row}</Pressable> : row;
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.borderAlt, marginHorizontal: 12 }} />;
}

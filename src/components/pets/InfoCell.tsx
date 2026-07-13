import { type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

export function InfoCell({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View
      style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 9, paddingRight: 8 }}
    >
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.muted2 }}>{label}</Text>
        <Text
          style={{ fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.ink }}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

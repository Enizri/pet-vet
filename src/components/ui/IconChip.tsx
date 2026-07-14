import { type ReactNode } from 'react';
import { View } from 'react-native';
import { colors } from '@/lib/theme';

export function IconChip({
  children,
  size = 42,
  rounded = 13,
  bg = colors.cardAlt,
}: {
  children: ReactNode;
  size?: number;
  rounded?: number;
  bg?: string;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}

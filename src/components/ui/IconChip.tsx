import { type ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/lib/theme';

export function IconChip({
  children,
  size = 42,
  rounded = 13,
  bg,
}: {
  children: ReactNode;
  size?: number;
  rounded?: number;
  bg?: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        backgroundColor: bg ?? colors.cardAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}

import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fonts, useTheme } from '@/lib/theme';

// A 34px round outlined icon button (header actions: bell, plus, …).
export function CircleButton({ onPress, children }: { onPress?: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: colors.borderSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </Pressable>
  );
}

// Centered Cormorant title with optional left/right slots (kept equal width so
// the title stays centered).
export function ScreenHeader({ title, left, right }: { title: string; left?: ReactNode; right?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 4,
        paddingBottom: 14,
      }}
    >
      <View style={{ width: 34, alignItems: 'flex-start' }}>{left}</View>
      <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: colors.ink }}>{title}</Text>
      <View style={{ width: 34, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

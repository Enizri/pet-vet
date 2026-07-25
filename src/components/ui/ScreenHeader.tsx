import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fonts, useTheme } from '@/lib/theme';

// A 34px round outlined icon button (header actions: bell, plus, …).
// `light` is the on-photo variant: white rim over a tinted disc, for headers
// floating on imagery rather than on the wash.
export function CircleButton({
  onPress,
  children,
  accessibilityLabel,
  light = false,
}: {
  onPress?: () => void;
  children: ReactNode;
  accessibilityLabel?: string;
  light?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: light ? 'rgba(255,255,255,0.5)' : colors.borderSoft,
        backgroundColor: light ? 'rgba(0,0,0,0.25)' : undefined,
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
export function ScreenHeader({
  title,
  left,
  right,
  light = false,
}: {
  title: string;
  left?: ReactNode;
  right?: ReactNode;
  light?: boolean;
}) {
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
      <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: light ? '#fff' : colors.ink }}>{title}</Text>
      <View style={{ width: 34, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

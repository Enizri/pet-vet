import { Pressable, Text } from 'react-native';
import { colors, fonts } from '@/lib/theme';

// Small gold-outline pill for the 3D card/fullscreen controls; fills gold when active.
export function CtrlPill({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={{
        backgroundColor: active ? colors.gold : colors.card,
        borderWidth: 1,
        borderColor: colors.gold,
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: 30,
      }}
    >
      <Text
        style={{
          fontFamily: fonts.sansBold,
          fontSize: 10,
          letterSpacing: 1.3,
          color: active ? colors.card : colors.goldDeep,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

import { ActivityIndicator, Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { fonts, radius, useTheme } from '@/lib/theme';

export function Button({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
}: {
  label: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const primary = variant === 'primary';
  const isOff = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isOff}
      style={({ pressed }) => [
        {
          backgroundColor: primary ? colors.forest : colors.card,
          borderColor: colors.border,
          borderWidth: primary ? 0 : 1,
          borderRadius: radius.lg,
          paddingVertical: 16,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isOff ? 0.55 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
          shadowColor: colors.forest,
          shadowOpacity: primary ? 0.25 : 0,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 10 },
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.cream : colors.forest} />
      ) : (
        <Text
          style={{
            fontFamily: fonts.sansBold,
            fontSize: 12,
            letterSpacing: 1.4,
            color: primary ? colors.cream : colors.ink,
          }}
        >
          {label.toUpperCase()}
        </Text>
      )}
    </Pressable>
  );
}

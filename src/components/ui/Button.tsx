import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { fonts, radius, useTheme } from '@/lib/theme';

// 2.5D depth: a crisp translucent-black bottom lip (hue-agnostic, works on any
// fill) plus a press-sink. Subtle, not the thick saturated edge of a game button.
const LIP = 3;
const EDGE_PRIMARY = 'rgba(0,0,0,0.24)';
const EDGE_SECONDARY = 'rgba(0,0,0,0.10)';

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
  const { colors, ctaGradient } = useTheme();
  const primary = variant === 'primary';
  const isOff = disabled || loading;

  const text = loading ? (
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
  );

  return (
    <Pressable onPress={onPress} disabled={isOff} style={style}>
      {({ pressed }) => {
        // Face sinks onto the lip when pressed: shrink the lip, nudge down.
        const lip = pressed ? 1 : LIP;
        const face: ViewStyle = {
          borderRadius: radius.lg,
          borderBottomWidth: lip,
          borderBottomColor: primary ? EDGE_PRIMARY : EDGE_SECONDARY,
          paddingVertical: 16,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isOff ? 0.55 : 1,
          transform: [{ translateY: LIP - lip }],
          // Tight ambient shadow to ground it — no wide glow.
          shadowColor: '#000',
          shadowOpacity: primary ? 0.16 : 0.08,
          shadowRadius: 5,
          shadowOffset: { width: 0, height: 3 },
        };
        if (primary && ctaGradient) {
          return (
            <LinearGradient colors={[...ctaGradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={face}>
              {text}
            </LinearGradient>
          );
        }
        return (
          <View
            style={[
              face,
              {
                backgroundColor: primary ? colors.forest : colors.card,
                borderWidth: primary ? 0 : 1,
                borderColor: colors.border,
                borderBottomWidth: lip,
                borderBottomColor: primary ? EDGE_PRIMARY : EDGE_SECONDARY,
              },
            ]}
          >
            {text}
          </View>
        );
      }}
    </Pressable>
  );
}

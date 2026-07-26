import { ActivityIndicator, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { fonts, radius, useTheme } from '@/lib/theme';

// The bar button: one flat near-black pill, edge to edge under the content it
// commits. Measured off Ten Percent Happier's CTA bar — #1F1F1F fill, no rim
// and no gradient, corner radius at half its ~48pt height, white sentence-case
// label. The old 2.5D bottom lip and drop shadow are gone with it: that bar
// reads as printed on the page, not raised off it.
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
    <Pressable onPress={onPress} disabled={isOff} style={style}>
      {({ pressed }) => (
        <View
          style={{
            // Clamped to half the height by RN — the pill is the shape, the
            // number only has to be bigger than that.
            borderRadius: radius.pill,
            paddingVertical: 14,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: primary ? colors.cta : colors.card,
            borderWidth: primary ? 0 : 1,
            borderColor: colors.border,
            // Flat fill, so the press has to read as a dim.
            opacity: isOff ? 0.55 : pressed ? 0.86 : 1,
          }}
        >
          {loading ? (
            <ActivityIndicator color={primary ? colors.cream : colors.ink} />
          ) : (
            <Text
              style={{
                fontFamily: fonts.sansBold,
                fontSize: 15,
                letterSpacing: 0.2,
                color: primary ? colors.cream : colors.ink,
              }}
            >
              {label}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, radius } from '@/lib/theme';

export function Field({ label, style, ...inputProps }: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: 7 }}>
      {label ? (
        <Text
          style={{
            fontFamily: fonts.sansMed,
            fontSize: 11.5,
            color: colors.muted,
            letterSpacing: 0.3,
          }}
        >
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.placeholder}
        style={[
          {
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            paddingHorizontal: 14,
            paddingVertical: 13,
            fontFamily: fonts.sans,
            fontSize: 14.5,
            color: colors.ink,
          },
          style,
        ]}
        {...inputProps}
      />
    </View>
  );
}

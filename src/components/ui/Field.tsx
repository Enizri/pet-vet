import { Text, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
import { fonts, radius, useTheme } from '@/lib/theme';

// Keyboards whose content is inherently left-to-right (emails, digits, phone).
// In Hebrew/RTL mode these inputs must stay LTR — left-aligned, cursor left —
// while free-text fields (name, notes) follow the RTL layout for Hebrew.
const LTR_KEYBOARDS: KeyboardTypeOptions[] = [
  'email-address',
  'numeric',
  'number-pad',
  'decimal-pad',
  'phone-pad',
  'url',
];

export function Field({
  label,
  style,
  ltr,
  keyboardType,
  secureTextEntry,
  ...inputProps
}: TextInputProps & { label?: string; ltr?: boolean }) {
  const { colors } = useTheme();
  // Force LTR for password + number/email/phone fields (or when told to). Left
  // undefined for free text → follows the app's writing direction.
  const forceLtr = ltr ?? (secureTextEntry === true || (keyboardType != null && LTR_KEYBOARDS.includes(keyboardType)));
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
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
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
          forceLtr && { textAlign: 'left', writingDirection: 'ltr' },
          style,
        ]}
        {...inputProps}
      />
    </View>
  );
}

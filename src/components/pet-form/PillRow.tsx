import { Pressable, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/lib/theme';

// Labeled segmented picker used in the pet form (Species, Sex).
export function PillRow({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View>
      <Text
        style={{ fontFamily: fonts.sansMed, fontSize: 11.5, color: colors.muted, marginBottom: 7 }}
      >
        {label}
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {options.map((o) => {
          const on = value === o;
          return (
            <Pressable
              key={o}
              onPress={() => onChange(o)}
              style={{
                flex: 1,
                paddingVertical: 13,
                borderRadius: radius.md,
                alignItems: 'center',
                backgroundColor: on ? colors.forest : colors.card,
                borderWidth: 1,
                borderColor: on ? colors.forest : colors.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.sansMed,
                  fontSize: 13.5,
                  color: on ? colors.cream : colors.ink,
                }}
              >
                {o}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

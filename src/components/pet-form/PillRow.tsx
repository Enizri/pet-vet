import { Pressable, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/lib/theme';

export type PillOption = { value: string; label: string };

// Labeled segmented picker used in the pet form (Species, Sex).
// `value` is the DB enum; `label` is the translated display string.
export function PillRow({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly PillOption[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View>
      <Text style={{ fontFamily: fonts.sansMed, fontSize: 11.5, color: colors.muted, marginBottom: 7 }}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {options.map((o) => {
          const on = value === o.value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              style={({ pressed }) => {
                // 2.5D lip: darker on the selected fill, faint on the resting
                // outline; face sinks 2px on press.
                const lip = pressed ? 1 : 3;
                return {
                  flex: 1,
                  paddingVertical: 13,
                  borderRadius: radius.md,
                  alignItems: 'center',
                  backgroundColor: on ? colors.forest : colors.card,
                  borderWidth: 1,
                  borderColor: on ? colors.forest : colors.border,
                  borderBottomWidth: lip,
                  borderBottomColor: on ? 'rgba(0,0,0,0.24)' : 'rgba(0,0,0,0.10)',
                  transform: [{ translateY: 3 - lip }],
                };
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.sansMed,
                  fontSize: 13.5,
                  color: on ? colors.cream : colors.ink,
                }}
              >
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

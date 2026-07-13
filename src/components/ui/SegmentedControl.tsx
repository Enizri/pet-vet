import { Pressable, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

// Segmented control with a highlighted active segment. (Slide animation is
// design polish, deferred.)
export function SegmentedControl({
  segments,
  value,
  onChange,
  dark = true,
}: {
  segments: string[];
  value: string;
  onChange: (segment: string) => void;
  dark?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.borderAlt,
        borderRadius: 14,
        padding: 4,
      }}
    >
      {segments.map((seg) => {
        const active = seg === value;
        const activeBg = dark ? colors.forest : colors.card;
        const activeFg = dark ? colors.cream : colors.ink;
        return (
          <Pressable
            key={seg}
            onPress={() => onChange(seg)}
            style={{
              flex: 1,
              paddingVertical: 9,
              borderRadius: 11,
              alignItems: 'center',
              backgroundColor: active ? activeBg : 'transparent',
            }}
          >
            <Text
              style={{
                fontFamily: fonts.sansMed,
                fontSize: 12.5,
                color: active ? activeFg : colors.muted,
              }}
            >
              {seg}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

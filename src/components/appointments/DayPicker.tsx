import { Pressable, Text, View } from 'react-native';
import { weekdayShort } from '@/lib/format';
import { colors, fonts, radius } from '@/lib/theme';

export function DayPicker({
  days,
  selectedIdx,
  onSelect,
  disabled,
}: {
  days: Date[];
  selectedIdx: number;
  onSelect: (idx: number) => void;
  // Days the vet is closed (from vet_hours): dimmed and unpressable.
  disabled?: boolean[];
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
      {days.map((d, i) => {
        const selected = i === selectedIdx;
        const off = disabled?.[i] ?? false;
        return (
          <Pressable
            key={i}
            disabled={off}
            onPress={() => onSelect(i)}
            style={{
              flex: 1,
              borderRadius: radius.md,
              paddingVertical: 10,
              alignItems: 'center',
              backgroundColor: selected ? colors.forest : colors.card,
              borderWidth: 1,
              borderColor: selected ? colors.forest : colors.border,
              opacity: off ? 0.4 : 1,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.sansMed,
                fontSize: 10.5,
                color: selected ? 'rgba(249,243,241,0.75)' : colors.muted,
              }}
            >
              {weekdayShort(d)}
            </Text>
            <Text
              style={{
                fontFamily: fonts.serif,
                fontSize: 19,
                color: selected ? colors.cream : colors.ink,
                marginTop: 2,
              }}
            >
              {d.getDate()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

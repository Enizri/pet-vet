import { Pressable, ScrollView, Text } from 'react-native';
import { isSlotPast, TIMES } from '@/lib/booking';
import { colors, fonts, radius } from '@/lib/theme';

// Horizontal time-slot row for the selected day. Slots already in the past are
// disabled and dimmed.
export function TimeSlotPicker({
  day,
  selectedIdx,
  onSelect,
}: {
  day: Date;
  selectedIdx: number;
  onSelect: (idx: number) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginTop: 10 }}
      contentContainerStyle={{ gap: 8 }}
    >
      {TIMES.map((t, i) => {
        const selected = i === selectedIdx;
        const past = isSlotPast(day, t);
        return (
          <Pressable
            key={t.label}
            disabled={past}
            onPress={() => onSelect(i)}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 11,
              borderRadius: radius.md,
              backgroundColor: selected ? colors.forest : colors.card,
              borderWidth: 1,
              borderColor: selected ? colors.forest : colors.border,
              opacity: past ? 0.4 : 1,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.sansMed,
                fontSize: 13,
                color: selected ? colors.cream : colors.ink,
              }}
            >
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

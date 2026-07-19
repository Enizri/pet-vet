import { Pressable, ScrollView, Text } from 'react-native';
import { isSlotPast, slotDate, TIMES } from '@/lib/booking';
import { colors, fonts, radius } from '@/lib/theme';

// Horizontal time-slot row for the selected day. Slots already in the past —
// or already booked (taken, as ms epochs) — are disabled and dimmed.
export function TimeSlotPicker({
  day,
  selectedIdx,
  onSelect,
  taken,
}: {
  day: Date;
  selectedIdx: number;
  onSelect: (idx: number) => void;
  taken?: Set<number>;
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
        const unavailable = isSlotPast(day, t) || (taken?.has(slotDate(day, t).getTime()) ?? false);
        return (
          <Pressable
            key={t.label}
            disabled={unavailable}
            onPress={() => onSelect(i)}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 11,
              borderRadius: radius.md,
              backgroundColor: selected ? colors.forest : colors.card,
              borderWidth: 1,
              borderColor: selected ? colors.forest : colors.border,
              opacity: unavailable ? 0.4 : 1,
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

import { Pressable, Text, View } from 'react-native';
import { isSlotPast, slotDate, type TimeSlot } from '@/lib/booking';
import { colors, fonts, radius } from '@/lib/theme';

// Vertical stack of full-width time-slot buttons for the selected day — the
// slots come generated from the vet's hours (slotsForDay). Slots already in
// the past — or already booked (taken, as ms epochs) — are disabled and
// dimmed. Selection is controlled; the booking is confirmed via the CTA.
export function TimeSlotPicker({
  day,
  slots,
  selectedIdx,
  onSelect,
  taken,
}: {
  day: Date;
  slots: TimeSlot[];
  selectedIdx: number;
  onSelect: (idx: number) => void;
  taken?: Set<number>;
}) {
  return (
    <View style={{ gap: 8, marginTop: 10 }}>
      {slots.map((t, i) => {
        const selected = i === selectedIdx;
        const unavailable = isSlotPast(day, t) || (taken?.has(slotDate(day, t).getTime()) ?? false);
        return (
          <Pressable
            key={t.label}
            disabled={unavailable}
            onPress={() => onSelect(i)}
            style={{
              paddingVertical: 15,
              borderRadius: radius.md,
              alignItems: 'center',
              backgroundColor: selected ? colors.forest : colors.card,
              borderWidth: 1,
              borderColor: selected ? colors.forest : colors.border,
              opacity: unavailable ? 0.4 : 1,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.sansMed,
                fontSize: 14,
                color: selected ? colors.cream : colors.ink,
              }}
            >
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

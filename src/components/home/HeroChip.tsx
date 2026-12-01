import { Pressable, Text } from 'react-native';
import { colors, fonts, radius } from '@/lib/theme';

// The photo/3D swap, sitting over the hero under the status bar. `end` so it
// stays on the trailing side in Hebrew.
export function HeroChip({ label, onPress, top }: { label: string; onPress: () => void; top: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={8}
      style={{
        position: 'absolute',
        top,
        end: 16,
        zIndex: 2,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
      }}
    >
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 12, color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}

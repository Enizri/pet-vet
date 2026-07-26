import { Text, View } from 'react-native';
import { fonts, useTheme } from '@/lib/theme';

type Tone = 'neutral' | 'scheduled' | 'done' | 'missed';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const { colors } = useTheme();
  const TONES: Record<Tone, [string, string]> = {
    neutral: [colors.cardAlt, colors.pillScheduledFg],
    scheduled: [colors.pillScheduledBg, colors.pillScheduledFg],
    done: [colors.pillDoneBg, colors.pillDoneFg],
    missed: [colors.cardAlt, colors.danger],
  };
  const [bg, fg] = TONES[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 9 }}>
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 8.5, letterSpacing: 0.6, color: fg }}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

import { Pressable, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconChip } from '@/components/ui/IconChip';
import { isApptDone } from '@/lib/booking';
import { formatApptDateTime } from '@/lib/format';
import { t } from '@/lib/i18n';
import { House, Phone } from '@/lib/icons';
import { fonts, useTheme } from '@/lib/theme';
import type { Appointment } from '@/lib/types';

// Appointment summary row. Read-only by default; pass onPress (e.g. to cancel)
// to make it tappable. `caption` replaces the vet name next to the date — the
// vet's own schedule shows the pet and client there instead, since naming the
// vet to themselves says nothing.
export function ApptRow({ appt, onPress, caption }: { appt: Appointment; onPress?: () => void; caption?: string }) {
  const { colors } = useTheme();
  const Icon = appt.visit_type === 'Virtual' ? Phone : House;
  const done = isApptDone(appt);
  const suffix = caption ?? appt.vet_name;
  const row = (
    <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }}>
      <IconChip size={38} rounded={11}>
        <Icon size={18} color={colors.goldDeep} strokeWidth={1.6} />
      </IconChip>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.ink }}>{appt.service_name}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
          {formatApptDateTime(appt.scheduled_at)}
          {suffix ? ` • ${suffix}` : ''}
        </Text>
      </View>
      <Badge label={done ? t('apptUi.completed') : appt.visit_type} tone={done ? 'done' : 'scheduled'} />
    </GlassCard>
  );
  return onPress ? <Pressable onPress={onPress}>{row}</Pressable> : row;
}

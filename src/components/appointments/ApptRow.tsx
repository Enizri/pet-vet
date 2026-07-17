import { Pressable, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { IconChip } from '@/components/ui/IconChip';
import { isApptDone } from '@/lib/booking';
import { formatApptDateTime } from '@/lib/format';
import { House, Phone, X } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';
import type { Appointment } from '@/lib/types';

// Appointment summary row. Read-only by default. Pass onPress to make the whole
// card tappable, or onCancel to show a trailing "Cancel" button (e.g. an owner
// cancelling an upcoming visit).
export function ApptRow({
  appt,
  onPress,
  onCancel,
}: {
  appt: Appointment;
  onPress?: () => void;
  onCancel?: () => void;
}) {
  const Icon = appt.visit_type === 'Virtual' ? Phone : House;
  const done = isApptDone(appt);
  const row = (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }}>
      <IconChip size={38} rounded={11}>
        <Icon size={18} color={colors.goldDeep} strokeWidth={1.6} />
      </IconChip>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.ink }}>{appt.service_name}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
          {formatApptDateTime(appt.scheduled_at)}
          {appt.vet_name ? ` • ${appt.vet_name}` : ''}
        </Text>
      </View>
      <Badge label={done ? 'Completed' : appt.visit_type} tone={done ? 'done' : 'scheduled'} />
      {onCancel ? (
        <Pressable
          onPress={onCancel}
          hitSlop={8}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingVertical: 6,
            paddingHorizontal: 10,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: colors.borderSoft,
          }}
        >
          <X size={12} color={colors.danger} strokeWidth={2} />
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 10, color: colors.danger }}>CANCEL</Text>
        </Pressable>
      ) : null}
    </Card>
  );
  return onPress ? <Pressable onPress={onPress}>{row}</Pressable> : row;
}

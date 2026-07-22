import { Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { GlassCard } from '@/components/ui/GlassCard';
import { IconChip } from '@/components/ui/IconChip';
import { formatApptDateTime } from '@/lib/format';
import { t } from '@/lib/i18n';
import { CalendarPlus, House } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';
import type { Appointment } from '@/lib/types';

export function UpcomingApptCard({ appt }: { appt: Appointment | null }) {
  return (
    <GlassCard style={{ marginTop: 15, padding: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 16, color: colors.ink }}>{t('home.upcoming')}</Text>
        <CalendarPlus size={17} color={colors.gold} strokeWidth={1.7} />
      </View>
      {appt ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            marginTop: 8,
            backgroundColor: colors.field,
            borderWidth: 1,
            borderColor: colors.borderAlt,
            borderRadius: radius.lg,
            padding: 10,
          }}
        >
          <IconChip size={36} rounded={11}>
            <House size={17} color={colors.gold} strokeWidth={1.7} />
          </IconChip>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{appt.service_name}</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 3 }}>
              {formatApptDateTime(appt.scheduled_at)}
            </Text>
            {appt.vet_name ? (
              <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted }}>
                {t('home.withVet', { name: appt.vet_name })}
              </Text>
            ) : null}
          </View>
          <Badge label={t('home.scheduled')} tone="scheduled" />
        </View>
      ) : (
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 12 }}>
          {t('home.noUpcoming')}
        </Text>
      )}
    </GlassCard>
  );
}

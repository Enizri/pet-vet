import { Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { formatLongDate } from '@/lib/format';
import { t } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';
import type { Appointment } from '@/lib/types';

export function CareSummary({ hasVaccines, nextAppt }: { hasVaccines: boolean; nextAppt: Appointment | null }) {
  return (
    <Card style={{ marginTop: 14 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink, marginBottom: 14 }}>
        {t('home.careSummary')}
      </Text>
      <View style={{ flexDirection: 'row' }}>
        <SummaryCell value={hasVaccines ? t('home.vaccinesCurrent') : '—'} label={t('home.labelVaccines')} />
        <SummaryCell value={t('home.healthExcellent')} label={t('home.labelHealth')} />
        <SummaryCell
          value={nextAppt ? formatLongDate(nextAppt.scheduled_at).split(',')[0] : '—'}
          label={t('home.labelNextVisit')}
        />
        {/* ponytail: wellness score is post-MVP analytics — shown static, not computed */}
        <SummaryCell value="96%" label={t('home.labelWellness')} last />
      </View>
    </Card>
  );
}

function SummaryCell({ value, label, last }: { value: string; label: string; last?: boolean }) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        borderRightWidth: last ? 0 : 1,
        borderRightColor: colors.borderAlt,
        paddingHorizontal: 2,
      }}
    >
      <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={{ fontFamily: fonts.sans, fontSize: 9.5, color: colors.muted2, marginTop: 4 }}>{label}</Text>
    </View>
  );
}

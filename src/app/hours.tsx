import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { getVetHours, saveVetHours } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { weekdayName } from '@/lib/format';
import { t } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import { isVetSide, type VetHoursRow } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

const SLOT_CHOICES = [15, 30, 45, 60];

// What the vet is editing, per weekday: text times ("9:00") until save.
// ponytail: text inputs, not a native time picker — no datetimepicker dep in
// the project; @react-native-community/datetimepicker is the upgrade path.
type DayDraft = { open: boolean; openStr: string; closeStr: string; slot: number };

const toStr = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

// "9:00" / "17:30" → minutes since midnight; null when malformed or out of range.
function toMin(s: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const min = Number(m[1]) * 60 + Number(m[2]);
  return Number(m[2]) < 60 && min <= 1440 ? min : null;
}

function fromRows(rows: VetHoursRow[]): DayDraft[] {
  return Array.from({ length: 7 }, (_, weekday) => {
    const row = rows.find((r) => r.weekday === weekday);
    return row
      ? { open: true, openStr: toStr(row.open_min), closeStr: toStr(row.close_min), slot: row.slot_min }
      : { open: false, openStr: '9:00', closeStr: '17:00', slot: 60 };
  });
}

// The vet's weekly opening hours — the client wizard generates its time slots
// from these. A root stack route, not a (vet) tab (see team.tsx).
export default function Hours() {
  const { colors } = useTheme();
  const { user, role } = useAuth();
  const { data, loading, error, reload } = useLoad<VetHoursRow[]>(() => getVetHours(user!.id));
  const [week, setWeek] = useState<DayDraft[] | null>(null);
  const [saving, setSaving] = useState(false);

  // Guard only — RLS pins every write to the caller's own rows.
  if (role && !isVetSide(role)) return <Redirect href="/" />;

  // Seed the drafts once the rows land; afterwards local state is the truth
  // until save (a focus refetch must not clobber half-typed times).
  if (data && !week) setWeek(fromRows(data));

  async function save() {
    const rows: Omit<VetHoursRow, 'vet_id'>[] = [];
    for (let weekday = 0; weekday < 7; weekday++) {
      const d = week![weekday];
      if (!d.open) continue;
      const open_min = toMin(d.openStr);
      const close_min = toMin(d.closeStr);
      if (open_min === null || close_min === null || close_min <= open_min) {
        Alert.alert(t('hours.invalidTitle'), t('hours.invalidBody'));
        return;
      }
      rows.push({ weekday, open_min, close_min, slot_min: d.slot });
    }
    setSaving(true);
    try {
      await saveVetHours(user!.id, rows);
      router.back();
    } catch (e) {
      Alert.alert(t('hours.saveFailTitle'), errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if ((loading && !data) || !week)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <StackHeader title={t('hours.title')} onBack={() => router.back()} />
        {error ? (
          <ErrorView message={error} onRetry={reload} />
        ) : (
          <View style={{ gap: 12 }}>
            <SkeletonBlocks shapes={[70, 70, 70, 70, 70]} />
          </View>
        )}
      </Screen>
    );

  return (
    <Screen>
      <StackHeader title={t('hours.title')} subtitle={t('hours.subtitle')} onBack={() => router.back()} />

      <View style={{ gap: 10 }}>
        {week.map((day, weekday) => (
          <Card key={weekday} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {/* Explicit 'left' (auto-swapped to physical right under RTL) — 'auto'
                  leaves the Hebrew day name hugging the switch instead of the far edge. */}
              <Text style={{ flex: 1, textAlign: 'left', fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink }}>
                {weekdayName(weekday)}
              </Text>
              {!day.open && (
                <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.muted, marginEnd: 10 }}>
                  {t('hours.closed')}
                </Text>
              )}
              <Switch
                value={day.open}
                onValueChange={(open) => setWeek(week.map((d, i) => (i === weekday ? { ...d, open } : d)))}
              />
            </View>
            {day.open && (
              <>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Field
                      label={t('hours.openLabel')}
                      value={day.openStr}
                      onChangeText={(openStr) => setWeek(week.map((d, i) => (i === weekday ? { ...d, openStr } : d)))}
                      keyboardType="numbers-and-punctuation"
                      ltr
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field
                      label={t('hours.closeLabel')}
                      value={day.closeStr}
                      onChangeText={(closeStr) => setWeek(week.map((d, i) => (i === weekday ? { ...d, closeStr } : d)))}
                      keyboardType="numbers-and-punctuation"
                      ltr
                    />
                  </View>
                </View>
                <View style={{ gap: 7 }}>
                  <Text style={{ fontFamily: fonts.sansMed, fontSize: 11.5, color: colors.muted, letterSpacing: 0.3 }}>
                    {t('hours.slotLabel')}
                  </Text>
                  <SegmentedControl
                    segments={SLOT_CHOICES.map(String)}
                    value={String(day.slot)}
                    onChange={(s) => setWeek(week.map((d, i) => (i === weekday ? { ...d, slot: Number(s) } : d)))}
                  />
                </View>
              </>
            )}
          </Card>
        ))}
      </View>

      <Button label={t('hours.save')} loading={saving} onPress={save} style={{ marginTop: 16 }} />
    </Screen>
  );
}

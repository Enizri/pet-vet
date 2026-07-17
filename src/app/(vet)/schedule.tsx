import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { DayPicker } from '@/components/appointments/DayPicker';
import { createSlot, deleteSlot, listMySlots } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isTimePast, nextDays } from '@/lib/booking';
import { confirmAction, notify } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { formatTime } from '@/lib/format';
import { VISIT_TYPES } from '@/lib/services';
import { colors, fonts, radius } from '@/lib/theme';
import type { AvailabilitySlot, VisitType } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// The bookable working window each day. Times outside this aren't offered.
const WORK_START_HOUR = 8;
const WORK_END_HOUR = 18;

const INTERVALS = [
  { label: '15 min', min: 15 },
  { label: '30 min', min: 30 },
  { label: '1 hr', min: 60 },
];

// Build the time grid for one day at the chosen interval.
function buildTimes(day: Date, stepMin: number): Date[] {
  const out: Date[] = [];
  const start = new Date(day);
  start.setHours(WORK_START_HOUR, 0, 0, 0);
  const endMs = new Date(day).setHours(WORK_END_HOUR, 0, 0, 0);
  for (let ms = start.getTime(); ms < endMs; ms += stepMin * 60000) out.push(new Date(ms));
  return out;
}

export default function Schedule() {
  const { user } = useAuth();
  const vetId = user?.id ?? '';
  const [visitType, setVisitType] = useState<VisitType>('In-Clinic');
  const [intervalMin, setIntervalMin] = useState(30);
  const [dayIdx, setDayIdx] = useState(0);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const days = nextDays(7);
  const { data, loading, refreshing, error, reload, refresh } = useLoad<AvailabilitySlot[]>(() => listMySlots(vetId));

  // All of the vet's slots keyed by exact start time (across every visit type),
  // so we can tell when a time is already used — even by another type.
  const byStart = useMemo(() => {
    const m = new Map<number, AvailabilitySlot>();
    for (const s of data ?? []) m.set(new Date(s.starts_at).getTime(), s);
    return m;
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const day = days[dayIdx];
  const times = buildTimes(day, intervalMin);
  const openCount = times.filter((t) => {
    const s = byStart.get(t.getTime());
    return s?.visit_type === visitType && s.status === 'open';
  }).length;

  async function addSlot(t: Date) {
    const iso = t.toISOString();
    setBusyKey(iso);
    try {
      await createSlot(iso, visitType, intervalMin);
      await reload();
    } catch (e) {
      // 23505 = a slot already exists at this instant (e.g. another visit type).
      // Not an error worth a dialog — just refresh so the grid reflects it.
      if ((e as { code?: string })?.code === '23505') await reload();
      else notify('Could not add slot', errorMessage(e));
    } finally {
      setBusyKey(null);
    }
  }

  function removeSlot(slot: AvailabilitySlot) {
    confirmAction(
      {
        title: 'Remove this time?',
        message: 'Clients will no longer be able to book it.',
        confirmLabel: 'Remove',
        destructive: true,
      },
      async () => {
        setBusyKey(slot.id);
        try {
          await deleteSlot(slot.id);
          await reload();
        } catch (e) {
          notify('Could not remove', errorMessage(e));
        } finally {
          setBusyKey(null);
        }
      },
    );
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="Schedule" />

      <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginBottom: 12 }}>
        Pick a visit type and interval, then tap times to open them for booking. Each type has its own availability.
      </Text>

      {/* visit type */}
      <SegmentedControl segments={VISIT_TYPES} value={visitType} onChange={(v) => setVisitType(v as VisitType)} />

      {/* interval */}
      <Text style={{ fontFamily: fonts.sansMed, fontSize: 11.5, color: colors.muted, marginTop: 16, marginBottom: 7 }}>
        Slot length
      </Text>
      <SegmentedControl
        segments={INTERVALS.map((i) => i.label)}
        value={INTERVALS.find((i) => i.min === intervalMin)!.label}
        onChange={(label) => setIntervalMin(INTERVALS.find((i) => i.label === label)!.min)}
        dark={false}
      />

      {/* day */}
      <DayPicker days={days} selectedIdx={dayIdx} onSelect={setDayIdx} />

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 20, marginBottom: 4 }}>
        {openCount} open {visitType} {openCount === 1 ? 'slot' : 'slots'}
      </Text>
      <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2, marginBottom: 12 }}>
        Tap green to remove • tap a plain time to open it
      </Text>

      {/* time grid */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {times.map((t) => {
          const key = t.getTime();
          const existing = byStart.get(key);
          const past = isTimePast(t);
          const label = formatTime(t.toISOString());

          const mineOpen = existing?.visit_type === visitType && existing.status === 'open';
          const mineBooked = existing?.visit_type === visitType && existing.status === 'booked';
          const otherType = existing && existing.visit_type !== visitType;

          let bg: string = colors.card;
          let fg: string = colors.ink;
          let border: string = colors.border;
          let onPress: (() => void) | undefined;
          if (mineOpen) {
            bg = colors.forest;
            fg = colors.cream;
            border = colors.forest;
            onPress = () => removeSlot(existing!);
          } else if (mineBooked) {
            bg = colors.pillScheduledBg;
            fg = colors.pillScheduledFg;
            border = colors.pillScheduledBg;
          } else if (otherType) {
            bg = colors.cardAlt;
            fg = colors.muted2;
            border = colors.cardAlt;
          } else if (!past) {
            onPress = () => addSlot(t);
          }

          const busy = busyKey === existing?.id || busyKey === t.toISOString();

          return (
            <Pressable
              key={label}
              disabled={!onPress || busy}
              onPress={onPress}
              style={{
                paddingVertical: 9,
                paddingHorizontal: 12,
                borderRadius: radius.md,
                backgroundColor: bg,
                borderWidth: 1,
                borderColor: border,
                opacity: past && !existing ? 0.35 : busy ? 0.6 : 1,
              }}
            >
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 12, color: fg }}>{label}</Text>
              {mineBooked ? (
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 7.5, color: fg, letterSpacing: 0.5 }}>BOOKED</Text>
              ) : otherType ? (
                <Text style={{ fontFamily: fonts.sans, fontSize: 7.5, color: fg }}>{existing!.visit_type}</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

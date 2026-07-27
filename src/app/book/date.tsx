import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { BookScreen } from '@/components/appointments/BookScreen';
import { DayPicker } from '@/components/appointments/DayPicker';
import { TimeSlotPicker } from '@/components/appointments/TimeSlotPicker';
import { Button } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { getBookedSlots, getPet, getPrimaryPet } from '@/lib/api';
import { CTA_LABEL, isSlotPast, nextDays, slotDate, TIMES } from '@/lib/booking';
import { t } from '@/lib/i18n';
import { asVisitType, SERVICES } from '@/lib/services';
import { colors, fonts } from '@/lib/theme';
import type { Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import { useBookingSubmit } from '@/hooks/useBookingSubmit';

// Wizard step 4 (final): pick day + hour on one screen. Days sit in a row up
// top; the hours below update to the selected day. The vet's taken slots are
// fetched once across the whole window — TimeSlotPicker keys on absolute epochs,
// so a single Set covers every day without a refetch on each day tap.
export default function BookDate() {
  const params = useLocalSearchParams<{
    visitType: string;
    vetId: string;
    vetName: string;
    serviceIdx: string;
    petId?: string;
    petName?: string;
  }>();
  const visitType = asVisitType(params.visitType);
  const vetId = params.vetId ?? '';
  const vetName = params.vetName ?? '';
  const service = SERVICES[visitType][Number(params.serviceIdx)];

  const days = nextDays(5);
  const [dayIdx, setDayIdx] = useState(0);
  const day = days[dayIdx];

  const { data, loading, error, reload } = useLoad<{ pet: Pet | null; taken: Set<number> }>(async () => {
    const to = new Date(days[days.length - 1]);
    to.setDate(to.getDate() + 1);
    // Best-effort hint: a failed fetch just leaves nothing extra grayed out —
    // the DB unique index is the real double-book guard.
    const [pet, taken] = await Promise.all([
      // The pet home's picker chose, if the booking started there.
      params.petId ? getPet(params.petId) : getPrimaryPet(),
      getBookedSlots(vetId, days[0], to).catch(() => new Set<number>()),
    ]);
    return { pet, taken };
  });

  const taken = data?.taken ?? new Set<number>();
  const { timeIdx, setTimeIdx, submitting, onRequest } = useBookingSubmit({
    pet: data?.pet ?? null,
    vetId,
    vetName,
    visitType,
    service,
    day,
    taken,
    refetchTaken: reload,
  });

  // Which pet this is for, when it isn't simply the primary one. The name comes
  // with the params (the step that picked the pet already had it) — data.pet is
  // fetched for the booking itself, not to be read back here.
  const withVet = t('home.withVet', { name: vetName || t('apptUi.veterinarian') });
  const subtitle = params.petName ? `${params.petName} • ${withVet}` : withVet;

  // Full chrome up immediately; the pickers arrive as skeleton shapes in their
  // own footprint — day strip, hour grid, CTA.
  if (loading && !data)
    return (
      <BookScreen title={t('appts.selectDateTime')} subtitle={subtitle}>
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[76, 250, 54]} />
        </View>
      </BookScreen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const allGone = TIMES.every((slot) => isSlotPast(day, slot) || taken.has(slotDate(day, slot).getTime()));

  return (
    <BookScreen title={t('appts.selectDateTime')} subtitle={subtitle}>
      <Reveal order={0}>
        <DayPicker days={days} selectedIdx={dayIdx} onSelect={setDayIdx} />
      </Reveal>
      <Reveal order={1}>
        <TimeSlotPicker day={day} selectedIdx={timeIdx} onSelect={setTimeIdx} taken={taken} />
      </Reveal>
      {allGone ? (
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 12.5,
            color: colors.muted,
            textAlign: 'center',
            marginTop: 14,
          }}
        >
          {t('appts.noSlots')}
        </Text>
      ) : null}
      <Reveal order={2}>
        <Button
          label={CTA_LABEL[visitType]}
          onPress={onRequest}
          loading={submitting}
          disabled={allGone}
          style={{ marginTop: 18 }}
        />
      </Reveal>
    </BookScreen>
  );
}

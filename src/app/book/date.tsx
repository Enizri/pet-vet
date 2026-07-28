import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { BookScreen } from '@/components/appointments/BookScreen';
import { DayPicker } from '@/components/appointments/DayPicker';
import { TimeSlotPicker } from '@/components/appointments/TimeSlotPicker';
import { Button } from '@/components/ui/Button';
import { Reveal } from '@/components/ui/Reveal';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { getBookedSlots, getPet, getPrimaryPet, getVetHours } from '@/lib/api';
import { CTA_LABEL, isSlotPast, nextDays, slotDate, slotsForDay } from '@/lib/booking';
import { t } from '@/lib/i18n';
import { asVisitType } from '@/lib/services';
import { colors, fonts } from '@/lib/theme';
import type { Pet, VetHoursRow } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import { firstFutureSlot, useBookingSubmit } from '@/hooks/useBookingSubmit';

// Wizard step 4 (final): pick day + hour on one screen. Days sit in a row up
// top; the hours below are generated from the vet's weekly hours (vet_hours)
// for the selected day, minus taken slots. Taken slots are fetched once across
// the whole window — TimeSlotPicker keys on absolute epochs, so a single Set
// covers every day without a refetch on each day tap.
export default function BookDate() {
  const params = useLocalSearchParams<{
    visitType: string;
    vetId: string;
    vetName: string;
    serviceId: string;
    serviceName: string;
    servicePrice: string;
    petId?: string;
    petName?: string;
  }>();
  const visitType = asVisitType(params.visitType);
  const vetId = params.vetId ?? '';
  const vetName = params.vetName ?? '';
  // Snapshot carried from the service step — what the client saw is what the
  // booking will persist, even if the vet edits the menu meanwhile.
  const service = { name: params.serviceName ?? '', price: params.servicePrice ?? '' };

  const days = nextDays(5);
  const [dayIdx, setDayIdx] = useState(0);

  const { data, loading, error, reload } = useLoad<{ pet: Pet | null; hours: VetHoursRow[]; taken: Set<number> }>(
    async () => {
      const to = new Date(days[days.length - 1]);
      to.setDate(to.getDate() + 1);
      // Taken slots are a best-effort hint: a failed fetch just leaves nothing
      // extra grayed out — the DB unique index is the real double-book guard.
      const [pet, hours, taken] = await Promise.all([
        // The pet home's picker chose, if the booking started there.
        params.petId ? getPet(params.petId) : getPrimaryPet(),
        getVetHours(vetId),
        getBookedSlots(vetId, days[0], to).catch(() => new Set<number>()),
      ]);
      return { pet, hours, taken };
    },
  );

  const hours = data?.hours ?? [];
  const taken = data?.taken ?? new Set<number>();
  // Closed days (no vet_hours row for that weekday) are unpickable; if today is
  // closed, land on the first open day of the window.
  const closed = days.map((d) => slotsForDay(hours, d).length === 0);
  const firstOpen = closed.findIndex((c) => !c);
  const effectiveDayIdx = closed[dayIdx] && firstOpen !== -1 ? firstOpen : dayIdx;
  const day = days[effectiveDayIdx];
  const slots = slotsForDay(hours, day);

  const { timeIdx, setTimeIdx, submitting, onRequest } = useBookingSubmit({
    pet: data?.pet ?? null,
    vetId,
    vetName,
    visitType,
    service,
    day,
    slots,
    taken,
    refetchTaken: reload,
  });

  // The default slot is "first still in the future", but the hours aren't known
  // until the fetch lands — re-derive the default once it does.
  const loaded = !!data;
  useEffect(() => {
    if (loaded) setTimeIdx(firstFutureSlot(slots, day));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on load
  }, [loaded]);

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

  const allClosed = firstOpen === -1;
  const allGone = allClosed || slots.every((slot) => isSlotPast(day, slot) || taken.has(slotDate(day, slot).getTime()));

  return (
    <BookScreen title={t('appts.selectDateTime')} subtitle={subtitle}>
      <Reveal order={0}>
        <DayPicker
          days={days}
          selectedIdx={effectiveDayIdx}
          disabled={closed}
          onSelect={(i) => {
            setDayIdx(i);
            // Slot grids differ per weekday — re-land on the new day's first
            // future slot instead of carrying an index across days.
            setTimeIdx(firstFutureSlot(slotsForDay(hours, days[i]), days[i]));
          }}
        />
      </Reveal>
      <Reveal order={1}>
        <TimeSlotPicker day={day} slots={slots} selectedIdx={timeIdx} onSelect={setTimeIdx} taken={taken} />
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
          {t(allClosed ? 'appts.closedWeek' : 'appts.noSlots')}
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

import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Field } from '@/components/ui/Field';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { DayPicker } from '@/components/appointments/DayPicker';
import { ServicePicker } from '@/components/appointments/ServicePicker';
import { useClientBooking } from '@/hooks/useClientBooking';
import { formatTime } from '@/lib/format';
import { Stethoscope } from '@/lib/icons';
import { VISIT_TYPES } from '@/lib/services';
import { colors, fonts, radius } from '@/lib/theme';
import type { AvailabilitySlot } from '@/lib/types';
import { useVetSelection } from '@/lib/vetSelection';

export default function Book() {
  const router = useRouter();
  const { selectedVetId } = useVetSelection();
  const b = useClientBooking(undefined, selectedVetId);
  const [pickedDay, setPickedDay] = useState(0);

  // Group the vet's open slots by calendar day for the day-picker + time chips.
  const slotDays = useMemo<{ date: Date; slots: AvailabilitySlot[] }[]>(() => {
    const map = new Map<string, { date: Date; slots: AvailabilitySlot[] }>();
    for (const s of b.slots) {
      const d = new Date(s.starts_at);
      const key = d.toDateString();
      let entry = map.get(key);
      if (!entry) {
        const day = new Date(d);
        day.setHours(0, 0, 0, 0);
        entry = { date: day, slots: [] };
        map.set(key, entry);
      }
      entry.slots.push(s);
    }
    return [...map.values()];
  }, [b.slots]);

  if (b.loading && !b.data) return <Loading />;
  if (b.error && !b.data) return <ErrorView message={b.error} onRetry={b.reload} />;

  const noPets = b.pets.length === 0;
  const selectedPet = b.pets.find((p) => p.id === b.petId) ?? null;
  // Keep the selected day in range as the vet's slots change.
  const dayIdx = pickedDay < slotDays.length ? pickedDay : 0;
  const daySlots = slotDays[dayIdx]?.slots ?? [];

  return (
    <Screen refreshControl={<RefreshControl refreshing={b.refreshing} onRefresh={b.refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="Book a Visit" />

      {noPets ? (
        <Card style={{ gap: 10, alignItems: 'center', paddingVertical: 22 }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink }}>Add your dog first</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
            Create a pet profile so the vet knows who they are seeing.
          </Text>
          <Button label="Add a pet" onPress={() => router.push('/pet/new')} style={{ alignSelf: 'stretch' }} />
        </Card>
      ) : null}

      {/* 1 — choose a vet */}
      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 8, marginBottom: 12 }}>
        Choose a Veterinarian
      </Text>
      {b.vets.length === 0 ? (
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
          No veterinarians available yet.
        </Text>
      ) : (
        <View style={{ gap: 10 }}>
          {b.vets.map((vet) => {
            const selected = vet.id === b.vetId;
            return (
              <Pressable
                key={vet.id}
                onPress={() => {
                  b.selectVet(vet.id);
                  setPickedDay(0);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 13,
                  padding: 13,
                  borderRadius: radius.xl,
                  backgroundColor: selected ? colors.field : colors.card,
                  borderWidth: selected ? 1.5 : 1,
                  borderColor: selected ? colors.gold : colors.border,
                }}
              >
                <Avatar uri={vet.avatar_url} name={vet.full_name} size={46} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>
                    {vet.full_name || 'Veterinarian'}
                  </Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                    {[vet.specialty, vet.clinic_name].filter(Boolean).join(' • ') || 'General practice'}
                  </Text>
                </View>
                <Stethoscope size={18} color={selected ? colors.goldDeep : colors.muted2} strokeWidth={1.6} />
              </Pressable>
            );
          })}
        </View>
      )}

      {/* 2 — choose the visit type first, then a matching time */}
      {b.vetId ? (
        <>
          <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 22, marginBottom: 10 }}>
            What kind of visit?
          </Text>
          <SegmentedControl segments={VISIT_TYPES} value={b.visitType} onChange={b.selectVisitType} />

          <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 20, marginBottom: 12 }}>
            Choose a Time
          </Text>
          {b.slotsLoading ? (
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>Loading times…</Text>
          ) : slotDays.length === 0 ? (
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
              No {b.visitType} times are open right now. Try another visit type or vet.
            </Text>
          ) : (
            <>
              <DayPicker days={slotDays.map((d) => d.date)} selectedIdx={dayIdx} onSelect={setPickedDay} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 14 }}>
                {daySlots.map((slot) => {
                  const selected = slot.id === b.slotId;
                  return (
                    <Pressable
                      key={slot.id}
                      onPress={() => b.setSlotId(slot.id)}
                      style={{
                        paddingVertical: 11,
                        paddingHorizontal: 18,
                        borderRadius: radius.md,
                        backgroundColor: selected ? colors.forest : colors.card,
                        borderWidth: 1,
                        borderColor: selected ? colors.forest : colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: fonts.sansMed,
                          fontSize: 13,
                          color: selected ? colors.cream : colors.ink,
                        }}
                      >
                        {formatTime(slot.starts_at)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </>
      ) : null}

      {/* 3 — details + confirm */}
      {b.vetId && b.slotId && !noPets ? (
        <>
          {b.pets.length > 1 ? (
            <>
              <Text
                style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 22, marginBottom: 12 }}
              >
                For which pet?
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
                {b.pets.map((pet) => {
                  const selected = pet.id === b.petId;
                  return (
                    <Pressable
                      key={pet.id}
                      onPress={() => b.setPetId(pet.id)}
                      style={{
                        paddingVertical: 10,
                        paddingHorizontal: 14,
                        borderRadius: radius.pill,
                        backgroundColor: selected ? colors.forest : colors.card,
                        borderWidth: 1,
                        borderColor: selected ? colors.forest : colors.border,
                      }}
                    >
                      <Text
                        style={{ fontFamily: fonts.sansMed, fontSize: 12, color: selected ? colors.cream : colors.ink }}
                      >
                        {pet.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 22 }}>
            Reason for Visit
          </Text>
          <ServicePicker services={b.services} selectedIdx={b.serviceIdx} onSelect={b.setServiceIdx} />

          <View style={{ marginTop: 18 }}>
            <Field
              label="Anything the vet should know? (optional)"
              value={b.note}
              onChangeText={b.setNote}
              placeholder="e.g. Luna has been limping since yesterday"
              multiline
              style={{ minHeight: 70, textAlignVertical: 'top' }}
            />
          </View>

          <Button
            label={`Book ${selectedPet ? selectedPet.name + "'s" : ''} Visit`}
            onPress={b.confirm}
            loading={b.submitting}
            style={{ marginTop: 18 }}
          />
        </>
      ) : null}
    </Screen>
  );
}

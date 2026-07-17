import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Field } from '@/components/ui/Field';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { InfoCell } from '@/components/pets/InfoCell';
import { getAppointment, getPet, listProfilesByIds, setAppointmentStatus, updateAppointmentNotes } from '@/lib/api';
import { STATUS_TONE, VET_STATUS_OPTIONS, statusLabel } from '@/lib/appt-status';
import { errorMessage } from '@/lib/errors';
import { ageString, formatApptDateTime } from '@/lib/format';
import { Calendar, ChevronLeft, MessageCircle, Scale, Star, User } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';
import type { Appointment, ApptStatus, Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

type Detail = { appt: Appointment; pet: Pet | null; clientName: string };

export default function AppointmentDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, loading, error, reload, setData } = useLoad<Detail>(async () => {
    const a = await getAppointment(id);
    if (!a) throw new Error('Appointment not found.');
    const [pet, profiles] = await Promise.all([
      a.pet_id ? getPet(a.pet_id) : Promise.resolve(null),
      listProfilesByIds([a.owner_id]),
    ]);
    return { appt: a, pet, clientName: profiles[0]?.full_name || 'Client' };
  });

  // The note field tracks edits locally; until touched it shows the saved value.
  const [noteEdit, setNoteEdit] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const { appt, pet, clientName } = data;
  const note = noteEdit ?? appt.notes ?? '';

  async function onSetStatus(status: ApptStatus) {
    if (status === appt.status) return;
    setSavingStatus(true);
    try {
      await setAppointmentStatus(appt.id, status);
      setData((prev) => (prev ? { ...prev, appt: { ...prev.appt, status } } : prev));
    } catch (e) {
      Alert.alert('Could not update', errorMessage(e));
    } finally {
      setSavingStatus(false);
    }
  }

  async function onSaveNote() {
    const trimmed = note.trim();
    setSavingNote(true);
    try {
      await updateAppointmentNotes(appt.id, trimmed);
      setData((prev) => (prev ? { ...prev, appt: { ...prev.appt, notes: trimmed } } : prev));
      setNoteEdit(null);
      Alert.alert('Saved', 'Visit note updated.');
    } catch (e) {
      Alert.alert('Could not save', errorMessage(e));
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 4, paddingBottom: 14 }}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ChevronLeft size={24} color={colors.ink} strokeWidth={1.7} />
        </Pressable>
        <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: colors.ink }}>Appointment</Text>
      </View>

      {/* Summary */}
      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>{appt.service_name}</Text>
          <Badge label={statusLabel(appt.status)} tone={STATUS_TONE[appt.status]} />
        </View>
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
          {formatApptDateTime(appt.scheduled_at)} • {appt.visit_type}
          {appt.price ? ` • ${appt.price}` : ''}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <User size={15} color={colors.gold} strokeWidth={1.7} />
          <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.ink }}>{clientName}</Text>
        </View>
      </Card>

      {/* Dog details */}
      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 22, marginBottom: 12 }}>
        Patient
      </Text>
      {pet ? (
        <Card style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar uri={pet.photo_url} name={pet.name} size={54} rounded={16} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>{pet.name}</Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, marginTop: 1 }}>
                {[pet.species, pet.breed].filter(Boolean).join(' • ')}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
            <InfoCell
              icon={<Calendar size={16} color={colors.gold} strokeWidth={1.7} />}
              label="Age"
              value={ageString(pet.birthdate) || '—'}
            />
            <InfoCell
              icon={<Star size={16} color={colors.gold} strokeWidth={1.7} />}
              label="Sex"
              value={[pet.sex, pet.spayed ? 'Fixed' : null].filter(Boolean).join(' • ') || '—'}
            />
            <InfoCell
              icon={<Scale size={16} color={colors.gold} strokeWidth={1.7} />}
              label="Weight"
              value={pet.weight_lbs ? `${pet.weight_lbs} lb` : '—'}
            />
            <InfoCell
              icon={<Star size={16} color={colors.gold} strokeWidth={1.7} />}
              label="Allergies"
              value={pet.allergies.length ? pet.allergies.join(', ') : 'None'}
            />
          </View>
          {pet.medical_notes ? (
            <View>
              <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.muted2, marginBottom: 3 }}>
                Medical notes
              </Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.ink, lineHeight: 18 }}>
                {pet.medical_notes}
              </Text>
            </View>
          ) : null}
        </Card>
      ) : (
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>Pet details unavailable.</Text>
      )}

      {/* Status control */}
      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 22, marginBottom: 12 }}>
        Outcome
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
        {VET_STATUS_OPTIONS.map((s) => {
          const active = s === appt.status;
          return (
            <Pressable
              key={s}
              disabled={savingStatus}
              onPress={() => onSetStatus(s)}
              style={{
                paddingVertical: 10,
                paddingHorizontal: 14,
                borderRadius: radius.pill,
                backgroundColor: active ? colors.forest : colors.card,
                borderWidth: 1,
                borderColor: active ? colors.forest : colors.border,
                opacity: savingStatus ? 0.6 : 1,
              }}
            >
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 12, color: active ? colors.cream : colors.ink }}>
                {statusLabel(s)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Visit note */}
      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 22, marginBottom: 10 }}>
        Visit Note
      </Text>
      <Field
        value={note}
        onChangeText={setNoteEdit}
        placeholder="Findings, treatment, follow-up…"
        multiline
        style={{ minHeight: 90, textAlignVertical: 'top' }}
      />
      <Button label="Save Note" onPress={onSaveNote} loading={savingNote} style={{ marginTop: 12 }} />

      {/* Message client */}
      <Button
        label="Message Client"
        variant="secondary"
        onPress={() => router.push(`/chat/${appt.owner_id}?peerName=${encodeURIComponent(clientName)}`)}
        style={{ marginTop: 12 }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10 }}>
        <MessageCircle size={13} color={colors.muted2} strokeWidth={1.7} />
        <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted2 }}>
          Chat with {clientName} about this visit
        </Text>
      </View>
    </Screen>
  );
}

import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, Text, View } from 'react-native';
import { AttachmentRow } from '@/components/pets/AttachmentRow';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { addVetCareEvent, listCareEvents, listVetClients, vetUpdatePet, type VetClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { upcomingAppointments } from '@/lib/booking';
import { pickAndUploadCareFile, type PickedCareFile } from '@/lib/careFiles';
import { errorMessage } from '@/lib/errors';
import { ageString, formatLongDate } from '@/lib/format';
import { CareIconMap, Paperclip } from '@/lib/icons';
import { t, useLang } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import { isVetSide, type CareEvent, type CareIcon, type Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// One client's file, as their vet sees it: who they are, every pet, and the
// chart of each — editable here, because a vet who can only read the chart ends
// up keeping the real one somewhere else. Writes go through the two 0008 RPCs;
// what they save lands on the client's own screens, since the rows belong to
// the client either way.

type Loaded = { client: VetClient | undefined; events: CareEvent[] };

// The care-event types a vet files, each with the icon the timeline draws for it.
const RECORD_TYPES: { type: CareEvent['type']; icon: CareIcon; label: () => string }[] = [
  { type: 'vaccine', icon: 'syringe', label: () => t('vet.recordTypeVaccine') },
  { type: 'treatment', icon: 'pill', label: () => t('vet.recordTypeTreatment') },
  { type: 'visit', icon: 'shieldcheck', label: () => t('vet.recordTypeVisit') },
  { type: 'test', icon: 'star', label: () => t('vet.recordTypeTest') },
];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function ClientFile() {
  useLang(); // stack screen — outside the tab pager's lang subscription
  const { colors } = useTheme();
  const { ownerId } = useLocalSearchParams<{ ownerId: string }>();
  const { user, role } = useAuth();

  // ponytail: the whole roster plus every patient's events, then filtered here.
  // Two queries either way (listCareEvents is RLS-scoped to this vet's
  // patients), and it reuses the loader the other two screens already run.
  const { data, loading, refreshing, error, reload, refresh } = useLoad<Loaded>(async () => {
    const [clients, events] = await Promise.all([listVetClients(user!.id), listCareEvents()]);
    return { client: clients.find((c) => c.owner.id === ownerId), events };
  });

  if (role && !isVetSide(role)) return <Redirect href="/" />;

  const client = data?.client;

  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <StackHeader title={t('vet.clientTitle')} onBack={() => router.back()} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[90, 200, 200]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const owner = client?.owner;
  const appts = client?.appts ?? [];
  const next = upcomingAppointments(appts).length;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <StackHeader
        title={owner?.full_name || t('vet.clientFallback')}
        subtitle={owner?.city ?? undefined}
        onBack={() => router.back()}
      />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar uri={owner?.avatar_url ?? null} name={owner?.full_name ?? null} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink }}>
            {owner?.full_name || t('vet.clientFallback')}
          </Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 2 }}>
            {appts.length === 1
              ? t('vet.visitCountOne', { count: 1 })
              : t('vet.visitCountOther', { count: appts.length })}
            {next > 0 ? t('vet.upcomingSuffix', { count: next }) : ''}
          </Text>
        </View>
      </Card>

      <View style={{ gap: 12, marginTop: 14 }}>
        {(client?.pets ?? []).length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
              {t('vet.clientNoPets')}
            </Text>
          </Card>
        ) : (
          (client?.pets ?? []).map((pet) => (
            <PetCard
              key={pet.id}
              pet={pet}
              events={(data?.events ?? []).filter((e) => e.pet_id === pet.id)}
              onSaved={reload}
            />
          ))
        )}
      </View>
    </Screen>
  );
}

type Chart = { breed: string; birthdate: string; weight: string; allergies: string; notes: string };
type RecordDraft = { type: CareEvent['type']; title: string; note: string; date: string; files: PickedCareFile[] };

function chartOf(pet: Pet): Chart {
  return {
    breed: pet.breed ?? '',
    birthdate: pet.birthdate ?? '',
    weight: pet.weight_lbs === null ? '' : String(pet.weight_lbs),
    allergies: pet.allergies.join(', '),
    notes: pet.medical_notes ?? '',
  };
}

// Today as YYYY-MM-DD in the phone's own timezone — toISOString() would hand
// back yesterday for anyone east of UTC after 22:00, which is most of Israel's
// evening clinic hours.
function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function PetCard({ pet, events, onSaved }: { pet: Pet; events: CareEvent[]; onSaved: () => Promise<void> }) {
  const { colors } = useTheme();
  // Only one form open at a time — two stacked editors inside one card is a
  // screen, not a card.
  const [chart, setChart] = useState<Chart | null>(null);
  const [record, setRecord] = useState<RecordDraft | null>(null);
  const [saving, setSaving] = useState(false);

  const line = [
    pet.breed,
    ageString(pet.birthdate),
    pet.weight_lbs ? t('vet.weightLbs', { weight: pet.weight_lbs }) : null,
  ]
    .filter(Boolean)
    .join(' • ');

  async function saveChart() {
    const c = chart!;
    if (c.birthdate.trim() && !ISO_DATE.test(c.birthdate.trim())) {
      Alert.alert(t('vet.invalidDateTitle'), t('vet.invalidDateBody'));
      return;
    }
    const weight = c.weight.trim() ? Number(c.weight.replace(',', '.')) : null;
    if (weight !== null && !Number.isFinite(weight)) {
      Alert.alert(t('vet.invalidWeightTitle'), t('vet.invalidWeightBody'));
      return;
    }
    setSaving(true);
    try {
      await vetUpdatePet(pet.id, {
        breed: c.breed.trim() || null,
        birthdate: c.birthdate.trim() || null,
        weight_lbs: weight,
        // Split on commas, drop the blanks: "Chicken, , Pollen," is what a
        // half-edited list actually looks like.
        allergies: c.allergies
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
        medical_notes: c.notes.trim() || null,
      });
      setChart(null);
      await onSaved();
    } catch (e) {
      Alert.alert(t('vet.saveFailTitle'), errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function attach() {
    try {
      const res = await pickAndUploadCareFile(pet.id);
      if (res.status === 'success') setRecord((r) => (r ? { ...r, files: [...r.files, res.file] } : r));
    } catch (e) {
      Alert.alert(t('vet.attachFailTitle'), errorMessage(e));
    }
  }

  async function saveRecord() {
    const r = record!;
    if (!r.title.trim()) {
      Alert.alert(t('vet.recordTitleRequiredTitle'), t('vet.recordTitleRequiredBody'));
      return;
    }
    if (r.date.trim() && !ISO_DATE.test(r.date.trim())) {
      Alert.alert(t('vet.invalidDateTitle'), t('vet.invalidDateBody'));
      return;
    }
    setSaving(true);
    try {
      await addVetCareEvent(pet.id, {
        type: r.type,
        title: r.title,
        subtitle: r.note,
        occurred_at: r.date.trim() || null,
        icon: RECORD_TYPES.find((x) => x.type === r.type)!.icon,
        attachment_paths: r.files.map((f) => f.path),
      });
      setRecord(null);
      await onSaved();
    } catch (e) {
      Alert.alert(t('vet.saveFailTitle'), errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
        <Avatar uri={pet.photo_url} name={pet.name} size={44} rounded={13} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.sansMed, fontSize: 13.5, color: colors.ink }}>{pet.name}</Text>
          {line ? (
            <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 1 }}>{line}</Text>
          ) : null}
        </View>
      </View>

      {pet.allergies.length > 0 && (
        <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.danger }}>
          {t('vet.allergies', { list: pet.allergies.join(', ') })}
        </Text>
      )}
      {pet.medical_notes ? (
        <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.ink, lineHeight: 17 }}>
          {pet.medical_notes}
        </Text>
      ) : null}

      {chart ? (
        <View style={{ gap: 10 }}>
          <Field
            label={t('vet.breedField')}
            value={chart.breed}
            onChangeText={(breed) => setChart({ ...chart, breed })}
            autoFocus
          />
          <Field
            label={t('vet.birthdateField')}
            value={chart.birthdate}
            onChangeText={(birthdate) => setChart({ ...chart, birthdate })}
            placeholder="2020-04-01"
            ltr
          />
          <Field
            label={t('vet.weightField')}
            value={chart.weight}
            onChangeText={(weight) => setChart({ ...chart, weight })}
            keyboardType="decimal-pad"
          />
          <Field
            label={t('vet.allergiesField')}
            value={chart.allergies}
            onChangeText={(allergies) => setChart({ ...chart, allergies })}
          />
          <Field
            label={t('vet.notesField')}
            value={chart.notes}
            onChangeText={(notes) => setChart({ ...chart, notes })}
            multiline
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label={t('common.cancel')} variant="secondary" style={{ flex: 1 }} onPress={() => setChart(null)} />
            <Button label={t('vet.saveChart')} style={{ flex: 1 }} loading={saving} onPress={saveChart} />
          </View>
        </View>
      ) : record ? (
        <View style={{ gap: 10 }}>
          <SegmentedControl
            segments={RECORD_TYPES.map((x) => x.label())}
            value={RECORD_TYPES.find((x) => x.type === record.type)!.label()}
            onChange={(label) =>
              setRecord({ ...record, type: RECORD_TYPES.find((x) => x.label() === label)?.type ?? 'visit' })
            }
            dark={false}
          />
          <Field
            label={t('vet.recordTitleField')}
            value={record.title}
            onChangeText={(title) => setRecord({ ...record, title })}
            placeholder={t('vet.recordTitlePlaceholder')}
            autoFocus
          />
          <Field
            label={t('vet.recordNoteField')}
            value={record.note}
            onChangeText={(note) => setRecord({ ...record, note })}
            placeholder={t('vet.recordNotePlaceholder')}
            multiline
          />
          <Field
            label={t('vet.recordDateField')}
            value={record.date}
            onChangeText={(date) => setRecord({ ...record, date })}
            ltr
          />
          {record.files.map((f) => (
            <View key={f.path} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Paperclip size={13} color={colors.muted} strokeWidth={1.7} />
              <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, flex: 1 }} numberOfLines={1}>
                {f.name}
              </Text>
            </View>
          ))}
          <Button label={t('vet.attachFile')} variant="secondary" onPress={attach} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              label={t('common.cancel')}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => setRecord(null)}
            />
            <Button label={t('vet.saveRecord')} style={{ flex: 1 }} loading={saving} onPress={saveRecord} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label={t('vet.editChart')}
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => setChart(chartOf(pet))}
          />
          <Button
            label={t('vet.addRecord')}
            style={{ flex: 1 }}
            onPress={() => setRecord({ type: 'vaccine', title: '', note: '', date: today(), files: [] })}
          />
        </View>
      )}

      <RecentRecords events={events} />

      <Pressable onPress={() => router.push(`/records/${pet.id}`)} style={{ paddingVertical: 4 }}>
        <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.ink, textAlign: 'center' }}>
          {t('vet.openRecords')}
        </Text>
      </Pressable>
    </Card>
  );
}

// The last three lines of the timeline, so the vet can see what they just filed
// without leaving for the full medical file.
function RecentRecords({ events }: { events: CareEvent[] }) {
  const { colors } = useTheme();
  if (events.length === 0)
    return <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2 }}>{t('vet.noRecords')}</Text>;

  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontFamily: fonts.sansMed, fontSize: 11.5, color: colors.muted }}>{t('vet.recentRecords')}</Text>
      {events.slice(0, 3).map((e) => {
        const Icon = CareIconMap[e.icon] ?? CareIconMap.star;
        return (
          <View key={e.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
            <Icon size={15} color={colors.goldDeep} strokeWidth={1.7} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 12, color: colors.ink }}>{e.title}</Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted2, marginTop: 1 }}>
                {formatLongDate(e.occurred_at)}
              </Text>
              {/* Coalesced: a database still short of 0008 has no such column. */}
              {(e.attachment_paths ?? []).map((path) => (
                <AttachmentRow key={path} path={path} />
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

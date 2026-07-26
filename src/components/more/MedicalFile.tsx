import { type ComponentType } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { GlassCard } from '@/components/ui/GlassCard';
import { Divider, SettingRow } from '@/components/more/SettingRow';
import { attendedAppointments, upcomingAppointments } from '@/lib/booking';
import { formatApptDateTime, formatLongDate } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { TKey } from '@/lib/i18n/en';
import { Calendar, ClipboardList, FileCheck, FolderOpen, Syringe, TestTubes, type IconProps } from '@/lib/icons';
import { fonts, radius, useTheme } from '@/lib/theme';
import type { Appointment, CareEvent, Pet } from '@/lib/types';

// "Information from the medical file" — the record sections for one pet.
// A pet's file is per-pet, so with more than one pet the switcher above picks
// whose file you're looking at (one pet needs no picker).
//
// Every row states what's actually in it (a count, or the next visit) so the
// menu answers "is there anything here?" without a tap. Rows that have no
// screen behind them yet carry a SOON badge and no press handler: an inert row
// that navigates nowhere is the bug ISSUES/010 closed.

// Sections the records screen can actually render (see app/records/[petId].tsx).
export type RecordSection = 'timeline' | 'vaccines' | 'visits';

type Row = { key: string; Icon: ComponentType<IconProps>; label: TKey; section?: RecordSection };

const ROWS: Row[] = [
  { key: 'timeline', Icon: ClipboardList, label: 'records.timeline', section: 'timeline' },
  { key: 'visits', Icon: Calendar, label: 'records.visits', section: 'visits' },
  { key: 'vaccines', Icon: Syringe, label: 'records.vaccines', section: 'vaccines' },
  { key: 'tests', Icon: TestTubes, label: 'records.tests' },
  { key: 'documents', Icon: FolderOpen, label: 'records.documents' },
  { key: 'authorizations', Icon: FileCheck, label: 'records.authorizations' },
];

// No plural machinery in this app's i18n, so the singular is its own key rather
// than "1 entries".
function countLabel(n: number, one: TKey, many: TKey, none: TKey): string {
  if (n === 0) return t(none);
  return n === 1 ? t(one) : t(many, { count: n });
}

export function MedicalFile({
  pets,
  events,
  appts,
  loading,
  selectedId,
  onSelectPet,
  onOpenSection,
}: {
  pets: Pet[];
  // Every pet's events / appointments — filtered here by the selected pet, so
  // switching pets costs no refetch.
  events: CareEvent[];
  appts: Appointment[];
  // The rows are up but their counts aren't in yet — hosts that paint from a
  // cached pet ahead of the fetch (pet/[id]) pass this so the detail lines
  // shimmer instead of reading "nothing yet" and then correcting themselves.
  loading?: boolean;
  selectedId: string | null;
  onSelectPet: (id: string) => void;
  onOpenSection: (petId: string, section: RecordSection) => void;
}) {
  const { colors } = useTheme();

  if (!pets.length) {
    return (
      <GlassCard style={{ marginTop: 12, padding: 18 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
          {t('records.noPets')}
        </Text>
      </GlassCard>
    );
  }

  const petId = selectedId ?? pets[0].id;
  const petEvents = events.filter((e) => e.pet_id === petId);
  const petAppts = appts.filter((a) => a.pet_id === petId);
  const vaccines = petEvents.filter((e) => e.type === 'vaccine');
  const nextVisit = upcomingAppointments(petAppts)[0];

  // Detail line per row. Undefined = nothing to say (the SOON badge speaks).
  const SUBS: Record<string, string | undefined> = {
    timeline: petEvents.length
      ? t('records.timelineSub', {
          count: petEvents.length,
          date: formatLongDate(petEvents[0].occurred_at),
        })
      : t('records.timelineNone'),
    visits: nextVisit
      ? t('records.visitsNext', { when: formatApptDateTime(nextVisit.scheduled_at) })
      : // Only visits that happened — a cancelled or missed booking is not a visit.
        countLabel(
          attendedAppointments(petAppts).length,
          'records.visitsOne',
          'records.visitsMany',
          'records.visitsNone',
        ),
    vaccines: countLabel(vaccines.length, 'records.vaccinesOne', 'records.vaccinesMany', 'records.vaccinesNone'),
  };

  return (
    <View>
      {pets.length > 1 ? <PetSwitcher pets={pets} selectedId={petId} onSelect={onSelectPet} /> : null}

      <GlassCard style={{ marginTop: 12, paddingVertical: 4, paddingHorizontal: 0 }}>
        {ROWS.map((row, i) => (
          <View key={row.key}>
            {i > 0 ? <Divider /> : null}
            <SettingRow
              icon={<row.Icon size={18} color={colors.gold} strokeWidth={1.7} />}
              label={t(row.label)}
              sub={SUBS[row.key]}
              subLoading={loading && !!row.section}
              chevron={!!row.section}
              right={row.section ? undefined : <Badge label={t('more.soon')} />}
              onPress={row.section ? () => onOpenSection(petId, row.section!) : undefined}
            />
          </View>
        ))}
      </GlassCard>
    </View>
  );
}

// Avatar + name pills, one per pet. Scrolls rather than wraps — the pack can
// grow and the section header shouldn't reflow when it does.
function PetSwitcher({
  pets,
  selectedId,
  onSelect,
}: {
  pets: Pet[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // bleed past Screen's 20px padding so the row runs off both edges
      style={{ marginHorizontal: -20, marginTop: 12 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
    >
      {pets.map((pet) => (
        <Pill
          key={pet.id}
          active={pet.id === selectedId}
          onPress={() => onSelect(pet.id)}
          label={pet.name}
          photo={pet.photo_urls?.length ? pet.photo_urls[0] : pet.photo_url}
        />
      ))}
    </ScrollView>
  );
}

function Pill({
  active,
  label,
  photo,
  onPress,
}: {
  active: boolean;
  label: string;
  photo?: string | null;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: active ? colors.forest : colors.borderSoft,
        backgroundColor: active ? colors.forest : colors.card,
      }}
    >
      <Avatar uri={photo} name={label} size={26} />
      <Text
        numberOfLines={1}
        style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: active ? colors.cream : colors.ink }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

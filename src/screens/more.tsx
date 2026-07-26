import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { MedicalFile, type RecordSection } from '@/components/more/MedicalFile';
import { ProfileTiles, type MorePanel } from '@/components/more/ProfileTiles';
import { RemindersList } from '@/components/more/RemindersList';
import { getProfile, listAppointments, listCareEvents, listPets, listReminders } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { upcomingAppointments } from '@/lib/booking';
import { t } from '@/lib/i18n';
import { Bell } from '@/lib/icons';
import { colors } from '@/lib/theme';
import type { Appointment, CareEvent, Pet, Profile, Reminder } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// The account menu, laid out like a health-fund app: who you are, three account
// tiles, then "information from the medical file" — the per-pet record sections,
// each stating what's in it. The tiles push their own screens (account/[panel]);
// the record rows push records/[petId]. Reminders keep their place at the
// bottom; the old Reminders/Recent/Plans segmented control is gone (Recent
// duplicated the Appointments tab, and Plans is now a SOON row).
export default function More() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{
    reminders: Reminder[];
    profile: Profile | null;
    appts: Appointment[];
    pets: Pet[];
    events: CareEvent[];
  }>(async () => {
    // listCareEvents with no pet id = every pet's events in one round trip, so
    // the switcher can move without a refetch (RLS scopes it to the owner).
    const [reminders, profile, appts, pets, events] = await Promise.all([
      listReminders(),
      getProfile(user!.id),
      listAppointments(),
      listPets(),
      listCareEvents(),
    ]);
    return { reminders, profile, appts, pets, events };
  });
  // ponytail: which pet's file is showing is per-mount — null falls back to the
  // primary pet. Persist it (AsyncStorage, alongside `lang`) if users ask.
  const [petId, setPetId] = useState<string | null>(null);

  // Title, the profile card, then the reminder and menu rows.
  if (loading && !data) return <SkeletonScreen shapes={[40, 104, 76, 76, 62, 62]} />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  // Booked visits belong in Reminders too — map upcoming appointments into
  // reminder rows and merge by due date, soonest first.
  const apptReminders: Reminder[] = upcomingAppointments(data?.appts ?? []).map((a) => ({
    id: `appt-${a.id}`,
    owner_id: a.owner_id,
    pet_id: a.pet_id,
    type: 'appointment',
    title: a.service_name,
    subtitle: [a.visit_type, a.vet_name].filter(Boolean).join(' • '),
    icon: 'calendar',
    due_at: a.scheduled_at,
    status: 'upcoming',
    created_at: a.created_at,
  }));
  const reminders = [...(data?.reminders ?? []).filter((r) => r.status === 'upcoming'), ...apptReminders].sort(
    (a, b) => new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime(),
  );
  const name = data?.profile?.full_name?.trim() || t('settings.yourProfile');

  function openPanel(panel: MorePanel) {
    router.push({ pathname: '/account/[panel]', params: { panel } });
  }

  function openSection(pet: string, section: RecordSection) {
    router.push({ pathname: '/records/[petId]', params: { petId: pet, section } });
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader
        title={t('more.title')}
        right={
          <CircleButton>
            <Bell size={17} color={colors.gold} strokeWidth={1.6} />
          </CircleButton>
        }
      />

      <ProfileTiles name={name} email={user?.email ?? undefined} onSelect={openPanel} />

      <View style={{ marginTop: 28 }}>
        <SectionTitle title={t('more.medicalFile')} />
      </View>
      <MedicalFile
        pets={data?.pets ?? []}
        events={data?.events ?? []}
        appts={data?.appts ?? []}
        selectedId={petId}
        onSelectPet={setPetId}
        onOpenSection={openSection}
      />

      <RemindersList reminders={reminders} />
    </Screen>
  );
}

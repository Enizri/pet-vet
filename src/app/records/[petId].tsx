import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
// ScrollView from gesture-handler (not react-native) — same reason as
// pet/[id].tsx: the root stack's full-width back-swipe pan otherwise wins every
// vertical drag and scrolling dies.
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { ApptRow } from '@/components/appointments/ApptRow';
import { CareTimeline } from '@/components/pets/CareTimeline';
import type { RecordSection } from '@/components/more/MedicalFile';
import { getPet, listAppointments, listCareEvents } from '@/lib/api';
import { recentAppointments, upcomingAppointments } from '@/lib/booking';
import { t, useLang } from '@/lib/i18n';
import type { TKey } from '@/lib/i18n/en';
import { colors, fonts } from '@/lib/theme';
import type { Appointment, CareEvent, Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Read-only medical file for one pet, opened from the More menu. Three
// sections off one route (?section=): the full care timeline, vaccines only,
// and this pet's visits. All read-only — editing a pet is pet/[id].tsx.
const TITLES: Record<RecordSection, TKey> = {
  timeline: 'records.timeline',
  vaccines: 'records.vaccines',
  visits: 'records.visits',
};

export default function PetRecords() {
  useLang(); // stack screen — outside the tab pager's lang subscription
  const router = useRouter();
  // `petId`, not `id` — a second `[id]` route would collide with pet/[id] in
  // expo-router's typed-route union.
  const { petId, section } = useLocalSearchParams<{ petId: string; section?: string }>();
  const view: RecordSection = section === 'vaccines' || section === 'visits' ? section : 'timeline';

  const { data, loading, error, reload } = useLoad<{ pet: Pet | null; events: CareEvent[]; appts: Appointment[] }>(
    async () => {
      const [pet, events, appts] = await Promise.all([getPet(petId), listCareEvents(petId), listAppointments()]);
      return { pet, events, appts: appts.filter((a) => a.pet_id === petId) };
    },
  );

  const events = view === 'vaccines' ? (data?.events ?? []).filter((e) => e.type === 'vaccine') : (data?.events ?? []);
  const appts = data?.appts ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <StackHeader title={t(TITLES[view])} subtitle={data?.pet?.name} onBack={() => router.back()} />

        {loading && !data ? (
          <Loading />
        ) : error && !data ? (
          <ErrorView message={error} onRetry={reload} />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            {view === 'visits' ? (
              <VisitList appts={appts} />
            ) : (
              // CareTimeline renders its own section title + empty state.
              <CareTimeline events={events} />
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

function VisitList({ appts }: { appts: Appointment[] }) {
  const upcoming = upcomingAppointments(appts);
  const recent = recentAppointments(appts);

  if (!upcoming.length && !recent.length) {
    return <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>{t('records.noVisits')}</Text>;
  }

  return (
    <View style={{ gap: 22 }}>
      {upcoming.length ? (
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{t('appts.upcoming')}</Text>
          {upcoming.map((a) => (
            <ApptRow key={a.id} appt={a} />
          ))}
        </View>
      ) : null}
      {recent.length ? (
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{t('appts.recentVisits')}</Text>
          {recent.map((a) => (
            <ApptRow key={a.id} appt={a} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

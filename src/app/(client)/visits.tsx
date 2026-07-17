import { RefreshControl, Text, View } from 'react-native';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { ApptRow } from '@/components/appointments/ApptRow';
import { cancelAppointment, listAppointments } from '@/lib/api';
import { recentAppointments, upcomingAppointments } from '@/lib/booking';
import { confirmAction, notify } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { formatApptDateTime } from '@/lib/format';
import { colors, fonts } from '@/lib/theme';
import type { Appointment } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function Visits() {
  const { data, loading, refreshing, error, reload, refresh } = useLoad<Appointment[]>(() => listAppointments());

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const appts = data ?? [];
  const upcoming = upcomingAppointments(appts);
  const recent = recentAppointments(appts);

  function onCancel(a: Appointment) {
    confirmAction(
      {
        title: 'Cancel this visit?',
        message: `${a.service_name} • ${formatApptDateTime(a.scheduled_at)}`,
        confirmLabel: 'Cancel visit',
        destructive: true,
      },
      async () => {
        try {
          await cancelAppointment(a.id);
          await reload();
        } catch (e) {
          notify('Could not cancel', errorMessage(e));
        }
      },
    );
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="My Visits" />

      <SectionTitle title="Upcoming" />
      <View style={{ gap: 10, marginTop: 12 }}>
        {upcoming.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
            Nothing booked yet — head to Book to schedule a visit.
          </Text>
        ) : (
          upcoming.map((a) => <ApptRow key={a.id} appt={a} onCancel={() => onCancel(a)} />)
        )}
      </View>

      {recent.length > 0 && (
        <>
          <View style={{ marginTop: 24 }}>
            <SectionTitle title="Past Visits" />
          </View>
          <View style={{ gap: 10, marginTop: 12 }}>
            {recent.map((a) => (
              <ApptRow key={a.id} appt={a} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { IconChip } from '@/components/ui/IconChip';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { listPetsByIds, listProfilesByIds, listVetAppointments } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isApptDone } from '@/lib/booking';
import { formatApptDateTime } from '@/lib/format';
import { House, Phone } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Appointment } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import { STATUS_TONE, statusLabel } from '@/lib/appt-status';

type VetAppt = { appt: Appointment; petName: string; clientName: string };
type VetData = { upcoming: VetAppt[]; past: VetAppt[] };

export default function VetAppointments() {
  const router = useRouter();
  const { user } = useAuth();
  const vetId = user?.id ?? '';

  const { data, loading, refreshing, error, reload, refresh } = useLoad<VetData>(async () => {
    const appts = await listVetAppointments(vetId);
    const petIds = [...new Set(appts.map((a) => a.pet_id).filter(Boolean) as string[])];
    const clientIds = [...new Set(appts.map((a) => a.owner_id))];
    const [pets, profiles] = await Promise.all([listPetsByIds(petIds), listProfilesByIds(clientIds)]);
    const petName = new Map(pets.map((p) => [p.id, p.name]));
    const clientName = new Map(profiles.map((p) => [p.id, p.full_name || 'Client']));
    const rows = appts.map((appt) => ({
      appt,
      petName: (appt.pet_id && petName.get(appt.pet_id)) || 'Pet',
      clientName: clientName.get(appt.owner_id) ?? 'Client',
    }));
    const now = Date.now();
    const upcoming = rows.filter(
      (r) => r.appt.status === 'scheduled' && new Date(r.appt.scheduled_at).getTime() >= now,
    );
    const past = rows
      .filter((r) => r.appt.status !== 'scheduled' || new Date(r.appt.scheduled_at).getTime() < now)
      .sort((a, b) => new Date(b.appt.scheduled_at).getTime() - new Date(a.appt.scheduled_at).getTime());
    return { upcoming, past };
  });

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const { upcoming, past } = data ?? { upcoming: [], past: [] };

  const Row = ({ row }: { row: VetAppt }) => {
    const Icon = row.appt.visit_type === 'Virtual' ? Phone : House;
    const done = isApptDone(row.appt);
    return (
      <Pressable onPress={() => router.push({ pathname: '/appointment/[id]', params: { id: row.appt.id } })}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }}>
          <IconChip size={38} rounded={11}>
            <Icon size={18} color={colors.goldDeep} strokeWidth={1.6} />
          </IconChip>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.ink }}>
              {row.petName} · {row.clientName}
            </Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
              {row.appt.service_name} • {formatApptDateTime(row.appt.scheduled_at)}
            </Text>
          </View>
          <Badge
            label={row.appt.status === 'scheduled' ? row.appt.visit_type : statusLabel(row.appt.status)}
            tone={row.appt.status === 'scheduled' ? 'scheduled' : done ? 'done' : STATUS_TONE[row.appt.status]}
          />
        </Card>
      </Pressable>
    );
  };

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="Appointments" />

      <SectionTitle title="Upcoming" />
      <View style={{ gap: 10, marginTop: 12 }}>
        {upcoming.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
            No upcoming appointments. Open Schedule to add availability.
          </Text>
        ) : (
          upcoming.map((r) => <Row key={r.appt.id} row={r} />)
        )}
      </View>

      {past.length > 0 && (
        <>
          <View style={{ marginTop: 24 }}>
            <SectionTitle title="Past" />
          </View>
          <View style={{ gap: 10, marginTop: 12 }}>
            {past.map((r) => (
              <Row key={r.appt.id} row={r} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

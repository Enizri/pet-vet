import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorView } from '../../components/ErrorView';
import { IconChip } from '../../components/IconChip';
import { Loading } from '../../components/Loading';
import { Screen } from '../../components/Screen';
import { CircleButton, ScreenHeader } from '../../components/ScreenHeader';
import { SectionTitle } from '../../components/SectionTitle';
import { SegmentedControl } from '../../components/SegmentedControl';
import { cancelAppointment, createAppointment, getPrimaryPet, listAppointments } from '../../lib/api';
import { formatApptDateTime } from '../../lib/format';
import { Bell, House, Phone, ServiceIconMap } from '../../lib/icons';
import { SERVICES, VISIT_TYPES } from '../../lib/services';
import { colors, fonts, radius } from '../../lib/theme';
import type { Appointment, Pet, VisitType } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIMES = [
  { label: '9:00 AM', h: 9, m: 0 },
  { label: '10:00 AM', h: 10, m: 0 },
  { label: '11:00 AM', h: 11, m: 0 },
  { label: '2:00 PM', h: 14, m: 0 },
  { label: '3:30 PM', h: 15, m: 30 },
];

function slotDate(day: Date, t: { h: number; m: number }): Date {
  const d = new Date(day);
  d.setHours(t.h, t.m, 0, 0);
  return d;
}

function nextDays(count: number): Date[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    return d;
  });
}

const CTA_LABEL: Record<VisitType, string> = {
  'In-Clinic': 'Request Appointment',
  'Home Visit': 'Request Home Visit',
  Virtual: 'Book Virtual Visit',
};

export default function Appointments() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{ appts: Appointment[]; pet: Pet | null }>(async () => {
    const [appts, pet] = await Promise.all([listAppointments(), getPrimaryPet()]);
    return { appts, pet };
  });

  const [visitType, setVisitType] = useState<VisitType>('In-Clinic');
  const [serviceIdx, setServiceIdx] = useState(0);
  const [dayIdx, setDayIdx] = useState(0);
  // Default to the first slot still in the future today (fallback: first slot).
  const [timeIdx, setTimeIdx] = useState(() =>
    Math.max(0, TIMES.findIndex((t) => slotDate(new Date(), t).getTime() > Date.now())),
  );
  const [submitting, setSubmitting] = useState(false);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const appts = data?.appts ?? [];
  const pet = data?.pet ?? null;
  const days = nextDays(5);
  const services = SERVICES[visitType];
  const now = Date.now();
  const upcoming = appts.filter((a) => a.status === 'scheduled' && new Date(a.scheduled_at).getTime() >= now);
  const recent = appts
    .filter((a) => a.status !== 'cancelled' && (a.status === 'completed' || new Date(a.scheduled_at).getTime() < now))
    .sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime());

  function onCancel(a: Appointment) {
    Alert.alert('Cancel visit?', `${a.service_name} • ${formatApptDateTime(a.scheduled_at)}`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel visit',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelAppointment(a.id);
            await reload();
          } catch (e: any) {
            Alert.alert('Could not cancel', e?.message ?? String(e));
          }
        },
      },
    ]);
  }

  async function onRequest() {
    if (!pet) {
      Alert.alert('Add a pet first', 'Create a pet profile before booking.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add pet', onPress: () => router.push('/pet/new') },
      ]);
      return;
    }
    const svc = services[serviceIdx];
    const t = TIMES[timeIdx];
    const dt = slotDate(days[dayIdx], t);
    if (dt.getTime() <= Date.now()) {
      Alert.alert('That time has passed', 'Pick a later slot.');
      return;
    }
    setSubmitting(true);
    try {
      await createAppointment({
        pet_id: pet.id,
        service_name: svc.name,
        price: svc.price,
        visit_type: visitType,
        scheduled_at: dt.toISOString(),
        vet_name: 'Dr. Harper',
      });
      await reload();
      Alert.alert('Requested', `${svc.name} • ${DOW[dt.getDay()]} ${dt.getDate()} at ${t.label}.\nWe'll confirm shortly.`);
    } catch (e: any) {
      Alert.alert('Could not book', e?.message ?? String(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="Appointments" right={<CircleButton><Bell size={17} color={colors.gold} strokeWidth={1.6} /></CircleButton>} />

      <SegmentedControl segments={VISIT_TYPES} value={visitType} onChange={(v) => { setVisitType(v as VisitType); setServiceIdx(0); }} />

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 18 }}>Select a Service</Text>
      <View style={{ gap: 10, marginTop: 12 }}>
        {services.map((svc, i) => {
          const Icon = ServiceIconMap[svc.icon];
          const selected = i === serviceIdx;
          return (
            <Pressable
              key={svc.name}
              onPress={() => setServiceIdx(i)}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 13, padding: 13, borderRadius: radius.xl,
                backgroundColor: selected ? colors.field : colors.card,
                borderWidth: selected ? 1.5 : 1,
                borderColor: selected ? colors.gold : colors.border,
              }}>
              <IconChip bg={selected ? colors.forest : colors.cardAlt}>
                <Icon size={20} color={selected ? colors.cream : colors.gold} strokeWidth={1.6} />
              </IconChip>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>{svc.name}</Text>
                <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>{svc.desc}</Text>
              </View>
              <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink }}>{svc.price}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.ink, marginTop: 20 }}>Select Date & Time</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {days.map((d, i) => {
          const selected = i === dayIdx;
          return (
            <Pressable key={i} onPress={() => setDayIdx(i)} style={{ flex: 1, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center', backgroundColor: selected ? colors.forest : colors.card, borderWidth: 1, borderColor: selected ? colors.forest : colors.border }}>
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 10.5, color: selected ? 'rgba(241,236,222,0.7)' : colors.muted }}>{DOW[d.getDay()]}</Text>
              <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: selected ? colors.cream : colors.ink, marginTop: 2 }}>{d.getDate()}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} contentContainerStyle={{ gap: 8 }}>
        {TIMES.map((t, i) => {
          const selected = i === timeIdx;
          const past = slotDate(days[dayIdx], t).getTime() <= Date.now();
          return (
            <Pressable key={t.label} disabled={past} onPress={() => setTimeIdx(i)} style={{ paddingHorizontal: 16, paddingVertical: 11, borderRadius: radius.md, backgroundColor: selected ? colors.forest : colors.card, borderWidth: 1, borderColor: selected ? colors.forest : colors.border, opacity: past ? 0.4 : 1 }}>
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 13, color: selected ? colors.cream : colors.ink }}>{t.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Button label={CTA_LABEL[visitType]} onPress={onRequest} loading={submitting} style={{ marginTop: 18 }} />

      {/* upcoming */}
      <View style={{ marginTop: 24 }}><SectionTitle title="Upcoming" /></View>
      <View style={{ gap: 10, marginTop: 12 }}>
        {upcoming.length === 0 ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>Nothing booked yet.</Text>
        ) : (
          upcoming.map((a) => <ApptRow key={a.id} appt={a} onPress={() => onCancel(a)} />)
        )}
      </View>

      {/* recent */}
      {recent.length > 0 && (
        <>
          <View style={{ marginTop: 22 }}><SectionTitle title="Recent Visits" /></View>
          <View style={{ gap: 10, marginTop: 12 }}>
            {recent.map((a) => <ApptRow key={a.id} appt={a} />)}
          </View>
        </>
      )}
    </Screen>
  );
}

function ApptRow({ appt, onPress }: { appt: Appointment; onPress?: () => void }) {
  const Icon = appt.visit_type === 'Virtual' ? Phone : House;
  const done = appt.status === 'completed' || new Date(appt.scheduled_at).getTime() < Date.now();
  const row = (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }}>
      <IconChip size={38} rounded={11}><Icon size={18} color={colors.goldDeep} strokeWidth={1.6} /></IconChip>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.ink }}>{appt.service_name}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
          {formatApptDateTime(appt.scheduled_at)}{appt.vet_name ? ` • ${appt.vet_name}` : ''}
        </Text>
      </View>
      <Badge label={done ? 'Completed' : appt.visit_type} tone={done ? 'done' : 'scheduled'} />
    </Card>
  );
  return onPress ? <Pressable onPress={onPress}>{row}</Pressable> : row;
}

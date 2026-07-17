import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { CountBadge } from '@/components/ui/CountBadge';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { listAppointments } from '@/lib/api';
import { ChevronRight } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Appointment } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import { useUnread } from '@/lib/unread';

type Thread = { vetId: string; name: string };

// The client's message threads = the vets they've booked with.
function threadsFromAppointments(appts: Appointment[]): Thread[] {
  const seen = new Map<string, Thread>();
  for (const a of appts) {
    if (a.vet_id && !seen.has(a.vet_id)) {
      seen.set(a.vet_id, { vetId: a.vet_id, name: a.vet_name || 'Your Vet' });
    }
  }
  return [...seen.values()];
}

export default function ClientMessages() {
  const router = useRouter();
  const { byPeer } = useUnread();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<Appointment[]>(() => listAppointments());

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const threads = threadsFromAppointments(data ?? []);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="Messages" />

      {threads.length === 0 ? (
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 8 }}>
          Book a visit to start a conversation with your vet.
        </Text>
      ) : (
        <View style={{ gap: 10 }}>
          {threads.map((t) => (
            <Pressable
              key={t.vetId}
              onPress={() => router.push(`/chat/${t.vetId}?peerName=${encodeURIComponent(t.name)}`)}
            >
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }}>
                <Avatar name={t.name} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>{t.name}</Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                    {byPeer[t.vetId]
                      ? `${byPeer[t.vetId]} new message${byPeer[t.vetId] > 1 ? 's' : ''}`
                      : 'Tap to open your conversation'}
                  </Text>
                </View>
                <CountBadge count={byPeer[t.vetId] ?? 0} />
                <ChevronRight size={18} color={colors.muted2} strokeWidth={1.6} />
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

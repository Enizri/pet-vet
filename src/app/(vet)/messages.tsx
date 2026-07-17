import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { CountBadge } from '@/components/ui/CountBadge';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { listProfilesByIds, listVetAppointments } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ChevronRight } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import { useLoad } from '@/lib/useLoad';
import { useUnread } from '@/lib/unread';

type Thread = { clientId: string; name: string };

export default function VetMessages() {
  const router = useRouter();
  const { user } = useAuth();
  const { byPeer } = useUnread();
  const vetId = user?.id ?? '';

  const { data, loading, refreshing, error, reload, refresh } = useLoad<Thread[]>(async () => {
    const appts = await listVetAppointments(vetId);
    const clientIds = [...new Set(appts.map((a) => a.owner_id))];
    const profiles = await listProfilesByIds(clientIds);
    const nameById = new Map(profiles.map((p) => [p.id, p.full_name || 'Client']));
    return clientIds.map((id) => ({ clientId: id, name: nameById.get(id) ?? 'Client' }));
  });

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const threads = data ?? [];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="Messages" />

      {threads.length === 0 ? (
        <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 8 }}>
          Client conversations appear here once they book with you.
        </Text>
      ) : (
        <View style={{ gap: 10 }}>
          {threads.map((t) => (
            <Pressable
              key={t.clientId}
              onPress={() => router.push(`/chat/${t.clientId}?peerName=${encodeURIComponent(t.name)}`)}
            >
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }}>
                <Avatar name={t.name} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>{t.name}</Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                    {byPeer[t.clientId]
                      ? `${byPeer[t.clientId]} new message${byPeer[t.clientId] > 1 ? 's' : ''}`
                      : 'Pet owner'}
                  </Text>
                </View>
                <CountBadge count={byPeer[t.clientId] ?? 0} />
                <ChevronRight size={18} color={colors.muted2} strokeWidth={1.6} />
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

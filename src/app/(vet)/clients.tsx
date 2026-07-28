import { router } from 'expo-router';
import { I18nManager, Pressable, RefreshControl, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { IconChip } from '@/components/ui/IconChip';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { listVetClients, type VetClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ChevronLeft, ChevronRight, MapPin } from '@/lib/icons';
import { t } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import { useLoad } from '@/lib/useLoad';
import { groupClientsByCity, type CityGroup } from '@/lib/vetClients';

const Forward = I18nManager.isRTL ? ChevronLeft : ChevronRight;

// The roster opens on TOWNS, not on households: a clinic works a place at a
// time ("who's in Omer today"), and the flat list buried that. One card per
// town → the town's clients → one client's file.
export default function VetClients() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<VetClient[]>(() => listVetClients(user!.id));

  // Real header, skeleton content — the screen is already here and filling in,
  // not a detour through a loader.
  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <ScreenHeader title={t('vet.clientsTitle')} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[110, 110, 110]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const groups = groupClientsByCity(data ?? []);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title={t('vet.clientsTitle')} />

      {groups.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 34, gap: 8 }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink }}>{t('vet.noClientsTitle')}</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
            {t('vet.noClientsBody')}
          </Text>
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          {groups.map((group) => (
            <CityCard key={group.slug} group={group} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function CityCard({ group }: { group: CityGroup }) {
  const { colors } = useTheme();
  const pets = group.clients.reduce((n, c) => n + c.pets.length, 0);
  const count =
    group.clients.length === 1
      ? t('vet.cityCountOne', { pets })
      : t('vet.cityCount', { clients: group.clients.length, pets });

  return (
    <Pressable onPress={() => router.push(`/clients/${group.slug}`)}>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconChip size={44} rounded={14} bg={colors.cardAlt}>
            <MapPin size={19} color={colors.goldDeep} strokeWidth={1.7} />
          </IconChip>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink }}>
              {group.city ?? t('vet.cityUnknown')}
            </Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>{count}</Text>
          </View>
          <Forward size={18} color={colors.muted} strokeWidth={1.8} />
        </View>

        {/* A face row rather than a number: the vet recognises their clients
            faster than they read a count. Overlapped, five at most. */}
        <View style={{ flexDirection: 'row', paddingStart: 4 }}>
          {group.clients.slice(0, 5).map((c) => (
            <View key={c.owner.id} style={{ marginStart: -8 }}>
              <Avatar uri={c.owner.avatar_url} name={c.owner.full_name} size={28} />
            </View>
          ))}
        </View>
      </Card>
    </Pressable>
  );
}

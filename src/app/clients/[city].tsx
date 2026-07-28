import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Screen } from '@/components/ui/Screen';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { listVetClients, type VetClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { upcomingAppointments } from '@/lib/booking';
import { ageString } from '@/lib/format';
import { t, useLang } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import { isVetSide, type Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';
import { CITY_UNSET, groupClientsByCity } from '@/lib/vetClients';

// "Golden Retriever • 3 yrs • 62 lbs"
function petLine(pet: Pet): string {
  return [pet.breed, ageString(pet.birthdate), pet.weight_lbs ? t('vet.weightLbs', { weight: pet.weight_lbs }) : null]
    .filter(Boolean)
    .join(' • ');
}

// One town's households. A root stack route, not a (vet) tab — expo-router
// registers every file in that group as a tab (see team.tsx). `city` carries the
// slug, never the raw name: matching re-slugs each candidate rather than
// decoding, so a Hebrew town name survives the round trip untouched.
export default function CityClients() {
  useLang(); // stack screen — outside the tab pager's lang subscription
  const { colors } = useTheme();
  const { city } = useLocalSearchParams<{ city: string }>();
  const { user, role } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<VetClient[]>(() => listVetClients(user!.id));

  if (role && !isVetSide(role)) return <Redirect href="/" />;

  const group = groupClientsByCity(data ?? []).find((g) => g.slug === city);
  const title = group?.city ?? (city === CITY_UNSET ? t('vet.cityUnknown') : t('vet.clientsTitle'));

  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <StackHeader title={title} onBack={() => router.back()} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[150, 150, 150]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const clients = group?.clients ?? [];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <StackHeader title={title} onBack={() => router.back()} />

      {city === CITY_UNSET && clients.length > 0 ? (
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 11.5,
            color: colors.muted,
            textAlign: 'center',
            marginBottom: 12,
          }}
        >
          {t('vet.noCityBody')}
        </Text>
      ) : null}

      {clients.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 34 }}>
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
            {t('vet.noClientsBody')}
          </Text>
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          {clients.map(({ owner, pets, appts }) => {
            const next = upcomingAppointments(appts).length;
            return (
              <Pressable key={owner.id} onPress={() => router.push(`/client/${owner.id}`)}>
                <Card style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar uri={owner.avatar_url} name={owner.full_name} size={44} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>
                        {owner.full_name || t('vet.clientFallback')}
                      </Text>
                      <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                        {appts.length === 1
                          ? t('vet.visitCountOne', { count: appts.length })
                          : t('vet.visitCountOther', { count: appts.length })}
                        {next > 0 ? t('vet.upcomingSuffix', { count: next }) : ''}
                      </Text>
                    </View>
                  </View>

                  {pets.map((pet) => (
                    <View key={pet.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                      <Avatar uri={pet.photo_url} name={pet.name} size={36} rounded={11} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: fonts.sansMed, fontSize: 12.5, color: colors.ink }}>{pet.name}</Text>
                        <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 1 }}>
                          {petLine(pet)}
                        </Text>
                      </View>
                    </View>
                  ))}

                  {pets.some((p) => p.allergies.length > 0) && (
                    <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.danger }}>
                      {t('vet.allergies', { list: [...new Set(pets.flatMap((p) => p.allergies))].join(', ') })}
                    </Text>
                  )}
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

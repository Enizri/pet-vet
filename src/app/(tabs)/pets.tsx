import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { CareTimeline } from '@/components/pets/CareTimeline';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { PrimaryPetCard } from '@/components/pets/PrimaryPetCard';
import { listCareEvents, listPets } from '@/lib/api';
import { ChevronRight, Paw, Plus } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { CareEvent, Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

type PetsData = { pets: Pet[]; primary: Pet | null; events: CareEvent[] };

export default function Pets() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<PetsData>(async () => {
    const pets = await listPets();
    const primary = pets[0] ?? null;
    const events = primary ? await listCareEvents(primary.id) : [];
    return { pets, primary, events };
  });

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const pets = data?.pets ?? [];
  const primary = data?.primary ?? null;
  const events = data?.events ?? [];
  const lastVisit = events[0]?.occurred_at ?? null;

  return (
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />
      }
    >
      <ScreenHeader
        title="My Pets"
        right={
          <CircleButton onPress={() => router.push('/pet/new')}>
            <Plus size={17} color={colors.gold} strokeWidth={1.8} />
          </CircleButton>
        }
      />

      {!primary ? (
        <EmptyPetState
          title="Add your first pet"
          subtitle="Breed, age, weight, allergies, and a photo."
          onPress={() => router.push('/pet/new')}
        />
      ) : (
        <>
          <PrimaryPetCard
            pet={primary}
            lastVisit={lastVisit}
            onViewProfile={() => router.push(`/pet/${primary.id}`)}
          />

          {/* secondary pets */}
          {pets.slice(1).map((p) => (
            <Pressable
              key={p.id}
              onPress={() => router.push(`/pet/${p.id}`)}
              style={{ marginTop: 12 }}
            >
              <Card
                style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}
              >
                {p.photo_url ? (
                  <Image
                    source={{ uri: p.photo_url }}
                    style={{ width: 54, height: 54, borderRadius: 27 }}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: 27,
                      backgroundColor: colors.cardAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Paw size={22} color={colors.sand} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>
                    {p.name}
                  </Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted }}>
                    {p.breed}
                  </Text>
                </View>
                <ChevronRight size={17} color={colors.muted2} strokeWidth={1.9} />
              </Card>
            </Pressable>
          ))}

          <CareTimeline events={events} />
        </>
      )}
    </Screen>
  );
}

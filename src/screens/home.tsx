import { useRouter } from 'expo-router';
import { Alert, RefreshControl } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { Screen } from '@/components/ui/Screen';
import { HomeGreeting } from '@/components/home/HomeGreeting';
import { HERO_H, PetHeroPhoto } from '@/components/home/PetHeroPhoto';
import { QuickActions } from '@/components/home/QuickActions';
import { UpcomingApptCard } from '@/components/home/UpcomingApptCard';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { useHomeData } from '@/hooks/useHomeData';
import { setPendingPet } from '@/lib/booking';
import { t } from '@/lib/i18n';
import { colors } from '@/lib/theme';

export default function Home() {
  const router = useRouter();

  const { data, loading, refreshing, error, reload, refresh } = useHomeData();

  // Hero parallax: photo scrolls at half speed and fades as content rides
  // over it — reads pinned-behind-the-page without leaving the scroll flow.
  const scrollY = useSharedValue(0);
  const heroFx = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(scrollY.value, [0, HERO_H], [0, HERO_H / 2], Extrapolation.CLAMP) }],
    // Fade starts after the title fade-out (25-100) has fully played.
    opacity: interpolate(scrollY.value, [120, HERO_H + 20], [1, 0], Extrapolation.CLAMP),
  }));

  // Hero, greeting, the pet circles, the action grid, then the cards.
  if (loading && !data) return <SkeletonScreen shapes={[300, 44, 72, 92, 76, 76]} />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const pet = data?.pet ?? null;
  const pets = data?.pets ?? [];
  const nextAppt = data?.nextAppt ?? null;
  // First name only — the greeting line has one line to work with.
  const name = data?.profile?.full_name?.trim().split(/\s+/)[0] || t('home.greetingFallbackName');

  return (
    <Screen
      edges={pet ? [] : ['top']}
      contentStyle={pet ? { paddingTop: 0 } : undefined}
      scrollY={pet ? scrollY : undefined}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
    >
      {pet ? (
        <Animated.View style={heroFx}>
          <PetHeroPhoto pet={pet} onViewProfile={() => router.push(`/pet/${pet.id}`)} />
        </Animated.View>
      ) : (
        <EmptyPetState
          title={t('home.addPetTitle')}
          subtitle={t('home.addPetSubtitle')}
          onPress={() => router.push('/pet/new')}
          style={{ marginTop: 18 }}
        />
      )}

      <HomeGreeting
        name={name}
        pets={pets}
        // With one pet the pill books straight away; with several it unfurls the
        // picker and hands the chosen pet to the wizard (lib/booking).
        onBook={(chosen) => {
          if (chosen) setPendingPet(chosen.id);
          router.navigate('/appointments');
        }}
      />

      <QuickActions
        onCall={() => Alert.alert(t('home.callTitle'), t('home.callBody'))}
        onRecords={() => router.navigate('/pets')}
      />

      {nextAppt ? <UpcomingApptCard appt={nextAppt} /> : null}
    </Screen>
  );
}

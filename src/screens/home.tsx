import { useRouter } from 'expo-router';
import { Alert, RefreshControl } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { HERO_H, PetHeroPhoto } from '@/components/home/PetHeroPhoto';
import { QuickActions } from '@/components/home/QuickActions';
import { UpcomingApptCard } from '@/components/home/UpcomingApptCard';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { useHomeData } from '@/hooks/useHomeData';
import { t } from '@/lib/i18n';
import { colors } from '@/lib/theme';

export default function Home() {
  const router = useRouter();

  const { data, loading, refreshing, error, reload, refresh } = useHomeData();

  // Hero parallax: photo scrolls at half speed and fades as content rides
  // over it — reads pinned-behind-the-page without leaving the scroll flow.
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const heroFx = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(scrollY.value, [0, HERO_H], [0, HERO_H / 2], Extrapolation.CLAMP) }],
    // Fade starts after the title fade-out (25-100) has fully played.
    opacity: interpolate(scrollY.value, [120, HERO_H + 20], [1, 0], Extrapolation.CLAMP),
  }));

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const pet = data?.pet ?? null;
  const nextAppt = data?.nextAppt ?? null;

  return (
    <Screen
      edges={pet ? [] : ['top']}
      contentStyle={pet ? { paddingTop: 0 } : undefined}
      onScroll={pet ? onScroll : undefined}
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

      <UpcomingApptCard appt={nextAppt} />

      <QuickActions
        onBook={() => router.navigate('/appointments')}
        onCall={() => Alert.alert(t('home.callTitle'), t('home.callBody'))}
        onRecords={() => router.navigate('/pets')}
      />
    </Screen>
  );
}

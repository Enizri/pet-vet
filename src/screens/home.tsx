import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, RefreshControl, Text } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { Screen } from '@/components/ui/Screen';
import { HomeGreeting } from '@/components/home/HomeGreeting';
import { PetHero3D } from '@/components/home/PetHero3D';
import { HERO_H, PetHeroPhoto } from '@/components/home/PetHeroPhoto';
import { QuickActions } from '@/components/home/QuickActions';
import { UpcomingApptCard } from '@/components/home/UpcomingApptCard';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { useHomeData } from '@/hooks/useHomeData';
import { setPendingPet } from '@/lib/booking';
import { t } from '@/lib/i18n';
import { dogMood, petModelAvailable } from '@/lib/petModels';
import { colors, fonts } from '@/lib/theme';

export default function Home() {
  const router = useRouter();
  // Photo by default. A chip on a dog's hero swaps in the 3D model; not persisted.
  const [show3D, setShow3D] = useState(false);
  // While a finger is on the model, freeze the page so the drag orbits instead
  // of scrolling.
  const [scrollLock, setScrollLock] = useState(false);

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
  const can3D = !!pet && petModelAvailable(pet.species);
  const mood = dogMood(data?.events ?? []);

  function close3D() {
    setShow3D(false);
    setScrollLock(false);
  }

  return (
    <Screen
      edges={pet ? [] : ['top']}
      contentStyle={pet ? { paddingTop: 0 } : undefined}
      scrollEnabled={!scrollLock}
      scrollY={pet ? scrollY : undefined}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
    >
      {pet ? (
        <Animated.View style={heroFx}>
          {can3D && show3D ? (
            <PetHero3D mood={mood} onShowPhoto={close3D} onTouchLock={setScrollLock} />
          ) : (
            <PetHeroPhoto
              pet={pet}
              onViewProfile={() => router.push(`/pet/${pet.id}`)}
              onShow3D={can3D ? () => setShow3D(true) : undefined}
            />
          )}
        </Animated.View>
      ) : (
        <EmptyPetState
          title={t('home.addPetTitle')}
          subtitle={t('home.addPetSubtitle')}
          onPress={() => router.push('/pet/new')}
          style={{ marginTop: 18 }}
        />
      )}

      {can3D ? (
        <Text
          style={{
            fontFamily: fonts.sansMed,
            fontSize: 13,
            color: mood === 'sad' ? colors.danger : colors.muted,
            textAlign: 'center',
            marginTop: 14,
          }}
        >
          {t(mood === 'sad' ? 'home.moodSad' : 'home.moodHappy')}
        </Text>
      ) : null}

      <HomeGreeting
        name={name}
        pets={pets}
        // With one pet the pill books straight away; with several it unfurls the
        // picker and hands the chosen pet to the wizard (lib/booking).
        onBook={(chosen) => {
          if (chosen) setPendingPet(chosen);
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

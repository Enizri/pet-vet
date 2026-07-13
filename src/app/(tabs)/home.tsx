import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, RefreshControl } from 'react-native';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CareSummary } from '@/components/home/CareSummary';
import { HomeGreeting } from '@/components/home/HomeGreeting';
import { PetHero3D } from '@/components/home/PetHero3D';
import { PetHeroPhoto } from '@/components/home/PetHeroPhoto';
import { PetModelFullscreen } from '@/components/home/PetModelFullscreen';
import { QuickActions } from '@/components/home/QuickActions';
import { UpcomingApptCard } from '@/components/home/UpcomingApptCard';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { useHomeData } from '@/hooks/useHomeData';
import { petModelAvailable } from '@/lib/petModels';
import { colors } from '@/lib/theme';

export default function Home() {
  const router = useRouter();
  // Photo card by default; a chip swaps to the interactive 3D model. Not persisted.
  const [show3D, setShow3D] = useState(false);
  // Fullscreen 3D viewer (pinch-zoom/pan enabled there, off in the card).
  const [fullscreen3D, setFullscreen3D] = useState(false);
  // While a finger is on the 3D WebView, freeze the page scroll so orbit drags
  // don't scroll the screen instead of the model.
  const [scrollLock, setScrollLock] = useState(false);

  const { data, loading, refreshing, error, reload, refresh } = useHomeData();

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const firstName = data?.profile?.full_name?.trim().split(/\s+/)[0] || 'there';
  const pet = data?.pet ?? null;
  const nextAppt = data?.nextAppt ?? null;

  return (
    <Screen
      scrollEnabled={!scrollLock}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />
      }
    >
      <HomeGreeting
        firstName={firstName}
        petName={pet?.name}
        avatarUrl={data?.profile?.avatar_url}
      />

      {pet && show3D && petModelAvailable(pet.species) ? (
        <PetHero3D
          pet={pet}
          onExpand={() => setFullscreen3D(true)}
          onShowPhoto={() => {
            setShow3D(false);
            setScrollLock(false);
          }}
          onViewProfile={() => router.push(`/pet/${pet.id}`)}
          onTouchLock={setScrollLock}
        />
      ) : pet ? (
        <PetHeroPhoto
          pet={pet}
          onViewProfile={() => router.push(`/pet/${pet.id}`)}
          onShow3D={() => setShow3D(true)}
        />
      ) : (
        <EmptyPetState
          title="Add your pet"
          subtitle="Set up a profile to see their care at a glance."
          onPress={() => router.push('/pet/new')}
          style={{ marginTop: 18 }}
        />
      )}

      {pet ? (
        <PetModelFullscreen
          pet={pet}
          visible={fullscreen3D}
          onClose={() => setFullscreen3D(false)}
        />
      ) : null}

      <UpcomingApptCard appt={nextAppt} />

      {pet ? <CareSummary hasVaccines={!!data?.hasVaccines} nextAppt={nextAppt} /> : null}

      <QuickActions
        onBook={() => router.navigate('/appointments')}
        onCall={() =>
          Alert.alert(
            'Consultation Call',
            'Video & voice calls are coming soon. For now, message your care team.',
          )
        }
        onRecords={() => router.navigate('/pets')}
      />
    </Screen>
  );
}

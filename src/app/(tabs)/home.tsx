import { useRouter } from 'expo-router';
import { Alert, RefreshControl } from 'react-native';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CareSummary } from '@/components/home/CareSummary';
import { HomeGreeting } from '@/components/home/HomeGreeting';
import { PetHeroPhoto } from '@/components/home/PetHeroPhoto';
import { QuickActions } from '@/components/home/QuickActions';
import { UpcomingApptCard } from '@/components/home/UpcomingApptCard';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { useHomeData } from '@/hooks/useHomeData';
import { colors } from '@/lib/theme';

export default function Home() {
  const router = useRouter();

  const { data, loading, refreshing, error, reload, refresh } = useHomeData();

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const firstName = data?.profile?.full_name?.trim().split(/\s+/)[0] || 'there';
  const pet = data?.pet ?? null;
  const nextAppt = data?.nextAppt ?? null;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <HomeGreeting firstName={firstName} petName={pet?.name} avatarUrl={data?.profile?.avatar_url} />

      {pet ? (
        <PetHeroPhoto pet={pet} onViewProfile={() => router.push(`/pet/${pet.id}`)} />
      ) : (
        <EmptyPetState
          title="Add your pet"
          subtitle="Set up a profile to see their care at a glance."
          onPress={() => router.push('/pet/new')}
          style={{ marginTop: 18 }}
        />
      )}

      <UpcomingApptCard appt={nextAppt} />

      {pet ? <CareSummary hasVaccines={!!data?.hasVaccines} nextAppt={nextAppt} /> : null}

      <QuickActions
        onBook={() => router.navigate('/appointments')}
        onCall={() =>
          Alert.alert('Consultation Call', 'Video & voice calls are coming soon. For now, message your care team.')
        }
        onRecords={() => router.navigate('/pets')}
      />
    </Screen>
  );
}

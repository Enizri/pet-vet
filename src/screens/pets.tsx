import { useRouter } from 'expo-router';
import { RefreshControl, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { Screen } from '@/components/ui/Screen';
import { useTabBarSpace } from '@/components/ui/PagerTabBar';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { PetDeck } from '@/components/pets/PetDeck';
import { PetProfileView, PhotoIconButton } from '@/components/pets/PetProfileView';
import { listPets } from '@/lib/api';
import { t } from '@/lib/i18n';
import { Plus } from '@/lib/icons';
import { colors } from '@/lib/theme';
import { useLoad } from '@/lib/useLoad';

export default function Pets() {
  const router = useRouter();
  const { data: pets, loading, refreshing, error, reload, refresh } = useLoad(() => listPets());
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();

  // Title, then the deck of pet cards.
  if (loading && !pets) return <SkeletonScreen shapes={[40, 460]} />;
  if (error && !pets) return <ErrorView message={error} onRetry={reload} />;

  const addPet = () => router.push('/pet/new');

  // One pet is not a deck. Skip the browse step entirely — the tab *is* that
  // pet's profile, with the add control where the back button would be.
  if (pets?.length === 1) {
    return (
      <PetProfileView
        id={pets[0].id}
        // The profile normally owns the whole screen; here it sits over the tab
        // bar, so its floating action button has to clear it.
        bottomSpace={tabBarSpace - insets.bottom}
        leading={
          <PhotoIconButton onPress={addPet} label={t('petsTab.addFirstTitle')}>
            <Plus size={18} color={colors.ink} strokeWidth={2} />
          </PhotoIconButton>
        }
      />
    );
  }

  const header = (
    <ScreenHeader
      title={t('petsTab.title')}
      right={
        <CircleButton onPress={addPet}>
          <Plus size={17} color={colors.gold} strokeWidth={1.8} />
        </CircleButton>
      }
    />
  );

  if (!pets?.length) {
    return (
      <Screen
        stagger={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
      >
        {header}
        <EmptyPetState title={t('petsTab.addFirstTitle')} subtitle={t('petsTab.addFirstSubtitle')} onPress={addPet} />
      </Screen>
    );
  }

  // The deck lays itself out from a measured height, so it must NOT sit inside
  // Screen's ScrollView — a page sized off the measurement grows the scroll
  // content, which regrows the container, which remeasures, and the cards shake.
  return (
    // Transparent: the tab pager already paints the shared cream wash.
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>{header}</View>
      <View style={{ flex: 1, paddingBottom: tabBarSpace }}>
        <PetDeck pets={pets} />
      </View>
    </SafeAreaView>
  );
}

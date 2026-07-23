import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl } from 'react-native';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { PetDeck, type PetDeckMode } from '@/components/pets/PetDeck';
import { listPets } from '@/lib/api';
import { t } from '@/lib/i18n';
import { Plus } from '@/lib/icons';
import { colors } from '@/lib/theme';
import { useLoad } from '@/lib/useLoad';

export default function Pets() {
  const router = useRouter();
  const { data: pets, loading, refreshing, error, reload, refresh } = useLoad(() => listPets());
  const [deckMode, setDeckMode] = useState<PetDeckMode>('carousel');

  if (loading && !pets) return <Loading />;
  if (error && !pets) return <ErrorView message={error} onRetry={reload} />;

  return (
    <Screen
      stagger={false}
      contentStyle={{ flexGrow: 1 }}
      // Wheel mode owns the vertical drag — freeze the screen scroll so the
      // page can't creep while spinning the drum.
      scrollEnabled={deckMode !== 'carousel'}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
    >
      <ScreenHeader
        title={t('petsTab.title')}
        right={
          <CircleButton onPress={() => router.push('/pet/new')}>
            <Plus size={17} color={colors.gold} strokeWidth={1.8} />
          </CircleButton>
        }
      />

      {!pets?.length ? (
        <EmptyPetState
          title={t('petsTab.addFirstTitle')}
          subtitle={t('petsTab.addFirstSubtitle')}
          onPress={() => router.push('/pet/new')}
        />
      ) : (
        <PetDeck pets={pets} onModeChange={setDeckMode} />
      )}
    </Screen>
  );
}

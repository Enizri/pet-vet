import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { PetDeck, type PetDeckMode } from '@/components/pets/PetDeck';
import { listPets } from '@/lib/api';
import { t } from '@/lib/i18n';
import { GalleryHorizontalEnd, LayoutGrid, Plus } from '@/lib/icons';
import { colors } from '@/lib/theme';
import { usePageVisible, useLoad } from '@/lib/useLoad';

export default function Pets() {
  const router = useRouter();
  const { data: pets, loading, refreshing, error, reload, refresh } = useLoad(() => listPets());
  const [deckMode, setDeckMode] = useState<PetDeckMode>('reels');
  const reels = deckMode === 'reels';
  const insets = useSafeAreaInsets();
  // Not just "this is the visible page" — also "nothing is pushed over it".
  // Opening a pet profile must drop the light status bar, or its dark glyphs
  // never come back on that screen's light background.
  const pageVisible = usePageVisible();

  // Title, then the full-bleed pet card the deck opens on.
  if (loading && !pets) return <SkeletonScreen shapes={[40, 460]} />;
  if (error && !pets) return <ErrorView message={error} onRetry={reload} />;

  // Reels puts the header on top of a photo — swap the whole set to the light
  // treatment rather than hoping gold-on-photo happens to read.
  const tint = reels ? '#fff' : colors.gold;
  const header = (
    <ScreenHeader
      title={t('petsTab.title')}
      light={reels}
      // Toggle shows the mode it switches *to*. Hidden with one pet: a feed
      // of one and a list of one look the same.
      left={
        (pets?.length ?? 0) > 1 ? (
          <CircleButton
            light={reels}
            onPress={() => setDeckMode(reels ? 'cards' : 'reels')}
            accessibilityLabel={t(reels ? 'petsTab.viewCards' : 'petsTab.viewReels')}
          >
            {reels ? (
              <LayoutGrid size={16} color={tint} strokeWidth={1.8} />
            ) : (
              <GalleryHorizontalEnd size={16} color={tint} strokeWidth={1.8} />
            )}
          </CircleButton>
        ) : null
      }
      right={
        <CircleButton light={reels} onPress={() => router.push('/pet/new')}>
          <Plus size={17} color={tint} strokeWidth={1.8} />
        </CircleButton>
      }
    />
  );

  // Reels is full-bleed: photos run under the status bar and behind the dial,
  // with the header floating on top. It also lays itself out from a measured
  // page height, so it must NOT sit inside Screen's ScrollView — pages sized off
  // the measurement grow the scroll content, which regrows the container, which
  // remeasures, and the card shakes until the feed stops scrolling.
  if (reels && pets?.length) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.ink }}>
        {/* Photos run under the status bar — its default dark glyphs vanish on
            them. Only while this page is the focused one: the pager keeps every
            tab mounted, and the last StatusBar mounted wins app-wide. */}
        {pageVisible ? <StatusBar style="light" /> : null}
        <PetDeck pets={pets} mode="reels" />

        {/* Header rides over the photo — scrim first so white controls hold up
            against a bright one. Non-blocking except on the buttons themselves. */}
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <LinearGradient
            colors={['rgba(0,0,0,0.5)', 'transparent']}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 74 }}
            pointerEvents="none"
          />
          <SafeAreaView edges={['top']} style={{ paddingHorizontal: 20 }}>
            {header}
          </SafeAreaView>
        </View>
      </View>
    );
  }

  return (
    <Screen
      stagger={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
    >
      {header}

      {!pets?.length ? (
        <EmptyPetState
          title={t('petsTab.addFirstTitle')}
          subtitle={t('petsTab.addFirstSubtitle')}
          onPress={() => router.push('/pet/new')}
        />
      ) : (
        <PetDeck pets={pets} mode="cards" />
      )}
    </Screen>
  );
}

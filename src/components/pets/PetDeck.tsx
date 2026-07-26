import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInUp, useAnimatedScrollHandler } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabBarSpace } from '@/components/ui/PagerTabBar';
import { applyHideOnScroll, useTabBarAutoHide } from '@/components/ui/TabBarVisibility';
import { petPlaceholderImage } from '@/lib/assets';
import { ageString } from '@/lib/format';
import { t } from '@/lib/i18n';
import { ChevronRight, Paw } from '@/lib/icons';
import { sexLabel } from '@/lib/petLabels';
import { prefetchPetProfile } from '@/lib/petProfileData';
import { colors, fonts, radius } from '@/lib/theme';
import type { Pet } from '@/lib/types';

// Short crossfade. A long one reads as "the photo is still loading" while you
// swipe a gallery — the hero on Home can afford 900ms, a browsable feed can't.
const FADE_MS = 160;
// Screen-transition curve (Reveal.tsx) — mode switches use it, no bounce.
const EASE = Easing.out(Easing.cubic);

// Pet browser, two modes (toggled from the screen header):
// - reels (default): one pet per screen, edge to edge, vertical snap like a
//   TikTok feed. Photo fills the window, details sit on the bottom scrim,
//   multi-photo pets swipe sideways through their gallery.
// - cards: compact rows, the whole pack at a glance.
export type PetDeckMode = 'reels' | 'cards';

export function PetDeck({ pets, mode }: { pets: Pet[]; mode: PetDeckMode }) {
  const router = useRouter();
  // ponytail: prefetch with no morph to hide behind, so the deck still lands on
  // skeletons — the push is immediate, only the route's fade covers it. Worth the
  // one line anyway; giving the deck a real morph is its own job.
  const openPet = (pet: Pet) => {
    prefetchPetProfile(pet.id);
    router.push(`/pet/${pet.id}`);
  };

  if (mode === 'cards') {
    return (
      <View style={{ paddingTop: 4 }}>
        {pets.map((pet, i) => (
          <Animated.View
            key={pet.id}
            entering={FadeInUp.delay(60 + i * 80)
              .duration(420)
              .easing(EASE)}
            style={{ height: 110, marginBottom: 12 }}
          >
            <PetCardFace pet={pet} onPress={() => openPet(pet)} />
          </Animated.View>
        ))}
      </View>
    );
  }

  return <Reels pets={pets} onOpen={openPet} />;
}

// --- reels -----------------------------------------------------------------

function Reels({ pets, onOpen }: { pets: Pet[]; onOpen: (pet: Pet) => void }) {
  // Page height is measured, not computed — it's the window minus whatever the
  // device's safe areas take. 0 on first paint: rows wait for it, or
  // snapToInterval would land on 0 and the feed wouldn't snap.
  const [pageH, setPageH] = useState(0);
  const autoHide = useTabBarAutoHide();
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => applyHideOnScroll(autoHide, e.contentOffset.y) }, [
    autoHide,
  ]);
  // Which page the scroll offset is on. Only the neighbours mount their full
  // gallery — every pet decoding every photo at card size stutters the swipe.
  const [current, setCurrent] = useState(0);

  return (
    <View
      style={{ flex: 1 }}
      // Ignore sub-pixel churn: re-setting pageH resizes every page, which is a
      // layout pass, which fires onLayout again. Only a real size change passes.
      onLayout={(e) => {
        const h = Math.round(e.nativeEvent.layout.height);
        if (Math.abs(h - pageH) > 1) setPageH(h);
      }}
    >
      {pageH > 0 ? (
        <Animated.ScrollView
          showsVerticalScrollIndicator={false}
          snapToInterval={pageH}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          // On settle, not mid-scroll: this remounts the neighbours' galleries,
          // and doing that at the snap point is what stutters the swipe.
          onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.y / pageH))}
        >
          {pets.map((pet, i) => (
            <View key={pet.id} style={{ height: pageH }}>
              <PetReel pet={pet} gallery={Math.abs(i - current) <= 1} onOpen={() => onOpen(pet)} />
            </View>
          ))}
        </Animated.ScrollView>
      ) : null}
    </View>
  );
}

function PetReel({ pet, gallery, onOpen }: { pet: Pet; gallery: boolean; onOpen: () => void }) {
  const photos = petPhotos(pet);
  const meta = [ageString(pet.birthdate), sexLabel(pet.sex), spayedLabel(pet)].filter(Boolean) as string[];
  // Details clear the dial's resting position. It auto-hides on scroll, so this
  // is the worst case, not a permanent gap.
  const tabBarSpace = useTabBarSpace();

  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: colors.cardAlt }}>
      {/* key: dropping the gallery remounts the pager at photo 0, so the dot
          state has to reset with it. */}
      <PetPhotos key={gallery ? 'gallery' : 'cover'} pet={pet} photos={gallery ? photos : photos.slice(0, 1)} />

      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.78)']}
        locations={[0, 0.5, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '48%' }}
        pointerEvents="none"
      />

      {/* Details sit on the scrim and own the taps — the photo above is swipe
          territory, so a card-wide press target would fight the gallery. */}
      <Pressable
        onPress={onOpen}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 20,
          paddingTop: 18,
          paddingBottom: tabBarSpace,
          gap: 8,
        }}
      >
        <Text style={{ fontFamily: fonts.serif, fontSize: 30, color: '#fff' }} numberOfLines={1}>
          {pet.name}
        </Text>
        {pet.breed ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: 'rgba(255,255,255,0.9)' }} numberOfLines={1}>
            {pet.breed}
          </Text>
        ) : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 2 }}>
          {meta.map((label) => (
            <Chip key={label} label={label} />
          ))}
          {pet.weight_lbs ? <Chip label={t('petCard.weightLbs', { weight: pet.weight_lbs })} /> : null}
          {pet.allergies.length ? (
            <Chip label={t('petCard.allergiesValue', { list: pet.allergies.join(', ') })} />
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1, color: '#fff' }}>
            {t('petCard.viewFullProfile')}
          </Text>
          <ChevronRight size={15} color="#fff" strokeWidth={2} />
        </View>
      </Pressable>
    </View>
  );
}

// Gallery swipe. Rendered only for multi-photo pets: a single-photo pager still
// swallows horizontal drags, and the tab pager needs them.
// ponytail: at the first/last photo the inner pager keeps the drag, so a swipe
// there won't change tabs until the finger lifts. If that grates, switch to
// tap-the-halves (Stories-style) and give the tab pager every drag back.
function PetPhotos({ pet, photos }: { pet: Pet; photos: string[] }) {
  // Reels run edge to edge, so a page is the full window width.
  const { width: cardW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);

  if (photos.length < 2) {
    return <PetImage uri={photos[0]} species={pet.species} />;
  }

  return (
    <>
      <ScrollView
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / cardW))}
        // LTR strip (same trick as the tab pager) so photo order ↔ offset stay
        // 1:1 when the app runs RTL; the dot row below is pinned to match.
        style={[StyleSheet.absoluteFill, { direction: 'ltr' }]}
      >
        {photos.map((uri) => (
          // Explicit height: the pages hold an absolutely-filled image, so
          // stretching them is the container's job — don't leave it to chance.
          <View key={uri} style={{ width: cardW, height: '100%' }}>
            <PetImage uri={uri} species={pet.species} />
          </View>
        ))}
      </ScrollView>

      {/* Progress bars, one per photo — under the floating header, out of both
          the status bar and the details' way. 52 = ScreenHeader's height
          (4 + 34 + 14); it grows, these collide. */}
      <View
        style={{
          position: 'absolute',
          top: insets.top + 52,
          left: 20,
          right: 20,
          flexDirection: 'row',
          gap: 4,
          direction: 'ltr',
        }}
      >
        {photos.map((uri, i) => (
          <View
            key={uri}
            style={{
              flex: 1,
              height: 3,
              borderRadius: 2,
              backgroundColor: i === index ? '#fff' : 'rgba(255,255,255,0.4)',
            }}
          />
        ))}
      </View>
    </>
  );
}

function PetImage({ uri, species }: { uri?: string; species: string }) {
  const source = uri ? { uri } : petPlaceholderImage[species];
  if (!source) {
    return (
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Paw size={56} color={colors.sand} />
      </View>
    );
  }
  return (
    <Image
      source={source}
      // recyclingKey: the reel pages are reused as the feed scrolls — without it
      // a recycled view keeps showing the previous pet until the new decode lands.
      recyclingKey={uri}
      cachePolicy="memory-disk"
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      transition={FADE_MS}
    />
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View
      style={{
        backgroundColor: 'rgba(255,255,255,0.18)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.28)',
        borderRadius: radius.pill,
        paddingVertical: 5,
        paddingHorizontal: 11,
      }}
    >
      <Text style={{ fontFamily: fonts.sansMed, fontSize: 11.5, color: '#fff' }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

// --- cards -----------------------------------------------------------------

function PetCardFace({ pet, onPress }: { pet: Pet; onPress: () => void }) {
  const photos = petPhotos(pet);
  const meta = [ageString(pet.birthdate), sexLabel(pet.sex), pet.weight_lbs ? `${pet.weight_lbs} lb` : null]
    .filter(Boolean)
    .join(' • ');

  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, borderRadius: radius.xxl, overflow: 'hidden', backgroundColor: colors.cardAlt }}
    >
      <PetImage uri={photos[0]} species={pet.species} />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
        locations={[0, 0.55, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' }}
        pointerEvents="none"
      />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14 }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: '#fff' }} numberOfLines={1}>
          {pet.name}
        </Text>
        {pet.breed ? (
          <Text
            style={{ fontFamily: fonts.sans, fontSize: 11.5, color: 'rgba(255,255,255,0.88)', marginTop: 1 }}
            numberOfLines={1}
          >
            {pet.breed}
          </Text>
        ) : null}
        {meta ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: 'rgba(255,255,255,0.75)' }} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

// photo_urls in order, legacy single photo_url as fallback.
function petPhotos(pet: Pet): string[] {
  return pet.photo_urls?.length ? pet.photo_urls : pet.photo_url ? [pet.photo_url] : [];
}

function spayedLabel(pet: Pet): string | null {
  if (!pet.spayed) return null;
  return pet.sex === 'Male' ? t('petCard.neutered') : t('petCard.spayed');
}

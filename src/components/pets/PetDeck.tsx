import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useContext, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { petPlaceholderImage } from '@/lib/assets';
import { ageString } from '@/lib/format';
import { ChevronDown, ChevronUp, Paw } from '@/lib/icons';
import { sexLabel } from '@/lib/petLabels';
import { colors, fonts, radius } from '@/lib/theme';
import type { Pet } from '@/lib/types';
import { PageActiveContext } from '@/lib/useLoad';

const SLIDE_MS = 5000;
const FADE_MS = 900;
// Screen-transition curve (Reveal.tsx) — all mode switches use it, no bounce.
const EASE = Easing.out(Easing.cubic);

// Pet browser, two modes:
// - carousel (default): vertical picker wheel — rows snap like the iOS date
//   picker, centered card sits flat and runs its photo slideshow while
//   neighbors tilt away in 3D; chip below expands to the queue.
// - list ("queue"): vertical column, rows cascade in with the screen-reveal
//   curve; chip collapses back to the wheel.
// Taps + native scroll only — no pan gesture, tab pager keeps its swipe.
export type PetDeckMode = 'carousel' | 'list';

export function PetDeck({ pets, onModeChange }: { pets: Pet[]; onModeChange?: (mode: PetDeckMode) => void }) {
  const router = useRouter();
  const n = pets.length;
  const [mode, setMode] = useState<PetDeckMode>('carousel');
  useEffect(() => {
    onModeChange?.(mode);
  }, [mode, onModeChange]);

  const openPet = (i: number) => router.push(`/pet/${pets[i].id}`);

  if (mode === 'list') {
    return (
      <View style={{ paddingTop: 4 }}>
        <Animated.View entering={FadeIn.duration(300)} style={{ alignItems: 'center', marginBottom: 12 }}>
          <Chip onPress={() => setMode('carousel')}>
            <ChevronUp size={16} color={colors.gold} strokeWidth={2} />
          </Chip>
        </Animated.View>
        {pets.map((pet, i) => (
          <Animated.View
            key={pet.id}
            entering={FadeInUp.delay(80 + i * 90)
              .duration(420)
              .easing(EASE)}
          >
            <View style={{ height: 110, marginBottom: 12, marginHorizontal: 16 }}>
              <PetPhotoCard pet={pet} slideshow={false} onPress={() => openPet(i)} nameSize={19} />
            </View>
          </Animated.View>
        ))}
      </View>
    );
  }

  // wheel (default). No entering animation here: the pager mounts this page
  // while it's offscreen, and a mount animation that runs hidden can leave the
  // view stuck at opacity 0.
  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Wheel pets={pets} onPick={openPet} />
      {n > 1 ? (
        <View style={{ alignItems: 'center', marginTop: 22 }}>
          <Chip onPress={() => setMode('list')}>
            <ChevronDown size={16} color={colors.gold} strokeWidth={2} />
          </Chip>
        </View>
      ) : null}
    </View>
  );
}

// Vertical wheel, like the iOS date picker: rows snap vertically, the
// centered card sits flat while neighbors tilt away in 3D (perspective +
// rotateX) and compress toward the center of the drum.
const ITEM_H = 164;
const ROW_H = 150;

function Wheel({ pets, onPick }: { pets: Pet[]; onPick: (i: number) => void }) {
  const [centered, setCentered] = useState(0);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  return (
    // ponytail: fixed drum height. Deriving it from onLayout inside the outer
    // ScrollView created a measure→pad→measure feedback loop that pushed the
    // rows offscreen (and content-sized the drum so it couldn't scroll).
    <Animated.ScrollView
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_H}
      decelerationRate="fast"
      onScroll={onScroll}
      scrollEventThrottle={16}
      onMomentumScrollEnd={(e) => setCentered(Math.round(e.nativeEvent.contentOffset.y / ITEM_H))}
      style={{ height: ITEM_H * 3, flexGrow: 0 }}
      // (drumH - itemH) / 2 so first/last rows can rest centered.
      contentContainerStyle={{ paddingVertical: ITEM_H }}
    >
      {pets.map((pet, i) => (
        <WheelCard
          key={pet.id}
          pet={pet}
          index={i}
          scrollY={scrollY}
          slideshow={i === centered}
          onPress={() => onPick(i)}
        />
      ))}
    </Animated.ScrollView>
  );
}

function WheelCard({
  pet,
  index,
  scrollY,
  slideshow,
  onPress,
}: {
  pet: Pet;
  index: number;
  scrollY: SharedValue<number>;
  slideshow: boolean;
  onPress: () => void;
}) {
  const style = useAnimatedStyle(() => {
    // Distance from drum center in rows: negative = above, positive = below.
    const d = (index * ITEM_H - scrollY.value) / ITEM_H;
    return {
      opacity: interpolate(d, [-2.2, -1.6, -1, 0, 1, 1.6, 2.2], [0, 0.15, 0.55, 1, 0.55, 0.15, 0], 'clamp'),
      transform: [
        { perspective: 900 },
        // Rows squeeze toward the center like drum rows wrapping the cylinder.
        { translateY: interpolate(d, [-1.6, 0, 1.6], [ITEM_H * 0.3, 0, -ITEM_H * 0.3], 'clamp') },
        { rotateX: `${interpolate(d, [-1.6, -1, 0, 1, 1.6], [62, 44, 0, -44, -62], 'clamp')}deg` },
        { scale: interpolate(d, [-1.6, 0, 1.6], [0.84, 1, 0.84], 'clamp') },
      ],
    };
  });
  return (
    <Animated.View style={[{ height: ROW_H, marginBottom: ITEM_H - ROW_H, marginHorizontal: 16 }, style]}>
      <PetPhotoCard pet={pet} slideshow={slideshow} onPress={onPress} nameSize={21} />
    </Animated.View>
  );
}

function Chip({ children, onPress }: { children: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.borderAlt,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
      }}
    >
      {children}
    </Pressable>
  );
}

// Shared card face: photo (with optional slideshow), scrim, name/breed/meta.
function PetPhotoCard({
  pet,
  slideshow,
  onPress,
  nameSize,
}: {
  pet: Pet;
  slideshow: boolean;
  onPress: () => void;
  nameSize: number;
}) {
  // Gallery slideshow — same pattern as PetHeroPhoto, paused off-page.
  const photos = pet.photo_urls?.length ? pet.photo_urls : pet.photo_url ? [pet.photo_url] : [];
  const [photoIndex, setPhotoIndex] = useState(0);
  const pageActive = useContext(PageActiveContext);
  useEffect(() => {
    if (!pageActive || !slideshow || photos.length < 2) return;
    const timer = setInterval(() => setPhotoIndex((i) => (i + 1) % photos.length), SLIDE_MS);
    return () => clearInterval(timer);
  }, [photos.length, pageActive, slideshow]);
  const source = photos.length ? { uri: photos[photoIndex % photos.length] } : petPlaceholderImage[pet.species];

  const meta = [ageString(pet.birthdate), sexLabel(pet.sex)].filter(Boolean).join(' • ');

  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, borderRadius: radius.xxl, overflow: 'hidden', backgroundColor: colors.cardAlt }}
    >
      {source ? (
        <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" transition={FADE_MS} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Paw size={40} color={colors.sand} />
        </View>
      )}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
        locations={[0, 0.55, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' }}
        pointerEvents="none"
      />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14 }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: nameSize, color: '#fff' }} numberOfLines={1}>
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

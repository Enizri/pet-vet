import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { I18nManager, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { PET_HERO_H, PET_SEAM, PET_SEAM_FADE_H } from '@/components/pets/PetProfileView';
import { morphPhoto, type MorphRect } from '@/components/ui/PhotoMorph';
import { petPlaceholderImage } from '@/lib/assets';
import { ageString } from '@/lib/format';
import { t } from '@/lib/i18n';
import { ChevronRight, Paw } from '@/lib/icons';
import { sexLabel } from '@/lib/petLabels';
import { prefetchPetProfile } from '@/lib/petProfileData';
import { colors, fonts, radius } from '@/lib/theme';
import type { Pet } from '@/lib/types';

// Short crossfade. A long one reads as "the photo is still loading" while you
// swipe the deck — the hero on Home can afford 900ms, a browsable deck can't.
const FADE_MS = 160;
// Room under the cards for the page dots.
const DOTS_H = 34;
// Side air around the front card — the fan's rotated corners live inside it.
const SIDE_AIR = 88;
// Portrait card, a touch taller than 4:5. The deck's height is the ceiling, not
// the target: a card that fills the screen is the reels view again.
const CARD_RATIO = 1.32;
// Tilt on the card while it's being dealt off, opposite the fan's direction.
const DEAL_ROT = -9;
// Fraction of the fly-in path a returning card spends untucking from the back
// of the fan out to the screen edge. Its paint order lifts above the stack
// exactly there — while the card sits clear of the pile, so the flip is
// never seen.
const UNTUCK = 0.35;
// Fraction of the deal at which the outgoing card has fully cleared the pile
// (a sliver still on screen — it never vanishes). Turnaround point of the
// swipe-to-back arc, and where its paint order drops below the stack.
const TUCK = 0.5;
// Finish of the arc after release. Ease-out: breaks from the finger, lands soft.
const DEAL_MS = { duration: 620, easing: Easing.out(Easing.cubic) };
// Slide into a new fan slot after the deck reshuffles. A hint under critical
// damping — cards settle with a breath of life, no visible bounce.
const SETTLE = { stiffness: 110, damping: 20, mass: 1 };
// Return-to-rest for an aborted swipe.
const SNAP = { stiffness: 260, damping: 26, mass: 1 };

// The fan the stack rests in: buried cards rotate clockwise underneath the
// front one with a nudge right/down, so the pile shows corners instead of
// cards impaled on one pin. Flat rotation, no perspective — the reference
// stack is a hand of cards, not a carousel turning away. Continuous `d` so the
// same curves animate a card sliding between slots.
function fanX(d: number): number {
  'worklet';
  return interpolate(d, [0, 1, 2, 3], [0, 10, 17, 22], Extrapolation.CLAMP);
}
function fanY(d: number): number {
  'worklet';
  return interpolate(d, [0, 1, 2, 3], [0, 4, 7, 9], Extrapolation.CLAMP);
}
function fanRot(d: number): number {
  'worklet';
  return interpolate(d, [0, 1, 2, 3], [0, 6.5, 12, 16], Extrapolation.CLAMP);
}
// The 2.5D of the pile: deeper cards sit smaller and darker, like a queue
// receding away from the glass.
function fanScale(d: number): number {
  'worklet';
  return interpolate(d, [0, 1, 2, 3], [1, 0.96, 0.93, 0.915], Extrapolation.CLAMP);
}
function fanDim(d: number): number {
  'worklet';
  return interpolate(d, [0, 1, 2, 3], [0, 0.14, 0.24, 0.3], Extrapolation.CLAMP);
}

// Pet browser: one cyclic deck of cards. Swipe the front card left to deal it
// to the back of the deck (the next pet rises to the front), swipe right to
// pull the previous card back around; the deck wraps, so every pet always has
// a place. Tap the front card to open its profile.
//
// Gesture-driven, not scroll-driven: only the finger's card and the one
// taking the front ride the drag, the rest hold their fan slot and glide one
// slot over (SETTLE) when the deck reshuffles. The reshuffle itself is atomic
// on the UI thread — `cur` and `drag` change in the same frame, while the
// moving card is off-screen, which is what keeps every hand-off seamless.
export function PetDeck({ pets }: { pets: Pet[] }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const cardW = Math.min(width - SIDE_AIR, 320);
  const count = pets.length;
  // Where a dealt card is fully off-screen; also the full fly-in distance.
  const offX = (width + cardW) / 2;
  // Measured, not computed: the deck is whatever the screen has left after the
  // header. 0 on first paint — cards wait for it, or they'd lay out at nothing.
  const [deckH, setDeckH] = useState(0);
  // Front-of-deck index. `cur` is the UI-thread truth the poses follow;
  // `current` mirrors it a beat later for paint order, taps and dots — all
  // things that change while the moving card is off-screen anyway.
  const [current, setCurrent] = useState(0);
  const cur = useSharedValue(0);
  // Live drag in px. Negative = dealing the front card away, positive =
  // pulling the previous card back around.
  const drag = useSharedValue(0);
  const base = useSharedValue(0);
  // Paint-order lift for the returning card once it's past the screen edge —
  // from there it travels in front of the stack, not behind it.
  const [lift, setLift] = useState(false);
  // And the mirror image: the outgoing card's paint order drops below the
  // stack at the arc's turnaround, where it sits clear of every other card.
  const [drop, setDrop] = useState(false);

  useAnimatedReaction(
    () => drag.value > offX * UNTUCK,
    (v, prev) => {
      if (v !== prev) runOnJS(setLift)(v);
    },
    [offX],
  );
  useAnimatedReaction(
    () => drag.value < -offX * TUCK,
    (v, prev) => {
      if (v !== prev) runOnJS(setDrop)(v);
    },
    [offX],
  );

  const afterSwap = (i: number) => {
    setCurrent(i);
    setLift(false);
    setDrop(false);
  };

  const pan = Gesture.Pan()
    .enabled(count > 1)
    // Let taps and any vertical intent through; only a deliberate horizontal
    // pull picks up the deck.
    .activeOffsetX([-12, 12])
    .failOffsetY([-24, 24])
    .onStart(() => {
      // Grabbing a card mid-flight continues from where it is, no snap.
      base.value = drag.value;
    })
    .onUpdate((e) => {
      drag.value = Math.max(-offX, Math.min(offX, base.value + e.translationX));
    })
    .onEnd((e) => {
      const x = drag.value;
      if (x <= 0) {
        // Deal: past a third of the card or a real fling — but a fling back
        // the other way always aborts.
        if ((x < -cardW * 0.3 || e.velocityX < -600) && e.velocityX < 600) {
          drag.value = withTiming(-offX, DEAL_MS, (finished) => {
            if (finished) {
              cur.value = (cur.value + 1) % count;
              drag.value = 0;
              runOnJS(afterSwap)(cur.value);
            }
          });
        } else {
          drag.value = withSpring(0, SNAP);
        }
      } else {
        if ((x > cardW * 0.3 || e.velocityX > 600) && e.velocityX > -600) {
          drag.value = withTiming(offX, DEAL_MS, (finished) => {
            if (finished) {
              cur.value = (cur.value - 1 + count) % count;
              drag.value = 0;
              runOnJS(afterSwap)(cur.value);
            }
          });
        } else {
          drag.value = withSpring(0, SNAP);
        }
      }
    });

  // The tile becomes the page: a sheet lifts off the tapped card and grows to
  // full bleed — photo stretching into the hero, details streaming up under
  // it — while the route mounts behind. Without a measured rect (measure
  // failed) it's a plain push; the route fade covers.
  const openPet = (pet: Pet, from?: MorphRect) => {
    prefetchPetProfile(pet.id);
    if (from) {
      morphPhoto({
        uri: petPhotos(pet)[0],
        species: pet.species,
        from,
        heroH: PET_HERO_H,
        seam: PET_SEAM,
        fadeH: PET_SEAM_FADE_H,
      });
    }
    router.push(`/pet/${pet.id}`);
  };

  const cardH = Math.min(deckH - DOTS_H, Math.round(cardW * CARD_RATIO));

  return (
    <View
      style={{ flex: 1 }}
      // Ignore sub-pixel churn: re-setting deckH resizes every card, which is a
      // layout pass, which fires onLayout again.
      onLayout={(e) => {
        const h = Math.round(e.nativeEvent.layout.height);
        if (Math.abs(h - deckH) > 1) setDeckH(h);
      }}
    >
      {cardH > 0 ? (
        <>
          <GestureDetector gesture={pan}>
            <View style={{ flex: 1 }}>
              {pets.map((pet, i) => (
                <DeckCard
                  key={pet.id}
                  pet={pet}
                  index={i}
                  count={count}
                  dep={(i - current + count) % count}
                  cardW={cardW}
                  cardH={cardH}
                  left={(width - cardW) / 2}
                  top={(deckH - DOTS_H - cardH) / 2}
                  offX={offX}
                  drag={drag}
                  cur={cur}
                  lift={lift}
                  drop={drop}
                  onPress={(from) => openPet(pet, from)}
                />
              ))}
            </View>
          </GestureDetector>

          {count > 1 ? <Dots count={count} current={current} /> : null}
        </>
      ) : null}
    </View>
  );
}

function DeckCard({
  pet,
  index,
  count,
  dep,
  cardW,
  cardH,
  left,
  top,
  offX,
  drag,
  cur,
  lift,
  drop,
  onPress,
}: {
  pet: Pet;
  index: number;
  count: number;
  dep: number;
  cardW: number;
  cardH: number;
  left: number;
  top: number;
  offX: number;
  drag: SharedValue<number>;
  cur: SharedValue<number>;
  lift: boolean;
  drop: boolean;
  onPress: (from?: MorphRect) => void;
}) {
  // For measuring the card's on-screen rect when it's tapped — the morph's
  // start frame. The front card sits at identity transform, so the measured
  // frame is the visual frame.
  const boxRef = useRef<View>(null);
  const photo = petPhotos(pet)[0];
  const meta = [ageString(pet.birthdate), sexLabel(pet.sex), spayedLabel(pet)].filter(Boolean) as string[];

  // Paint order = fan depth: front on top, deeper lower. Two exceptions, both
  // taken while the card sits clear of the pile: the returning card lifts
  // above everything for the fly-in, the outgoing card drops below everything
  // for its ride to the very back.
  const order = lift && dep === count - 1 ? 1 : drop && dep === 0 ? -count : -dep;

  // Smoothed depth: when the deck reshuffles, the spring turns each card's
  // one-slot step into a glide. The exception is the card leaving the front —
  // the swipe choreography has already walked it to its new slot, so it lands
  // there instantly instead of animating twice.
  const dSm = useSharedValue(dep);
  useAnimatedReaction(
    () => (index - cur.value + count) % count,
    (d, prev) => {
      if (prev === null || d === prev) return;
      if (prev === 0) {
        dSm.value = d;
      } else {
        dSm.value = withSpring(d, SETTLE);
      }
    },
    [index, count],
  );

  const fx = useAnimatedStyle(() => {
    const d = (index - cur.value + count) % count;
    const x = drag.value;

    // Front card. Swiped left, it rides a visible arc to the back of the
    // queue: out past the pile's edge (a sliver stays on screen — it never
    // vanishes), turnaround at TUCK, then under the stack into the rear
    // slot, shrinking and tilting into the fan as it goes. Swiped right, it
    // recedes into the depth-1 slot while the previous card comes over it.
    if (d === 0) {
      if (x <= 0) {
        const s = Math.min(1, -x / offX);
        const back = count - 1;
        const out = -(cardW + 28);
        return {
          transform: [
            { translateX: interpolate(s, [0, TUCK, 1], [0, out, fanX(back)]) },
            { translateY: interpolate(s, [0, TUCK, 1], [0, 10, fanY(back)]) },
            { rotate: `${interpolate(s, [0, TUCK, 1], [0, DEAL_ROT, fanRot(back)])}deg` },
            { scale: interpolate(s, [0, TUCK, 1], [1, 0.97, fanScale(back)]) },
          ],
        };
      }
      const q = Math.min(1, x / offX);
      return {
        transform: [
          { perspective: 900 },
          { translateX: fanX(q) },
          { translateY: fanY(q) },
          // Transient tip-back, gone by the time it lands in the slot — the
          // arc is what says "backwards", not just "smaller".
          { rotateX: `${interpolate(q, [0, 0.45, 1], [0, 7, 0], Extrapolation.CLAMP)}deg` },
          { rotate: `${fanRot(q)}deg` },
          { scale: fanScale(q) },
        ],
      };
    }

    // Next card: rises from slot 1 to the front in step with the deal.
    if (d === 1 && x < 0) {
      const q = interpolate(-x, [0, offX], [1, 0], Extrapolation.CLAMP);
      return {
        transform: [
          { translateX: fanX(q) },
          { translateY: fanY(q) },
          { rotate: `${fanRot(q)}deg` },
          { scale: fanScale(q) },
        ],
      };
    }

    // Returning card: the deal arc in reverse — untucks from the back of the
    // fan out to the pile's edge, then comes forward over the stack to the
    // front, growing to full size on the way.
    if (count > 1 && d === count - 1 && x > 0) {
      const r = interpolate(x, [0, offX], [0, 1], Extrapolation.CLAMP);
      const out = -(cardW + 28);
      return {
        transform: [
          { translateX: interpolate(r, [0, UNTUCK, 1], [fanX(d), out, 0]) },
          { translateY: interpolate(r, [0, UNTUCK, 1], [fanY(d), 10, 0]) },
          { rotate: `${interpolate(r, [0, UNTUCK, 1], [fanRot(d), DEAL_ROT, 0])}deg` },
          { scale: interpolate(r, [0, UNTUCK, 1], [fanScale(d), 0.97, 1]) },
        ],
      };
    }

    // Everyone else holds their slot; dSm glides them over on reshuffle.
    return {
      transform: [
        { translateX: fanX(dSm.value) },
        { translateY: fanY(dSm.value) },
        { rotate: `${fanRot(dSm.value)}deg` },
        { scale: fanScale(dSm.value) },
      ],
    };
  }, [index, count, offX, cardW]);

  // Depth dimming, tracking the same choreography as the pose: the card
  // sinking to the back darkens on the way, the one coming forward clears.
  const dimFx = useAnimatedStyle(() => {
    const d = (index - cur.value + count) % count;
    const x = drag.value;
    let depth;
    if (d === 0) {
      // Dealing: stays bright until the turnaround, darkens on the ride to
      // the very back. Receding: darkens toward the depth-1 slot.
      depth = x <= 0 ? interpolate(-x / offX, [TUCK, 1], [0, count - 1], Extrapolation.CLAMP) : Math.min(1, x / offX);
    } else if (d === 1 && x < 0) {
      depth = interpolate(-x, [0, offX], [1, 0], Extrapolation.CLAMP);
    } else if (count > 1 && d === count - 1 && x > 0) {
      // Clears while untucking, flies in bright.
      depth = interpolate(x, [0, offX * UNTUCK], [d, 0], Extrapolation.CLAMP);
    } else {
      depth = dSm.value;
    }
    return { opacity: fanDim(depth) };
  }, [index, count, offX]);

  // Only the front card carries its name and chips. Buried cards are plain
  // slabs — two captions showing through each other at the overlap is most of
  // what makes a stack read as a pile-up.
  const captionFx = useAnimatedStyle(() => {
    const d = (index - cur.value + count) % count;
    const x = drag.value;
    let o = 0;
    if (d === 0) {
      o = interpolate(Math.abs(x), [0, offX * 0.45], [1, 0], Extrapolation.CLAMP);
    } else if (d === 1 && x < 0) {
      o = interpolate(-x, [offX * 0.55, offX * 0.9], [0, 1], Extrapolation.CLAMP);
    } else if (count > 1 && d === count - 1 && x > 0) {
      o = interpolate(x, [offX * 0.75, offX * 0.95], [0, 1], Extrapolation.CLAMP);
    }
    return { opacity: o };
  }, [index, count, offX]);

  const handlePress = () => {
    const node = boxRef.current;
    if (!node) return onPress();
    node.measureInWindow((x, y, w, h) => onPress({ x, y, w, h, r: radius.xxl }));
  };

  return (
    <Animated.View
      ref={boxRef}
      // Only the front card takes touches. The buried ones sit under it and
      // would otherwise catch the taps meant for it; the pan on the deck
      // container gets every drag either way.
      pointerEvents={dep === 0 ? 'auto' : 'none'}
      // Cache the card (photo + gradient + shadow) as one texture; the
      // per-frame transforms then move a bitmap instead of re-rendering the
      // soft shadow every frame.
      shouldRasterizeIOS
      renderToHardwareTextureAndroid
      style={[
        {
          position: 'absolute',
          left,
          top,
          width: cardW,
          height: cardH,
          zIndex: order,
          // Android has no negative elevation; keep relative order, floor at 0.
          elevation: Math.max(0, 12 + order),
          direction: I18nManager.isRTL ? 'rtl' : 'ltr',
          // The stack overlaps by design — without a rim, two cards at the same
          // brightness read as one shape where they meet.
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
        },
        fx,
      ]}
    >
      <Pressable
        onPress={handlePress}
        style={{
          flex: 1,
          borderRadius: radius.xxl,
          overflow: 'hidden',
          backgroundColor: colors.cardAlt,
          // Bright rim: on Android there is no drop shadow to separate two
          // overlapping cards, only elevation, which a rounded clipped view
          // barely shows.
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: 'rgba(255,255,255,0.5)',
        }}
      >
        <PetImage uri={photo} species={pet.species} />

        {/* Depth wash: deeper in the queue = darker, the other half of the
            2.5D read alongside the scale. */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, dimFx]} />

        {/* Scrim and caption ride together: a buried card's dark wash muddies
            the front card's photo just as much as its text does. */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, captionFx]}>
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.8)']}
            locations={[0, 0.5, 1]}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: '58%',
            }}
          />

          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              padding: 20,
              gap: 8,
            }}
          >
            <Text style={{ fontFamily: fonts.serif, fontSize: 28, color: '#fff' }} numberOfLines={1}>
              {pet.name}
            </Text>
            {pet.breed ? (
              <Text
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 13,
                  color: 'rgba(255,255,255,0.9)',
                }}
                numberOfLines={1}
              >
                {pet.breed}
              </Text>
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 7,
                marginTop: 2,
              }}
            >
              {meta.map((label) => (
                <Chip key={label} label={label} />
              ))}
              {pet.weight_lbs ? <Chip label={t('petCard.weightLbs', { weight: pet.weight_lbs })} /> : null}
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                marginTop: 4,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.sansBold,
                  fontSize: 11,
                  letterSpacing: 1,
                  color: '#fff',
                }}
              >
                {t('petCard.viewFullProfile')}
              </Text>
              <ChevronRight size={15} color="#fff" strokeWidth={2} />
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

// Pinned LTR: the deck's swipe direction is the same in both locales.
function Dots({ count, current }: { count: number; current: number }) {
  return (
    <View
      style={{
        height: DOTS_H,
        flexDirection: 'row',
        direction: 'ltr',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === current ? 18 : 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: i === current ? colors.gold : colors.borderAlt,
          }}
        />
      ))}
    </View>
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

// photo_urls in order, legacy single photo_url as fallback.
function petPhotos(pet: Pet): string[] {
  return pet.photo_urls?.length ? pet.photo_urls : pet.photo_url ? [pet.photo_url] : [];
}

function spayedLabel(pet: Pet): string | null {
  if (!pet.spayed) return null;
  return pet.sex === 'Male' ? t('petCard.neutered') : t('petCard.spayed');
}

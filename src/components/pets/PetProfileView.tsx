import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  I18nManager,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  FadeIn,
  FadeInUp,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type AnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge } from '@/components/ui/Badge';
import { ErrorView } from '@/components/ui/ErrorView';
import { GlassCard } from '@/components/ui/GlassCard';
import { QuickActionFab, useQuickActionSpace, type QuickAction } from '@/components/ui/QuickActionFab';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { MedicalFile, type RecordSection } from '@/components/more/MedicalFile';
import { InfoCell } from '@/components/pets/InfoCell';
import { cachedPet } from '@/lib/api';
import { petPlaceholderImage } from '@/lib/assets';
import { setPendingPet } from '@/lib/booking';
import { ageString, formatLongDate } from '@/lib/format';
import { t } from '@/lib/i18n';
import {
  CalendarPlus,
  CareIconMap,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Paw,
  Phone,
  Scale,
  SquarePen,
} from '@/lib/icons';
import { cachedPetProfile, loadPetProfile } from '@/lib/petProfileData';
import { sexLabel } from '@/lib/petLabels';
import { colors, fonts, radius } from '@/lib/theme';
import type { Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

const ShieldCheck = CareIconMap.shieldcheck;
// RN flips `flexDirection: 'row'`, so the back control lands trailing under RTL
// — flip the glyph with it, same rule as ScreenHeader.
const Back = I18nManager.isRTL ? ChevronRight : ChevronLeft;

// One overlapping page: a full-bleed photo under the status bar with the
// content card riding up over its bottom edge and scrolling on top of it.
//
// PET_HERO_H is the photo's whole height, inset included — the page has no
// header to subtract. Window-relative so a short phone still has its card
// above the fold (portrait-only app, so a module-scope read can't go stale).
export const PET_HERO_H = Math.round(Math.min(460, Math.max(330, Dimensions.get('window').height * 0.46)));
// How far the card rides up over the photo.
const PET_CARD_OVERLAP = 30;
// Exported for the open-morph sheet, whose final frame must land exactly on
// this page's geometry.
export const PET_SEAM = PET_HERO_H - PET_CARD_OVERLAP;
const SEAM = PET_SEAM;
// The photo dissolves into the card's fill on the way down to the seam, so the
// card's rounded top lands on a fade instead of cutting the pet in half. Long
// enough that the card's corners are still readable through it (the card starts
// PET_CARD_OVERLAP up from the photo's bottom, where the wash is ~3/4 in).
// Exported so the open-morph sheet paints the same wash and the dissolve
// doesn't pop it in.
export const PET_SEAM_FADE_H = 120;
const SEAM_FADE_H = PET_SEAM_FADE_H;

const FOLD_EASE = { duration: 420, easing: Easing.inOut(Easing.cubic) };
const FOLD_DOWN = 56;
const FOLD_UP = 12;
const FLOAT_IN = Easing.bezier(0.22, 1, 0.36, 1);

const GHScrollView = Animated.createAnimatedComponent(ScrollView);

// The page's opaque backdrop: the photo, its bottom fading into the card's
// colour, and the card's own fill below the seam.
function PetPageBackdrop({ pet, photoStyle }: { pet: Pet | null; photoStyle?: StyleProp<AnimatedStyle<ViewStyle>> }) {
  const { width, height } = useWindowDimensions();
  const photo = pet?.photo_urls?.length ? pet.photo_urls[0] : pet?.photo_url;
  const source = photo ? { uri: photo } : pet ? petPlaceholderImage[pet.species] : null;

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', left: 0, top: 0, width, height: PET_HERO_H, backgroundColor: colors.cardAlt },
          photoStyle,
        ]}
      >
        {source ? (
          <Image
            source={source}
            style={{ width, height: PET_HERO_H }}
            contentFit="cover"
            transition={0}
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            <Paw size={64} color={colors.sand} />
          </View>
        )}
        <LinearGradient
          colors={['transparent', colors.bg]}
          style={{ position: 'absolute', left: 0, bottom: 0, width, height: SEAM_FADE_H }}
        />
      </Animated.View>

      {/* The card's fill, standing still while the card scrolls over it. Same
          colour and same top radius, so short content and over-scroll show the
          page rather than a hole. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: SEAM,
          width,
          height,
          backgroundColor: colors.bg,
          borderTopLeftRadius: radius.xxl,
          borderTopRightRadius: radius.xxl,
        }}
      />
    </>
  );
}

// The pet profile page: one scroll, a full-bleed photo behind it, and the
// content card riding up over the photo's bottom edge.
export function PetProfileView({
  id,
  onBack,
  leading,
  bottomSpace = 0,
  warmup = false,
}: {
  id: string;
  onBack?: () => void;
  // What sits in the top-leading slot. Defaults to a back button when the page
  // was pushed; a tab hosting this page has nothing to go back to and puts its
  // own control there instead.
  leading?: React.ReactNode;
  // Extra room under the page for chrome this view doesn't own — a tab bar.
  bottomSpace?: number;
  // True when the page arrives under the open-morph sheet: hold the skeleton
  // until the sheet has landed, then stream the real body in. Building the
  // full body mid-morph is what made the expand stutter.
  warmup?: boolean;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const quickActionSpace = useQuickActionSpace();

  // Usually already in flight — the tap's press-in started it (lib/petProfileData).
  const { data, loading, error, reload } = useLoad(() => loadPetProfile(id), cachedPetProfile(id));

  // Mount the real body while the page is still invisible under the morph
  // sheet (route opacity is 0 until ~434ms; the sheet covers it until 620ms):
  // the commit's mount-and-layout cost lands where nobody can see it, so the
  // dissolve reveals a page with nothing left to build. Swapping at 700ms —
  // mid-dissolve — was dropping the very frames the float-in plays on. The
  // blocks' entering delays (floatIn) hold their visible motion until the
  // sheet starts clearing.
  const [settled, setSettled] = useState(!warmup);
  useEffect(() => {
    if (settled) return;
    const timer = setTimeout(() => setSettled(true), 400);
    return () => clearTimeout(timer);
  }, [settled]);

  // Blocks float in one after another, same curve as the morph. Under warmup
  // they mount at 400ms but wait until the sheet begins to dissolve (620ms)
  // before moving; elsewhere (tab-hosted profile) they play immediately.
  const floatIn = (delay: number) =>
    FadeInUp.duration(480)
      .delay((warmup ? 220 : 0) + delay)
      .easing(FLOAT_IN);

  const pet = data ? data.pet : cachedPet(id);
  const pending = !data;
  const lastVisit = data?.events.find((e) => e.type === 'visit')?.occurred_at ?? null;

  function openSection(petId: string, section: RecordSection) {
    router.push({ pathname: '/records/[petId]', params: { petId, section } });
  }

  const scrollY = useSharedValue(0);
  const folded = useSharedValue(0);
  const foldTarget = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = e.contentOffset.y;
      scrollY.value = y;
      const next = y > FOLD_DOWN ? 1 : y < FOLD_UP ? 0 : foldTarget.value;
      if (next !== foldTarget.value) {
        foldTarget.value = next;
        folded.value = withTiming(next, FOLD_EASE);
      }
    },
  });

  // The photo is out of the scroll flow, so half speed means moving it up by
  // half of whatever the content moved — and receding a little as the card
  // takes the screen.
  const photoFx = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(scrollY.value, [0, SEAM], [0, -SEAM / 2], Extrapolation.CLAMP) }],
    opacity: interpolate(scrollY.value, [0, SEAM], [1, 0.55], Extrapolation.CLAMP),
  }));

  const quickActions: QuickAction[] = [
    {
      key: 'book',
      Icon: CalendarPlus,
      label: t('petProfile.actionBook'),
      // Booking from a pet's own page already knows whose visit it is — hand the
      // pet to the Appointments tab so it says so and doesn't ask again.
      onPress: () => {
        if (pet) setPendingPet(pet);
        router.navigate('/appointments');
      },
    },
    {
      key: 'message',
      Icon: MessageCircle,
      label: t('petProfile.actionMessage'),
      onPress: () => router.navigate('/messages'),
    },
    {
      key: 'call',
      Icon: Phone,
      label: t('petProfile.actionCall'),
      onPress: () => Alert.alert(t('home.callTitle'), t('home.callBody')),
    },
    {
      key: 'edit',
      Icon: SquarePen,
      label: t('petProfile.actionEdit'),
      onPress: () => router.push({ pathname: '/pet/[id]/edit', params: { id } }),
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <PetPageBackdrop pet={pet} photoStyle={photoFx} />

      <GHScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
        {/* The window onto the photo. The card below it starts
            PET_CARD_OVERLAP short of the photo's bottom edge, so it is already
            over the picture at rest and rides further up as you scroll. */}
        <View style={{ height: SEAM }} pointerEvents="none" />
        <View
          style={{
            // Always reaches the bottom of the screen, so a short page (or an
            // error state, which centres itself in whatever room it is given)
            // still reads as one card rather than a strip.
            minHeight: height - SEAM,
            paddingHorizontal: 20,
            paddingTop: 18,
            paddingBottom: quickActionSpace + bottomSpace,
            backgroundColor: colors.bg,
            borderTopLeftRadius: radius.xxl,
            borderTopRightRadius: radius.xxl,
            // The corners have the photo behind them — anything that fills the
            // card (ErrorView paints its own wash) has to be cut by them too.
            overflow: 'hidden',
          }}
        >
          {!settled ? null : loading && !pet ? (
            <View style={{ gap: 12 }}>
              <SkeletonBlocks shapes={[150, 56, 56, 56]} />
            </View>
          ) : error && !pet ? (
            <ErrorView message={error} onRetry={reload} />
          ) : !pet ? (
            <ErrorView message={t('petProfile.notFound')} onRetry={reload} />
          ) : (
            <>
              <Animated.View entering={floatIn(0)} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.serif, fontSize: 30, color: colors.ink }} numberOfLines={1}>
                    {pet.name}
                  </Text>
                  {pet.breed ? (
                    <Text
                      style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 2 }}
                      numberOfLines={1}
                    >
                      {pet.breed}
                    </Text>
                  ) : null}
                </View>
                {pet.is_primary ? <Badge label={t('petCard.primaryPet')} /> : null}
              </Animated.View>

              <Animated.View entering={floatIn(50)} style={{ marginTop: 16 }}>
                <GlassCard>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
                    <InfoCell
                      icon={<Paw size={18} color={colors.gold} />}
                      label={t('petProfile.ageLabel')}
                      value={ageString(pet.birthdate) || '—'}
                    />
                    <InfoCell
                      icon={<Paw size={18} color={colors.gold} />}
                      label={t('petCard.sexLabel')}
                      value={sexLabel(pet.sex) || '—'}
                    />
                    <InfoCell
                      icon={<Scale size={18} color={colors.gold} strokeWidth={1.6} />}
                      label={t('petCard.weightLabel')}
                      value={pet.weight_lbs ? t('petCard.weightLbs', { weight: pet.weight_lbs }) : '—'}
                    />
                    <InfoCell
                      icon={<ShieldCheck size={18} color={colors.gold} strokeWidth={1.6} />}
                      label={t('petCard.lastVisitLabel')}
                      value={pending ? undefined : lastVisit ? formatLongDate(lastVisit) : '—'}
                    />
                    <InfoCell
                      icon={<Heart size={18} color={colors.gold} strokeWidth={1.6} />}
                      label={t('petCard.allergiesLabel')}
                      value={pet.allergies.length ? pet.allergies.join(', ') : t('petCard.none')}
                    />
                  </View>

                  {pet.medical_notes ? (
                    <>
                      <View style={{ height: 1, backgroundColor: colors.borderAlt, marginVertical: 15 }} />
                      <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.muted2 }}>
                        {t('petDetail.notesLabel')}
                      </Text>
                      <Text
                        style={{
                          fontFamily: fonts.sans,
                          fontSize: 12.5,
                          color: colors.ink,
                          marginTop: 3,
                          lineHeight: 18,
                        }}
                      >
                        {pet.medical_notes}
                      </Text>
                    </>
                  ) : null}
                </GlassCard>
              </Animated.View>

              <Animated.View entering={floatIn(100)} style={{ marginTop: 26 }}>
                <SectionTitle title={t('more.medicalFile')} />
              </Animated.View>
              {pending ? (
                <View style={{ marginTop: 12, gap: 10 }}>
                  <SkeletonBlocks shapes={[56, 56, 56]} />
                </View>
              ) : (
                <Animated.View entering={floatIn(140)}>
                  <MedicalFile
                    pets={[pet]}
                    events={data?.events ?? []}
                    appts={data?.appts ?? []}
                    loading={false}
                    selectedId={pet.id}
                    onSelectPet={() => {}}
                    onOpenSection={openSection}
                  />
                </Animated.View>
              )}
            </>
          )}
        </View>
      </GHScrollView>

      {/* Floating over the photo rather than a header above it — the page has
          no chrome bar to put controls in. */}
      <Animated.View
        entering={FadeIn.duration(240)}
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: insets.top + 8,
          paddingHorizontal: 16,
          flexDirection: 'row',
          justifyContent: 'space-between',
        }}
      >
        {leading ??
          (onBack ? (
            <PhotoIconButton onPress={onBack} label={t('ui.back')}>
              <Back size={18} color={colors.ink} strokeWidth={2} />
            </PhotoIconButton>
          ) : (
            <View />
          ))}
        {pet ? (
          <PhotoIconButton
            onPress={() => router.push({ pathname: '/pet/[id]/edit', params: { id } })}
            label={t('petProfile.edit')}
          >
            <SquarePen size={17} color={colors.ink} strokeWidth={1.9} />
          </PhotoIconButton>
        ) : null}
      </Animated.View>

      {/* Chrome, not content: mounted on the first frame (every action routes off
          `id`, none of them needs the fetch) and with no entering animation, so
          it's simply there instead of flying up the page a beat late. Gone only
          when the page has resolved to no pet. */}
      {pet || loading ? (
        <QuickActionFab
          label={t('petProfile.quickActions')}
          actions={quickActions}
          collapsed={folded}
          lift={bottomSpace}
        />
      ) : null}
    </View>
  );
}

// Round control that has to stay legible on any photo.
export function PhotoIconButton({
  onPress,
  label,
  children,
}: {
  onPress: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: 'rgba(255,255,255,0.94)',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </Pressable>
  );
}

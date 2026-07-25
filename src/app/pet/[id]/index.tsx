import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, Text, View } from 'react-native';
// gesture-handler's ScrollView, not RN's — the root stack's back swipe spans the
// full width and would otherwise win every vertical drag (see PetFormScreen).
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedScrollHandler, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge } from '@/components/ui/Badge';
import { ErrorView } from '@/components/ui/ErrorView';
import { GlassCard } from '@/components/ui/GlassCard';
import { Loading } from '@/components/ui/Loading';
import { QuickActionFab, useQuickActionSpace, type QuickAction } from '@/components/ui/QuickActionFab';
import { Reveal } from '@/components/ui/Reveal';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { MedicalFile, type RecordSection } from '@/components/more/MedicalFile';
import { InfoCell } from '@/components/pets/InfoCell';
import { getPet, listAppointments, listCareEvents } from '@/lib/api';
import { petPlaceholderImage } from '@/lib/assets';
import { ageString, formatLongDate } from '@/lib/format';
import { t, useLang } from '@/lib/i18n';
import { CalendarPlus, CareIconMap, Heart, MessageCircle, Paw, Phone, Scale, SquarePen } from '@/lib/icons';
import { sexLabel } from '@/lib/petLabels';
import { colors, fonts, radius } from '@/lib/theme';
import type { Appointment, CareEvent, Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

const ShieldCheck = CareIconMap.shieldcheck;
const HERO_H = 260;
// Long and eased at both ends — the button changes shape under the reader's
// thumb, so it should drift rather than snap.
const FOLD_EASE = { duration: 420, easing: Easing.inOut(Easing.cubic) };
// Hysteresis, not one threshold: collapse only well down the page, expand only
// back near the top. A single line to cross means nudging the scroll around it
// flips the button repeatedly, which is what reads as snappy.
const FOLD_DOWN = 56;
const FOLD_UP = 12;

// gesture-handler's ScrollView so the stack's back swipe still coordinates,
// animated so the fold can be driven on the UI thread.
const GHScrollView = Animated.createAnimatedComponent(ScrollView);

// A pet's own profile: photo, the details at a glance, then that pet's medical
// file — the same record rows the More menu shows, scoped to this one pet (so no
// pet switcher). Editing is one tap further, behind the pencil, because reading
// the file is what you come here to do.
export default function PetProfile() {
  useLang(); // stack screen — outside the tab pager's lang subscription
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const quickActionSpace = useQuickActionSpace();

  const { data, loading, error, reload } = useLoad<{ pet: Pet | null; events: CareEvent[]; appts: Appointment[] }>(
    async () => {
      const [pet, events, appts] = await Promise.all([getPet(id), listCareEvents(id), listAppointments()]);
      return { pet, events, appts: appts.filter((a) => a.pet_id === id) };
    },
  );

  const pet = data?.pet ?? null;
  // Most recent care event that was an actual visit.
  const lastVisit = data?.events.find((e) => e.type === 'visit')?.occurred_at ?? null;

  function openSection(petId: string, section: RecordSection) {
    router.push({ pathname: '/records/[petId]', params: { petId, section } });
  }

  // Extended pill at the top of the page, folded circle once you scroll.
  const folded = useSharedValue(0);
  // The target, tracked apart from the animated value. Comparing against
  // `folded` directly is wrong: mid-flight it holds a fraction, so every frame
  // looks like a flip and re-issues withTiming, restarting the curve from
  // wherever it got to — the stutter you get scrolling down then up.
  const foldTarget = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = e.contentOffset.y;
      const next = y > FOLD_DOWN ? 1 : y < FOLD_UP ? 0 : foldTarget.value;
      if (next !== foldTarget.value) {
        foldTarget.value = next;
        folded.value = withTiming(next, FOLD_EASE);
      }
    },
  });

  // The operations that belong to this pet, reachable without going a level
  // deeper. Booking has no pet parameter yet (the wizard starts from visit
  // type), so it lands on the Appointments tab the same way Home's does.
  const quickActions: QuickAction[] = [
    {
      key: 'book',
      Icon: CalendarPlus,
      label: t('petProfile.actionBook'),
      onPress: () => router.navigate('/appointments'),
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
      <ScreenBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <StackHeader
          title={pet?.name || t('petDetail.petFallback')}
          subtitle={pet?.breed ?? undefined}
          onBack={() => router.back()}
          right={
            pet ? (
              <Pressable
                onPress={() => router.push({ pathname: '/pet/[id]/edit', params: { id } })}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t('petProfile.edit')}
              >
                <SquarePen size={20} color={colors.gold} strokeWidth={1.8} />
              </Pressable>
            ) : null
          }
        />

        {loading && !data ? (
          <Loading />
        ) : error && !data ? (
          <ErrorView message={error} onRetry={reload} />
        ) : !pet ? (
          <ErrorView message={t('petProfile.notFound')} onRetry={reload} />
        ) : (
          <GHScrollView
            onScroll={onScroll}
            scrollEventThrottle={16}
            // Clears the resting quick-action button.
            contentContainerStyle={{ padding: 20, paddingBottom: quickActionSpace }}
            showsVerticalScrollIndicator={false}
          >
            <Reveal order={0}>
              <PetPhoto pet={pet} />
            </Reveal>

            <Reveal order={1}>
              <GlassCard style={{ marginTop: 16 }}>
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
                    value={lastVisit ? formatLongDate(lastVisit) : '—'}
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
            </Reveal>

            <Reveal order={2}>
              <View style={{ marginTop: 26 }}>
                <SectionTitle title={t('more.medicalFile')} />
              </View>
              {/* One pet in, so MedicalFile skips its switcher — same rows and
                  detail lines the More menu shows, scoped to this pet. */}
              <MedicalFile
                pets={[pet]}
                events={data?.events ?? []}
                appts={data?.appts ?? []}
                selectedId={pet.id}
                onSelectPet={() => {}}
                onOpenSection={openSection}
              />
            </Reveal>
          </GHScrollView>
        )}
      </SafeAreaView>

      {/* Outside the SafeAreaView's scroll content so it floats over the page.
          Only once the pet has loaded — actions on a null pet do nothing. */}
      {pet ? <QuickActionFab label={t('petProfile.quickActions')} actions={quickActions} collapsed={folded} /> : null}
    </View>
  );
}

function PetPhoto({ pet }: { pet: Pet }) {
  const photo = pet.photo_urls?.length ? pet.photo_urls[0] : pet.photo_url;
  const source = photo ? { uri: photo } : petPlaceholderImage[pet.species];

  return (
    <View
      style={{
        height: HERO_H,
        borderRadius: radius.xxl,
        overflow: 'hidden',
        backgroundColor: colors.cardAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {source ? (
        <Image source={source} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
      ) : (
        <Paw size={64} color={colors.sand} />
      )}
      {pet.is_primary ? (
        <View style={{ position: 'absolute', top: 12, left: 12 }}>
          <Badge label={t('petCard.primaryPet')} />
        </View>
      ) : null}
      {/* Scrim only under the name, so the photo stays bright above it. */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.55)']}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 96 }}
        pointerEvents="none"
      />
      <Text
        style={{ position: 'absolute', left: 16, bottom: 12, fontFamily: fonts.serif, fontSize: 28, color: '#fff' }}
        numberOfLines={1}
      >
        {pet.name}
      </Text>
    </View>
  );
}

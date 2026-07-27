import { Image } from 'expo-image';
import { useContext, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { petPlaceholderImage } from '@/lib/assets';
import { t } from '@/lib/i18n';
import { ChevronDown, Paw } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';
import type { Pet } from '@/lib/types';
import { PageActiveContext } from '@/lib/useLoad';

// Greeting block under the hero: booking pill on the leading side, name +
// time-of-day line opposite it. `row` flips with I18nManager, so the pill
// stays on the leading side in both directions.
//
// With more than one pet the pill doesn't book straight away — it unfurls a
// stack of pets to book for, same cascade vocabulary as the pet profile's
// quick-action button (QuickActionFab): ease-out cubic, one row starting a beat
// after the one before it. Inline rather than an overlay, because this lives
// inside the home scroll view where an absolute stack would clip.
const EASE = Easing.out(Easing.cubic);
const ROW_MS = 176;
const STAGGER_MS = 42;
const SPIN_MS = 240;
const AVATAR = 34;

export function HomeGreeting({ name, pets, onBook }: { name: string; pets: Pet[]; onBook: (pet?: Pet) => void }) {
  const hour = new Date().getHours();
  const partOfDay = hour < 12 ? 'home.greetingMorning' : hour < 18 ? 'home.greetingAfternoon' : 'home.greetingEvening';
  // One pet needs no picker — booking already knows which pet it is for.
  const picker = pets.length > 1;
  const [open, setOpen] = useState(false);
  const spin = useSharedValue(0);
  const chevronFx = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value * 180}deg` }] }));
  useEffect(() => {
    spin.value = withTiming(open ? 1 : 0, { duration: SPIN_MS, easing: EASE });
  }, [open, spin]);

  // Leaving the page replays Screen's Reveal cascade on the way back (see
  // Reveal) — an open picker would ride through it still unfurled, chevron and
  // all. Close it with the page, adjusting during render rather than in an
  // effect so it never paints one frame of the stale open state.
  const active = useContext(PageActiveContext);
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) {
    setWasActive(active);
    if (!active) setOpen(false);
  }

  function onPillPress() {
    if (!picker) {
      // One pet: nothing to choose, but still say which pet it is — the tab and
      // the wizard title themselves with it. No pets at all books nobody, and
      // the wizard's first step offers to add one.
      onBook(pets[0]);
      return;
    }
    setOpen(!open);
  }

  function choose(pet: Pet) {
    setOpen(false);
    onBook(pet);
  }

  return (
    <Animated.View layout={LinearTransition.duration(260).easing(EASE)} style={{ marginTop: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          onPress={onPillPress}
          accessibilityRole="button"
          accessibilityLabel={t('home.bookVisit')}
          accessibilityState={picker ? { expanded: open } : undefined}
          // Solid near-black pill, same fill and press-dim as the bar button
          // (Button / colors.cta) — no rim, no shadow, flat on the page.
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: colors.cta,
            borderRadius: radius.pill,
            paddingVertical: 14,
            paddingHorizontal: 25,
            marginEnd: 12,
            opacity: pressed ? 0.86 : 1,
          })}
        >
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.cream }}>{t('home.bookVisit')}</Text>
          {picker ? (
            <Animated.View style={chevronFx}>
              <ChevronDown size={15} color={colors.cream} strokeWidth={2} />
            </Animated.View>
          ) : null}
        </Pressable>

        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 25, color: colors.ink }} numberOfLines={1}>
            {t('home.helloName', { name })}
          </Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 13.5, color: colors.muted, marginTop: 2 }}>
            {t(partOfDay)}
          </Text>
        </View>
      </View>

      {/* Mounted only while open, so the closed pill costs no layout. Rows
          unfurl downward and retract back up into it on close. */}
      {picker && open ? (
        <View style={{ alignItems: 'flex-start', gap: 8, marginTop: 12 }}>
          <Animated.Text
            entering={FadeInDown.duration(ROW_MS).easing(EASE)}
            exiting={FadeOutUp.duration(140)}
            style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted2, marginStart: 4 }}
          >
            {t('home.choosePet')}
          </Animated.Text>
          {pets.map((pet, i) => (
            <Animated.View
              key={pet.id}
              entering={FadeInDown.duration(ROW_MS)
                .delay((i + 1) * STAGGER_MS)
                .easing(EASE)}
              exiting={FadeOutUp.duration(140)}
            >
              <PetChoiceRow pet={pet} onPress={() => choose(pet)} />
            </Animated.View>
          ))}
        </View>
      ) : null}
    </Animated.View>
  );
}

function PetChoiceRow({ pet, onPress }: { pet: Pet; onPress: () => void }) {
  const photo = pet.photo_urls?.length ? pet.photo_urls[0] : pet.photo_url;
  const source = photo ? { uri: photo } : petPlaceholderImage[pet.species];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('home.bookForPet', { name: pet.name })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.borderAlt,
        borderRadius: radius.pill,
        paddingVertical: 6,
        paddingEnd: 18,
        paddingStart: 6,
        opacity: pressed ? 0.75 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 3,
      })}
    >
      <View
        style={{
          width: AVATAR,
          height: AVATAR,
          borderRadius: AVATAR / 2,
          overflow: 'hidden',
          backgroundColor: colors.cardAlt,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {source ? (
          <Image source={source} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={0} />
        ) : (
          <Paw size={16} color={colors.sand} />
        )}
      </View>
      <Text style={{ fontFamily: fonts.sansMed, fontSize: 13, color: colors.ink }} numberOfLines={1}>
        {pet.name}
      </Text>
    </Pressable>
  );
}

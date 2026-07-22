import LottieView from 'lottie-react-native';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Badge } from '@/components/ui/Badge';
import { GlassCard } from '@/components/ui/GlassCard';
import { Card } from '@/components/ui/Card';
import { IconChip } from '@/components/ui/IconChip';
import { dueLabel } from '@/lib/format';
import { Paw, ReminderIconMap } from '@/lib/icons';
import { t } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';
import { PageActiveContext } from '@/lib/useLoad';
import type { Reminder } from '@/lib/types';

// Creator export includes a Cal Sans text layer RN can't resolve; bundled JSON
// keeps only the cat precomp (see assets/animations/cat-nothing-to-see.json).
const CAT_NOTHING = require('../../../assets/animations/cat-nothing-to-see.json');

const CAT_SPEED = 1;
const BLINK_SPEED = 0.38; // slow the authored peek blink (~1.2s per close/open)
const BLINK_INITIAL_GAP_MS = 900; // settle after ducking before the first blink
const BLINK_GAP_MS = 3000; // regular eyes-open pause between blinks
const CAT_SIZE = 380;

// Frame map of cat-nothing-to-see.json:
//   0 ≡ 89 -> fully UP (looks around; eyes dart + tail sway across ~0–18)
//   50–64 -> ducked in the box with a real blink (shape layers "blink"/"blink 2")
//   64–72 -> frozen peek pose — skip when popping back up
// So we loop 50→64 during the peek hold, then jump 72→89 for the rise.
const CAT_UP = 89; // top of the pop (== frame 0)
const PEEK_END = 50; // ducked, tail settled — end of the down segment
const BLINK_START = 50; // start of the authored peek blink
const BLINK_END = 64; // blink complete; frames after this are static until the rise
const RISE_START = 72; // ducked, tail settled — start of the pop (skips 64→72)
const PEEK_HOLD_MS = 3200; // dwell in the box (one slow blink + pause) before popping up

const TEXT_FONT_SIZE = 21;
const TEXT_FADE_IN_MS = 520;
const TEXT_HOLD_MS = 1400; // how long the caption stays fully visible
const TEXT_FADE_OUT_MS = 680;
const TEXT_FADE_IN = Easing.out(Easing.cubic);
const TEXT_FADE_OUT = Easing.in(Easing.cubic);

function RemindersEmptyState() {
  const lottie = useRef<LottieView>(null);
  const [lottieSpeed, setLottieSpeed] = useState(CAT_SPEED);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(8);
  const bob = useSharedValue(0); // gentle breathing while parked in the box
  const rising = useRef(false);
  const inPeekHold = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const blinkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearBlinkTimer = useCallback(() => {
    if (blinkTimer.current) {
      clearTimeout(blinkTimer.current);
      blinkTimer.current = null;
    }
  }, []);

  const queuePeekBlink = useCallback(
    (delayMs: number) => {
      clearBlinkTimer();
      blinkTimer.current = setTimeout(() => {
        blinkTimer.current = null;
        if (!inPeekHold.current) return;
        lottie.current?.play(BLINK_START, BLINK_END);
      }, delayMs);
    },
    [clearBlinkTimer],
  );

  const startPeekHold = useCallback(() => {
    rising.current = true;
    inPeekHold.current = true;
    setLottieSpeed(BLINK_SPEED);
    // eslint-disable-next-line react-hooks/immutability -- reanimated shared values mutate by design
    bob.value = withRepeat(withTiming(-2, { duration: 1400, easing: Easing.inOut(Easing.ease) }), -1, true);
    queuePeekBlink(BLINK_INITIAL_GAP_MS);
    timers.current.push(
      setTimeout(() => {
        inPeekHold.current = false;
        clearBlinkTimer();
        setLottieSpeed(CAT_SPEED);
        cancelAnimation(bob);
        bob.value = withTiming(0, { duration: 180 });
        lottie.current?.play(RISE_START, CAT_UP);
      }, PEEK_HOLD_MS),
    );
  }, [bob, clearBlinkTimer, queuePeekBlink]);

  // Alternate pop-up <-> duck-down forever, re-driven on each finish so it never
  // freezes and never drifts. During peek hold we schedule slow blinks with a rest between.
  const nextSegment = useCallback(() => {
    if (rising.current && !inPeekHold.current) {
      // reached the top — fade the caption in, hold, then fade out as the cat ducks
      rising.current = false;
      /* eslint-disable react-hooks/immutability -- reanimated shared values mutate by design */
      textTranslateY.value = 8;
      textOpacity.value = withTiming(1, { duration: TEXT_FADE_IN_MS, easing: TEXT_FADE_IN });
      textTranslateY.value = withTiming(0, { duration: TEXT_FADE_IN_MS, easing: TEXT_FADE_IN });
      timers.current.push(
        setTimeout(() => {
          textOpacity.value = withTiming(0, { duration: TEXT_FADE_OUT_MS, easing: TEXT_FADE_OUT });
          textTranslateY.value = withTiming(6, { duration: TEXT_FADE_OUT_MS, easing: TEXT_FADE_OUT });
        }, TEXT_HOLD_MS),
      );
      /* eslint-enable react-hooks/immutability */
      lottie.current?.play(0, PEEK_END);
    } else {
      // finished ducking — dwell in the box with a paced blink cadence
      startPeekHold();
    }
  }, [textOpacity, textTranslateY, startPeekHold]);

  const onAnimationFinish = useCallback(
    (cancelled?: boolean) => {
      if (cancelled) return;
      if (inPeekHold.current) {
        queuePeekBlink(BLINK_GAP_MS);
        return;
      }
      nextSegment();
    },
    [nextSegment, queuePeekBlink],
  );

  useEffect(() => {
    // Begin on the natural first frame (up) and duck down — no snap on mount.
    rising.current = false;
    lottie.current?.play(0, PEEK_END);
    return () => {
      timers.current.forEach(clearTimeout);
      clearBlinkTimer();
      cancelAnimation(textOpacity);
      cancelAnimation(textTranslateY);
      cancelAnimation(bob);
    };
  }, [bob, clearBlinkTimer, textOpacity, textTranslateY]);

  const peekTextStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));
  const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));

  return (
    <View style={{ alignItems: 'center', paddingVertical: 8 }}>
      <View style={{ width: CAT_SIZE, height: CAT_SIZE, alignItems: 'center', justifyContent: 'center' }}>
        {/* Soft ground shadow under the box so the cat isn't floating.
            ponytail: crisp-ish ellipse (no blur lib); nudge bottom/opacity to taste. */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: '12%',
            width: '42%',
            height: 20,
            borderRadius: 999,
            backgroundColor: 'rgba(61,34,55,0.16)',
            shadowColor: colors.ink,
            shadowOpacity: 0.2,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 3 },
          }}
        />
        <Animated.View style={bobStyle}>
          <LottieView
            ref={lottie}
            source={CAT_NOTHING}
            autoPlay={false}
            loop={false}
            speed={lottieSpeed}
            resizeMode="contain"
            onAnimationFinish={onAnimationFinish}
            style={{ width: CAT_SIZE, height: CAT_SIZE }}
          />
        </Animated.View>
        <Animated.Text
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 18,
              left: 12,
              right: 12,
              fontFamily: fonts.sansBold,
              fontSize: TEXT_FONT_SIZE,
              lineHeight: TEXT_FONT_SIZE * 1.35,
              color: colors.ink,
              textAlign: 'center',
            },
            peekTextStyle,
          ]}
        >
          {t('settings.noReminders')}
        </Animated.Text>
      </View>
    </View>
  );
}

export function RemindersList({ reminders }: { reminders: Reminder[] }) {
  const active = useContext(PageActiveContext);
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{t('settings.upcoming')}</Text>
      <View style={{ gap: 10, marginTop: 12 }}>
        {reminders.length === 0 ? (
          // Every pager page stays mounted, so the looping Lottie + withRepeat
          // bob would burn CPU forever behind other tabs. Mount the cat only
          // while this page is focused; a spacer holds the layout meanwhile.
          active ? (
            <RemindersEmptyState />
          ) : (
            <View style={{ height: CAT_SIZE + 16 }} />
          )
        ) : (
          reminders.map((r) => {
            const Icon = ReminderIconMap[r.icon] ?? ReminderIconMap.calendar;
            return (
              <GlassCard key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 13 }}>
                <IconChip size={40} rounded={12}>
                  <Icon size={19} color={colors.goldDeep} strokeWidth={1.6} />
                </IconChip>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{r.title}</Text>
                  {r.subtitle ? (
                    <Text
                      style={{
                        fontFamily: fonts.sans,
                        fontSize: 10.5,
                        color: colors.muted,
                        marginTop: 2,
                      }}
                    >
                      {r.subtitle}
                    </Text>
                  ) : null}
                </View>
                <Badge label={dueLabel(r.due_at)} />
              </GlassCard>
            );
          })
        )}
      </View>

      {reminders.length > 0 ? (
        <Card
          style={{
            marginTop: 16,
            backgroundColor: colors.promoBg,
            borderColor: colors.borderSoft,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: colors.promoInk }}>
              {t('settings.promoTitle')}
            </Text>
            <Text
              style={{
                fontFamily: fonts.sans,
                fontSize: 11,
                color: colors.muted,
                marginTop: 3,
                lineHeight: 16,
              }}
            >
              {t('settings.promoBody')}
            </Text>
          </View>
          <Paw size={34} color={colors.sand} />
        </Card>
      ) : null}
    </View>
  );
}

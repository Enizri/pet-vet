import LottieView from 'lottie-react-native';
import { useCallback, useEffect, useRef } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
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
import type { Reminder } from '@/lib/types';

// Creator export includes a Cal Sans text layer RN can't resolve; bundled JSON
// keeps only the cat precomp (see assets/animations/cat-nothing-to-see.json).
const CAT_NOTHING = require('../../../assets/animations/cat-nothing-to-see.json');

const CAT_FR = 29.9700012207031;
const CAT_SPEED = 1;
const CAT_SIZE = 380;

// Frame map of cat-nothing-to-see.json:
//   0 ≡ 89 -> fully UP (looks around; eyes dart + tail sway across ~0–18)
//   ~40–75 -> ducked in the box, eyes peeking — but EVERY layer is frozen here.
// So instead of a plain loop (which sits static ~1.2s each cycle) we drive two
// segments and JUMP across the dead plateau (50→72 are pixel-identical), so the
// cat is always moving and the peek stays brief.
const CAT_UP = 89; // top of the pop (== frame 0)
const PEEK_END = 50; // ducked, tail settled — end of the down segment
const RISE_START = 72; // ducked, tail settled — start of the pop (skips 50→72)
const PEEK_HOLD_MS = 2000; // dwell parked on the ducked/peeking frame before popping up

// Peeking eyes (frozen frame 50) as a fraction of the 512 canvas — used to drop
// box-colored lids over them so the cat blinks while it sits in the box.
const EYE_CY = 0.648;
const EYE_H = 0.094;
const EYE_W = 0.125;
const EYE_CX = [0.436, 0.553];
const BOX_FRONT = '#41200A'; // box front face color the eyes sit on

function catFrameMs(frame: number) {
  return (frame / CAT_FR / CAT_SPEED) * 1000;
}

function RemindersEmptyState() {
  const lottie = useRef<LottieView>(null);
  const textOpacity = useSharedValue(0);
  const bob = useSharedValue(0); // gentle breathing while parked in the box
  const blink = useSharedValue(0); // eyelid opacity while parked in the box
  const rising = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Alternate pop-up <-> duck-down forever, re-driven on each finish so it never
  // freezes and never drifts. The down segment ends at PEEK_END; the next pop
  // starts at RISE_START, skipping the frozen middle plateau.
  const nextSegment = useCallback(() => {
    if (rising.current) {
      // reached the top — flash the caption, then duck back down
      rising.current = false;
      // eslint-disable-next-line react-hooks/immutability -- reanimated shared values mutate by design
      textOpacity.value = withTiming(1, { duration: 160 });
      timers.current.push(
        setTimeout(() => {
          textOpacity.value = withTiming(0, { duration: 220 });
        }, catFrameMs(20)),
      );
      lottie.current?.play(0, PEEK_END);
    } else {
      // dwell in the box (eyes peeking) a beat — the plateau is a frozen frame,
      // so fake life with a slow breathing bob until it pops up.
      rising.current = true;
      // eslint-disable-next-line react-hooks/immutability -- reanimated shared values mutate by design
      bob.value = withRepeat(withTiming(-3, { duration: 1000, easing: Easing.inOut(Easing.ease) }), -1, true);
      // blink: eyes open ~800ms, snap shut, open — repeat while parked
      // eslint-disable-next-line react-hooks/immutability -- reanimated shared values mutate by design
      blink.value = withRepeat(
        withSequence(
          withTiming(0, { duration: 800 }),
          withTiming(1, { duration: 70 }),
          withTiming(0, { duration: 110 }),
        ),
        -1,
      );
      timers.current.push(
        setTimeout(() => {
          cancelAnimation(bob);
          cancelAnimation(blink);
          bob.value = withTiming(0, { duration: 180 });
          blink.value = 0;
          lottie.current?.play(RISE_START, CAT_UP);
        }, PEEK_HOLD_MS),
      );
    }
  }, [textOpacity, bob, blink]);

  useEffect(() => {
    // Begin on the natural first frame (up) and duck down — no snap on mount.
    rising.current = false;
    lottie.current?.play(0, PEEK_END);
    return () => {
      timers.current.forEach(clearTimeout);
      cancelAnimation(textOpacity);
      cancelAnimation(bob);
      cancelAnimation(blink);
    };
  }, [bob, blink, textOpacity]);

  const peekTextStyle = useAnimatedStyle(() => ({ opacity: textOpacity.value }));
  const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));
  // Eyelid slides down from the eye's top edge: height 0 (open) -> full (shut).
  const blinkStyle = useAnimatedStyle(() => ({ height: blink.value * EYE_H * CAT_SIZE }));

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
            backgroundColor: 'rgba(43,45,38,0.16)',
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
            speed={CAT_SPEED}
            resizeMode="contain"
            onAnimationFinish={(cancelled) => {
              if (!cancelled) nextSegment();
            }}
            style={{ width: CAT_SIZE, height: CAT_SIZE }}
          />
          {/* Box-colored eyelids that slide down over the peeking eyes = blink. */}
          {EYE_CX.map((cx) => (
            <Animated.View
              key={cx}
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  left: (cx - EYE_W / 2) * CAT_SIZE,
                  top: (EYE_CY - EYE_H / 2) * CAT_SIZE,
                  width: EYE_W * CAT_SIZE,
                  overflow: 'hidden',
                  borderBottomLeftRadius: 8,
                  borderBottomRightRadius: 8,
                  backgroundColor: BOX_FRONT,
                },
                blinkStyle,
              ]}
            />
          ))}
        </Animated.View>
        <Animated.Text
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 24,
              left: 16,
              right: 16,
              fontFamily: fonts.sansBold,
              fontSize: 16,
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
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{t('settings.upcoming')}</Text>
      <View style={{ gap: 10, marginTop: 12 }}>
        {reminders.length === 0 ? (
          <RemindersEmptyState />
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

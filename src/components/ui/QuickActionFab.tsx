import { type ComponentType, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/lib/i18n';
import { Plus } from '@/lib/icons';
import type { IconProps } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';

// Quick-action button: an extended pill at rest that folds into a circular plus
// once the page scrolls, and opens into a stack of labelled actions that cascade
// up out of it over a dimmed page.
//
// Same fold vocabulary as the tab dial (TabBarVisibility): one shared value,
// 0 = extended, 1 = folded. The fold is a width morph on a single button —
// crossfading two shapes reads as one button being swapped for another, which
// is the thing to avoid; growing and retracting one edge reads as the same
// button changing size.

export type QuickAction = {
  key: string;
  Icon: ComponentType<IconProps>;
  label: string;
  onPress: () => void;
};

// Bottom padding a scroll view needs so its last row clears the resting button.
// Same idiom as useTabBarSpace.
export function useQuickActionSpace() {
  const insets = useSafeAreaInsets();
  return insets.bottom + BOTTOM_LIFT + FAB + 16;
}

const FAB = 56; // circular diameter
const PLUS = 26; // plus glyph — its inset is what keeps it still while the width moves
const ROW_GAP = 12;
const ROW_H = 46;
// Clear air between the button and the lowest action, so the stack reads as its
// own group rather than a tail growing off the button.
const STACK_LIFT = 22;
// Floats above the home indicator; the screens hosting this only inset the top.
const BOTTOM_LIFT = 28;
const EASE = { duration: 320, easing: Easing.out(Easing.cubic) };
// Each row starts this much later than the one below it, as a fraction of the
// open progress — the cascade, driven off one value instead of n timings.
const STAGGER = 0.13;
const ROW_SPAN = 0.55; // how much of the progress a single row's move takes

export function QuickActionFab({
  label,
  actions,
  collapsed,
  lift = 0,
}: {
  label: string;
  actions: QuickAction[];
  // 0 = extended pill, 1 = folded to the circle. Owned by the screen so its
  // scroll handler can drive it; omit for a pill that never folds.
  collapsed?: SharedValue<number>;
  // Extra clearance for chrome under the page the host owns — a tab bar.
  lift?: number;
}) {
  const insets = useSafeAreaInsets();
  const open = useSharedValue(0);
  // Mirrored to JS for pointerEvents and for mounting the scrim — neither is
  // animatable, so they need a render, not a worklet.
  const [isOpen, setIsOpen] = useState(false);
  // The pill's natural width, measured once. Until it's known the button lays
  // itself out normally, so there's no jump on first paint.
  const [naturalW, setNaturalW] = useState(0);

  function toggle() {
    const next = isOpen ? 0 : 1;
    setIsOpen(!isOpen);
    open.value = withTiming(next, EASE);
  }

  function run(action: QuickAction) {
    setIsOpen(false);
    open.value = withTiming(0, EASE);
    action.onPress();
  }

  // How circular the button is: the scroll fold, or fully so while open — the
  // plus becomes the close affordance whatever the scroll position says.
  const widthFx = useAnimatedStyle(() => {
    const c = Math.max(collapsed?.value ?? 0, open.value);
    return { width: interpolate(c, [0, 1], [naturalW, FAB], Extrapolation.CLAMP) };
  }, [naturalW]);
  // The label fades out over the first part of the retraction, so it's gone
  // before the edge reaches it rather than being sliced mid-word.
  const labelFx = useAnimatedStyle(() => {
    const c = Math.max(collapsed?.value ?? 0, open.value);
    return { opacity: interpolate(c, [0, 0.55], [1, 0], Extrapolation.CLAMP) };
  });
  const plusSpin = useAnimatedStyle(() => ({ transform: [{ rotate: `${open.value * 135}deg` }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: open.value * 0.42 }));

  return (
    <>
      {/* Dims the page behind the stack and closes on a tap anywhere. Mounted
          only while open so it never eats a touch at rest. */}
      {isOpen ? (
        <Pressable
          onPress={toggle}
          testID="fab-scrim"
          style={StyleSheet.absoluteFill}
          // Announced, not hidden: tapping out is the main way to dismiss, so a
          // screen reader needs it as a real target.
          accessibilityRole="button"
          accessibilityLabel={t('ui.closeQuickActions')}
        >
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, scrim]} />
        </Pressable>
      ) : null}

      {/* Anchored bottom-trailing; `end` and flex-end mirror themselves under
          RTL, and nothing here maps an index to an offset, so letting RN flip it
          is correct (unlike the pager's forced-LTR row). */}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', end: 16, bottom: insets.bottom + BOTTOM_LIFT + lift, alignItems: 'flex-end' }}
      >
        <View
          pointerEvents={isOpen ? 'box-none' : 'none'}
          style={{ alignItems: 'flex-end', gap: ROW_GAP, marginBottom: STACK_LIFT }}
        >
          {actions.map((action, i) => (
            <ActionRow
              key={action.key}
              action={action}
              // Bottom-most row leads the cascade.
              order={actions.length - 1 - i}
              open={open}
              // Rows stay mounted so they can animate out, so `disabled` — not
              // the wrapper's pointerEvents — is what stops a closed row firing.
              // It also keeps them off the screen reader's path while closed.
              enabled={isOpen}
              onPress={() => run(action)}
            />
          ))}
        </View>

        {/* One button that changes width — not two that swap. It's pinned to the
            trailing edge and clips, so shrinking retracts it toward the plus and
            growing unfurls it the other way (leftward in English, rightward in
            Hebrew). The plus never moves: it sits at a fixed trailing inset that
            happens to be its centre once the width is down to a circle. */}
        <Animated.View
          // First layout runs unconstrained so the natural pill width is known;
          // after that `widthFx` drives it and the content is pinned instead.
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width);
            if (!naturalW && w > FAB) setNaturalW(w);
          }}
          style={[
            fabBase,
            { height: FAB, borderRadius: FAB / 2, overflow: 'hidden' },
            // Static resting width first, then the animated one on top. Once
            // naturalW is known the Pressable is absolutely positioned, so this
            // view has nothing left to measure — without a plain width it lays
            // out 0 wide until Reanimated applies widthFx on the UI thread, and
            // the button pops in a beat after the screen it arrived with.
            naturalW ? { width: naturalW } : null,
            naturalW ? widthFx : null,
          ]}
        >
          <Pressable
            onPress={toggle}
            testID="fab-button"
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ expanded: isOpen }}
            style={[
              {
                height: FAB,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 10,
                paddingStart: 22,
                // Centres the plus once the width is FAB: (56 - 26) / 2.
                paddingEnd: (FAB - PLUS) / 2,
              },
              // Frozen at its measured width and pinned to the trailing edge, so
              // the shrinking container clips it rather than reflowing the text.
              naturalW ? { position: 'absolute', end: 0, width: naturalW } : null,
            ]}
          >
            <Animated.Text
              numberOfLines={1}
              style={[{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.cream }, labelFx]}
            >
              {label}
            </Animated.Text>
            <Animated.View style={plusSpin}>
              <Plus size={PLUS} color={colors.cream} strokeWidth={2.2} />
            </Animated.View>
          </Pressable>
        </Animated.View>
      </View>
    </>
  );
}

function ActionRow({
  action,
  order,
  open,
  enabled,
  onPress,
}: {
  action: QuickAction;
  order: number;
  open: SharedValue<number>;
  enabled: boolean;
  onPress: () => void;
}) {
  // The row's own 0→1 slice of the open progress, offset by its position in the
  // stack. Clamped, so early rows finish while later ones are still moving.
  const fx = useAnimatedStyle(() => {
    const from = order * STAGGER;
    const p = interpolate(open.value, [from, Math.min(1, from + ROW_SPAN)], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: p,
      // Rises into place and settles — a short travel, so the cascade reads as
      // the group unfolding rather than each pill flying in.
      transform: [{ translateY: (1 - p) * (ROW_H + ROW_GAP) }, { scale: 0.88 + 0.12 * p }],
    };
  });

  return (
    // Closed is the resting state, so it's the static style too — a row whose
    // only opacity comes from the worklet is briefly visible on mount, which is
    // the same frame the button is trying to arrive on.
    <Animated.View style={[{ opacity: 0 }, fx]}>
      <Pressable
        onPress={onPress}
        disabled={!enabled}
        accessibilityElementsHidden={!enabled}
        importantForAccessibility={enabled ? 'yes' : 'no-hide-descendants'}
        accessibilityRole="button"
        accessibilityLabel={action.label}
        // Label pill leads, icon sits nearest the button — RN mirrors the row
        // under RTL, which is the side the icon belongs on either way.
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: radius.pill,
            paddingVertical: 11,
            paddingHorizontal: 16,
            shadowColor: '#000',
            shadowOpacity: 0.16,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 3 },
            elevation: 4,
          }}
        >
          <Text style={{ fontFamily: fonts.sansMed, fontSize: 13, color: colors.ink }} numberOfLines={1}>
            {action.label}
          </Text>
        </View>
        <View
          style={[fabBase, { width: ROW_H, height: ROW_H, borderRadius: ROW_H / 2 }]}
          // The pill is the label for the pair; don't announce the icon twice.
          accessibilityElementsHidden
        >
          <action.Icon size={20} color={colors.cream} strokeWidth={1.8} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const fabBase = {
  // Same near-black as the bar button (Button / colors.cta), so the floating
  // control and the committed-action bar read as one family.
  backgroundColor: colors.cta,
  alignItems: 'center',
  justifyContent: 'center',
  shadowColor: '#000',
  shadowOpacity: 0.22,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 8,
} as const;

import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CLIENT_TABS_ORDERED, type Tab } from '@/components/ui/TabBar';
import { useTabBarCollapsed } from '@/components/ui/TabBarVisibility';
import { Minus } from '@/lib/icons';
import { colors, fonts, radius } from '@/lib/theme';

// Flat bottom bar: one icon + caption per tab on an opaque surface, focused tab
// in the accent and the rest muted. Scrolling down slides the whole bar off the bottom
// edge; scrolling up (or landing on a new page) slides it back — driven by the
// same `collapsed` shared value every scrollable screen feeds via
// applyHideOnScroll.
// Tapping is the only way between tabs — the page strip doesn't take a swipe.
// Forced LTR; RTL mirrors the *tab order* (CLIENT_TABS_ORDERED / VET_TABS_ORDERED),
// so bar index ↔ LTR page strip offset stay 1:1.
// Both roles render this bar; the caller passes its own already-ordered list.

const ICON = 24;
const DISC = 34; // filled action tab — pulled back into the ICON slot below
const PAD_TOP = 10;
const CAPTION = 14; // caption line box, keeps the row a fixed height
const HAIRLINE = 1; // borderTopWidth — counted so the slide clears it fully

export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return PAD_TOP + ICON + 4 + CAPTION + HAIRLINE + Math.max(insets.bottom, 10);
}

function TabButton({ tab, focused, onPress }: { tab: Tab; focused: boolean; onPress: () => void }) {
  // A filled tab reads as an action, not a place: while you're on it the plus
  // becomes a minus, so the same button closes what it opened.
  const filled = tab.emphasis === 'filled';
  const Icon = filled && focused ? Minus : tab.Icon;
  // Rausch on the tab you're on, gray on the rest — Airbnb's one brand accent.
  const color = focused ? colors.accent : colors.muted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={tab.label}
      onPress={onPress}
      // The filled disc overhangs its 24pt icon slot by 5pt top and bottom.
      hitSlop={filled ? 6 : undefined}
      style={{ flex: 1, alignItems: 'center', gap: 4 }}
    >
      {filled ? (
        // Negative margin keeps the taller disc inside the row's icon slot, so
        // useTabBarSpace() — and every screen's bottom padding — is unaffected.
        <View
          style={{
            width: DISC,
            height: DISC,
            borderRadius: radius.pill,
            marginVertical: -(DISC - ICON) / 2,
            backgroundColor: focused ? colors.accent : colors.cta,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={20} color={colors.cream} strokeWidth={2.2} />
        </View>
      ) : (
        <Icon size={ICON} color={color} strokeWidth={focused ? 2.2 : 1.7} />
      )}
      <Text
        numberOfLines={1}
        // 'Appointments' is ~64pt at 10px and the client column is width/5
        // (~70pt at 375, ~64 on a 320 phone) — shrink rather than clip on the
        // narrow ones. The vet's three columns are wider, so this never bites there.
        adjustsFontSizeToFit
        style={{
          fontFamily: focused ? fonts.sansBold : fonts.sansMed,
          fontSize: 10,
          lineHeight: CAPTION,
          color,
          textAlign: 'center',
          paddingHorizontal: 2,
        }}
      >
        {tab.label}
      </Text>
    </Pressable>
  );
}

export function PagerTabBar({
  selected,
  onTabPress,
  tabs = CLIENT_TABS_ORDERED,
}: {
  selected: number;
  onTabPress: (index: number) => void;
  tabs?: Tab[];
}) {
  const insets = useSafeAreaInsets();
  const barSpace = useTabBarSpace();
  const collapsed = useTabBarCollapsed();

  // Mirrored to JS: pointerEvents isn't animatable, so hiding the bar from
  // touches needs a render, not a worklet. Fires on the flip, not per frame.
  const [hidden, setHidden] = useState(false);
  useAnimatedReaction(
    () => (collapsed?.value ?? 0) > 0.5,
    (is, was) => {
      if (is !== was) runOnJS(setHidden)(is);
    },
    [collapsed],
  );

  // Slide off the bottom edge as it collapses. Overshoot past the shadow radius
  // — the shadow projects upward, so a translate of exactly the bar height
  // leaves a gray band on screen; the fade covers what's left of it.
  //
  // That fade used to run the whole travel (opacity = 1 - c), which is what made
  // hiding feel snappier than showing: at the halfway frame the bar was already
  // half transparent, so it read as gone well before it had moved. Held solid
  // through the travel, both directions read as the same slide.
  const slide = useAnimatedStyle(() => {
    const c = collapsed?.value ?? 0;
    return {
      transform: [{ translateY: (barSpace + 20) * c }],
      opacity: interpolate(c, [0.7, 1], [1, 0], Extrapolation.CLAMP),
    };
  });

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'auto'}
      style={[
        {
          flexDirection: 'row',
          direction: 'ltr', // physical LTR row — RTL mirrors the tab order
          paddingTop: PAD_TOP,
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: colors.card,
          borderTopWidth: HAIRLINE,
          borderTopColor: colors.border,
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -4 },
          elevation: 12,
        },
        slide,
      ]}
    >
      {tabs.map((tab, i) => (
        <TabButton key={tab.name} tab={tab} focused={i === selected} onPress={() => onTabPress(i)} />
      ))}
    </Animated.View>
  );
}

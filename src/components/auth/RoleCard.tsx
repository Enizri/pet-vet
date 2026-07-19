import { ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { colors, fonts, radius, sp } from '@/lib/theme';

// Left-to-right pill reveal (Jitter "Subscribe Field" reference), transform-only
// so it stays 60fps over the video: a pill-shaped mask clips a full-width pill
// sliding in via translateX — no width/layout animation, capsule caps stay
// round at every frame. Content fades in as the sweep passes.
const EXPAND_MS = 420;
const CONTENT_MS = 260;
const emphasized = Easing.bezier(0.05, 0.7, 0.1, 1);

// Role choice pill on the welcome screen — Granola-style solid white pill with
// an icon chip left and a centered label. Presentation only: picking a pill
// navigates to its screen; it never sets a role (see welcome.tsx).
export function RoleCard({
  icon,
  label,
  onPress,
  enterDelay = 0,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  enterDelay?: number;
}) {
  const [fullWidth, setFullWidth] = useState(0);
  const sweep = useSharedValue(0);
  const content = useSharedValue(0);

  function start(w: number) {
    if (fullWidth) return;
    setFullWidth(w);
    sweep.value = withDelay(enterDelay, withTiming(1, { duration: EXPAND_MS, easing: emphasized }));
    content.value = withDelay(
      enterDelay + EXPAND_MS * 0.55,
      withTiming(1, { duration: CONTENT_MS, easing: Easing.out(Easing.quad) }),
    );
  }

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: fullWidth ? interpolate(sweep.value, [0, 1], [-fullWidth, 0]) : -9999 }],
  }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: content.value }));
  // Shadow appears with the content — a single cheap opacity ramp, never per-frame layout.
  const shadowStyle = useAnimatedStyle(() => ({ shadowOpacity: content.value * 0.18 }));

  return (
    <Animated.View
      onLayout={(e) => start(e.nativeEvent.layout.width)}
      style={[
        {
          height: 54,
          borderRadius: radius.pill,
          overflow: 'hidden',
          shadowColor: '#000',
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
        },
        shadowStyle,
      ]}
    >
      <Animated.View style={slideStyle}>
        <Pressable
          onPress={onPress}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            width: fullWidth || undefined,
            height: 54,
            backgroundColor: colors.card,
            borderRadius: radius.pill,
            paddingHorizontal: sp(3),
            transform: [{ scale: pressed ? 0.97 : 1 }],
          })}
        >
          <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', flex: 1 }, contentStyle]}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: 'rgba(169,143,95,0.16)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {icon}
            </View>
            {/* marginRight offsets the chip so the label sits optically centered. */}
            <Text
              style={{
                flex: 1,
                textAlign: 'center',
                marginRight: 32,
                fontFamily: fonts.sansBold,
                fontSize: 15,
                color: colors.ink,
              }}
            >
              {label}
            </Text>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

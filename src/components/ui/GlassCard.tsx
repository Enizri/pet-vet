import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, useTheme } from '@/lib/theme';

// Drop-in frosted variant of Card. Uses native liquid glass on iOS 26+;
// falls back to a translucent cream surface everywhere else so Android/web
// still read as floating panels over ScreenBackground.
export function GlassCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { glass } = useTheme();
  const base: ViewStyle = {
    borderWidth: 1,
    borderColor: glass.border,
    borderRadius: radius.xxl,
    padding: 16,
    overflow: 'hidden',
  };

  if (isLiquidGlassAvailable()) {
    return (
      <GlassView glassEffectStyle="regular" tintColor={glass.tint} colorScheme="light" style={[base, style]}>
        {children}
      </GlassView>
    );
  }

  return <View style={[base, { backgroundColor: glass.fallbackBg }, style]}>{children}</View>;
}

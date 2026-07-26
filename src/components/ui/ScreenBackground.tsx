import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { I18nManager, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/lib/theme';

// Absolute-fill backdrop: a soft vertical wash (gradients.wash), plus two
// low-opacity corner glows when the theme opts in (ambientGlow). The client
// theme sets ambientGlow:false for a flat, neutral iOS look; vet keeps the glow.
// pointerEvents none so it never steals taps from ScrollView content.
// Sized from onLayout (not window dims) so the SVG never misaligns vs the fill
// and draws a horizontal seam under the status bar.
export function ScreenBackground() {
  const { colors, gradients, ambientGlow } = useTheme();
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== w || height !== h) setSize({ w: width, h: height });
  };

  const rtl = I18nManager.isRTL;
  // Gold glow sits top-trailing; forest glow bottom-leading. Mirror in RTL.
  const goldCx = rtl ? w * 0.18 : w * 0.82;
  const goldCy = h * 0.12;
  const forestCx = rtl ? w * 0.82 : w * 0.18;
  const forestCy = h * 0.78;
  const goldR = Math.max(w, h) * 0.45;
  const forestR = Math.max(w, h) * 0.5;

  return (
    // Only measured when the glow needs it: on the client theme the size is
    // never read, and the setState it caused was an extra render on every
    // screen's first commit — right where a screen transition can least afford
    // one.
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={ambientGlow !== false ? onLayout : undefined}>
      <LinearGradient
        colors={[...gradients.wash]}
        locations={[...gradients.washLocations]}
        style={StyleSheet.absoluteFill}
      />
      {ambientGlow !== false && w > 0 && h > 0 ? (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="glowGold" cx={goldCx} cy={goldCy} rx={goldR} ry={goldR} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={colors.gold} stopOpacity={0.14} />
              <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient
              id="glowForest"
              cx={forestCx}
              cy={forestCy}
              rx={forestR}
              ry={forestR}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor={colors.forest} stopOpacity={0.1} />
              <Stop offset="1" stopColor={colors.forest} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={w} height={h} fill="url(#glowGold)" />
          <Rect x={0} y={0} width={w} height={h} fill="url(#glowForest)" />
        </Svg>
      ) : null}
    </View>
  );
}

import { type ReactNode } from 'react';
import { I18nManager, Pressable, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from '@/lib/icons';
import { fonts, useTheme } from '@/lib/theme';

// RN flips `flexDirection: 'row'` under RTL, so a back arrow lands on the right
// — flip the glyph with it, or it points forward.
const Back = I18nManager.isRTL ? ChevronRight : ChevronLeft;

// A 34px round outlined icon button (header actions: bell, plus, …).
// `light` is the on-photo variant: white rim over a tinted disc, for headers
// floating on imagery rather than on the wash.
export function CircleButton({
  onPress,
  children,
  accessibilityLabel,
  light = false,
}: {
  onPress?: () => void;
  children: ReactNode;
  accessibilityLabel?: string;
  light?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: light ? 'rgba(255,255,255,0.5)' : colors.borderSoft,
        backgroundColor: light ? 'rgba(0,0,0,0.25)' : undefined,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </Pressable>
  );
}

// Header for pushed stack screens: back chevron, centered title, optional
// subtitle under it. The stack's own animation + full-width back swipe (see
// app/_layout.tsx) do the transition; this is just the visible way out.
export function StackHeader({
  title,
  subtitle,
  right,
  onBack,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onBack: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 }}>
      <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button">
        <Back size={24} color={colors.ink} strokeWidth={1.8} />
      </Pressable>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, marginTop: 1 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {/* Fixed width both sides so the title stays optically centered whether or
          not there's an action. */}
      <View style={{ width: 24, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

// Centered Cormorant title with optional left/right slots (kept equal width so
// the title stays centered). `eyebrow` is the small line above the title — who
// the screen is about ("For Bella") when that isn't obvious from the title.
export function ScreenHeader({
  title,
  eyebrow,
  left,
  right,
  light = false,
}: {
  title: string;
  eyebrow?: string;
  left?: ReactNode;
  right?: ReactNode;
  light?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 4,
        paddingBottom: 14,
      }}
    >
      <View style={{ width: 34, alignItems: 'flex-start' }}>{left}</View>
      <View style={{ flex: 1, alignItems: 'center' }}>
        {eyebrow ? (
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 11.5,
              letterSpacing: 0.4,
              color: light ? 'rgba(255,255,255,0.8)' : colors.muted,
              marginBottom: 1,
            }}
            numberOfLines={1}
          >
            {eyebrow}
          </Text>
        ) : null}
        {/* No numberOfLines: a long Hebrew title wrapped before this column
            existed, and should keep wrapping rather than start truncating. */}
        <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: light ? '#fff' : colors.ink }}>{title}</Text>
      </View>
      <View style={{ width: 34, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

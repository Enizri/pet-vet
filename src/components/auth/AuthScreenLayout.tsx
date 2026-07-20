import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Paw } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

// Shared shell for the login/signup screens: cream safe area, keyboard-aware
// scroll, and the centered Paw branding header. Sizes are props so each screen
// keeps its exact typographic scale.
export function AuthScreenLayout({
  title,
  subtitle,
  pawSize = 44,
  titleSize = 34,
  subtitleSize = 15,
  headerMarginBottom = 34,
  headerDivider = false,
  art,
  children,
}: {
  title: string;
  subtitle: string;
  pawSize?: number;
  titleSize?: number;
  subtitleSize?: number;
  headerMarginBottom?: number;
  headerDivider?: boolean;
  // Optional header artwork (e.g. a Lottie) shown instead of the Paw mark.
  art?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Warm wash: cream up top, sand toward the keyboard — Tiimo-style. */}
      <LinearGradient
        colors={[colors.bg, colors.promoBg, colors.borderSoft]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Pale sky fog at the very top, dissolving into the cream — the luxe
          "light room" read shared with the welcome and login screens. */}
      <LinearGradient
        colors={['#D9E7F0', '#E9F0F1', 'rgba(245,239,227,0)']}
        locations={[0, 0.5, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '42%' }}
      />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 26 }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={{ alignItems: 'center', marginBottom: headerMarginBottom }}>
              {art ?? <Paw size={pawSize} color={colors.gold} />}
              <Text
                style={{
                  fontFamily: fonts.serif,
                  fontSize: titleSize,
                  color: colors.ink,
                  marginTop: 13,
                }}
              >
                {title}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.serifItalic,
                  fontSize: subtitleSize,
                  color: colors.muted,
                  marginTop: 4,
                }}
              >
                {subtitle}
              </Text>
              {headerDivider ? (
                <View
                  style={{
                    height: 1,
                    alignSelf: 'stretch',
                    backgroundColor: colors.gold,
                    opacity: 0.5,
                    marginTop: 24,
                    marginHorizontal: 40,
                  }}
                />
              ) : null}
            </View>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

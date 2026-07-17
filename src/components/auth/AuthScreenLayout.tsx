import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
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
  children,
}: {
  title: string;
  subtitle: string;
  pawSize?: number;
  titleSize?: number;
  subtitleSize?: number;
  headerMarginBottom?: number;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 26 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Centered, max-width column so the form doesn't stretch on desktop web. */}
          <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
            <View style={{ alignItems: 'center', marginBottom: headerMarginBottom }}>
              <Paw size={pawSize} color={colors.gold} />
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
            </View>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

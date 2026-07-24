import { useRouter } from 'expo-router';
import { type ReactNode } from 'react';
import { Text, View } from 'react-native';
// GH ScrollView (not RN's): pushed screen under the root stack's full-width
// back swipe — a plain ScrollView loses every drag to the pan handler. See pet/[id].tsx.
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { ChevronLeft } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

// Shell for the booking wizard's pushed screens: back chevron, centered title,
// optional subtitle line, scrolling content. Tab screens use Screen instead —
// its bottom padding clears a tab bar these screens don't have.
export function BookScreen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}
        >
          <ScreenHeader
            title={title}
            left={
              <CircleButton onPress={() => router.back()}>
                <ChevronLeft size={17} color={colors.ink} strokeWidth={1.8} />
              </CircleButton>
            }
          />
          {subtitle ? (
            <Text
              style={{
                textAlign: 'center',
                fontFamily: fonts.sans,
                fontSize: 12.5,
                color: colors.muted,
                marginTop: -8,
                marginBottom: 10,
              }}
            >
              {subtitle}
            </Text>
          ) : null}
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

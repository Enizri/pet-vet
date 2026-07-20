import { useRouter } from 'expo-router';
import { type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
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

import { type ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CONTENT_MAX_WIDTH, useResponsive } from '@/lib/responsive';
import { colors } from '@/lib/theme';

// Standard cream screen. On phones it scrolls with bottom padding that clears the
// tab bar. On desktop web it centers content in a readable max-width column (the
// sidebar is a sibling in the root layout, so no left offset is needed here).
export function Screen({
  children,
  contentStyle,
  refreshControl,
  scrollEnabled = true,
}: {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<any>;
  scrollEnabled?: boolean;
}) {
  const { isDesktop } = useResponsive();

  const containerStyle: ViewStyle = isDesktop
    ? { paddingHorizontal: 40, paddingTop: 28, paddingBottom: 56 }
    : { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120 };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          scrollEnabled={scrollEnabled}
          contentContainerStyle={[containerStyle, contentStyle]}
        >
          {isDesktop ? (
            <View style={{ width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' }}>{children}</View>
          ) : (
            children
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

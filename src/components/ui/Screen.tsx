import { type ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';

// Standard cream screen with a top safe-area inset and bottom padding that
// clears the custom tab bar. Most tab screens scroll.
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
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          scrollEnabled={scrollEnabled}
          contentContainerStyle={[
            { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 120 },
            contentStyle,
          ]}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

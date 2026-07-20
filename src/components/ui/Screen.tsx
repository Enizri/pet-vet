import { type ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTabBarSpace } from '@/components/ui/PagerTabBar';
import { colors } from '@/lib/theme';

// Standard cream screen with a top safe-area inset and bottom padding that
// clears the custom tab bar. Most tab screens scroll.
export function Screen({
  children,
  contentStyle,
  refreshControl,
  scrollEnabled = true,
  edges = ['top'],
}: {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<any>;
  scrollEnabled?: boolean;
  edges?: Edge[]; // pass [] for full-bleed content under the status bar
}) {
  const tabBarSpace = useTabBarSpace();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          scrollEnabled={scrollEnabled}
          contentContainerStyle={[
            { paddingHorizontal: 20, paddingTop: 8, paddingBottom: tabBarSpace + 16 },
            contentStyle,
          ]}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

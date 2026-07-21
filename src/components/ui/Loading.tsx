import LottieView from 'lottie-react-native';
import { useContext, useEffect } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/lib/theme';
import { PageActiveContext, TabBarLoadingContext } from '@/lib/useLoad';

// Branded transition loader: the same white paw as the welcome screen, looping
// until the next screen mounts. Forest bg so the white paw reads.
export function Loading() {
  const { colors } = useTheme();
  // While this loader is the pager's visible page, ask the pager to hide the
  // tab bar so the dial buttons don't float over the spinner.
  const active = useContext(PageActiveContext);
  const report = useContext(TabBarLoadingContext);
  useEffect(() => {
    if (!active) return;
    report(1);
    return () => report(-1);
  }, [active, report]);
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.forest,
      }}
    >
      <LottieView
        source={require('../../../assets/animations/paw-loader-white.json')}
        autoPlay
        loop
        style={{ width: 140, height: 140 }}
      />
    </View>
  );
}

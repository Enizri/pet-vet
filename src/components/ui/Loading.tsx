import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { useContext, useEffect } from 'react';
import { PageActiveContext, TabBarLoadingContext } from '@/lib/useLoad';

// Branded transition loader: the same white paw as the welcome screen, looping
// until the next screen mounts, on a charcoal gradient so the white paw reads.
export function Loading() {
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
    <LinearGradient
      colors={['#3A3A3A', '#242424', '#161616']}
      locations={[0, 0.55, 1]}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
    >
      <LottieView
        source={require('../../../assets/animations/paw-loader-white.json')}
        autoPlay
        loop
        style={{ width: 210, height: 210 }}
      />
    </LinearGradient>
  );
}

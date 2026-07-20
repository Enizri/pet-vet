import LottieView from 'lottie-react-native';
import { View } from 'react-native';
import { colors } from '@/lib/theme';

// Branded transition loader: the same white paw as the welcome screen, looping
// until the next screen mounts. Forest bg so the white paw reads.
export function Loading() {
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

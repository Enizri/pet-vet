import { View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { petModelUrl } from '../lib/petModels';
import { colors } from '../lib/theme';

// Interactive 3D pet for the home hero (ticket 016). Google <model-viewer> in a
// WebView: press-drag orbits 360° with inertia; zoom stays disabled so pinch
// doesn't fight the page. Offline/CDN failure degrades to a plain card-colored
// area — the RN overlay (name, VIEW PROFILE) is drawn by the caller.
function html(modelUrl: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<script type="module" src="https://unpkg.com/@google/model-viewer@4.1.0/dist/model-viewer.min.js"></script>
<style>
  html, body { margin: 0; height: 100%; background: ${colors.cardAlt}; overflow: hidden; }
  model-viewer { width: 100%; height: 100%; --poster-color: ${colors.cardAlt}; }
</style>
</head>
<body>
<model-viewer
  src="${modelUrl}"
  camera-controls
  disable-zoom
  disable-pan
  interaction-prompt="none"
  shadow-intensity="0.6"
  camera-orbit="35deg 80deg auto"
  touch-action="none">
</model-viewer>
</body>
</html>`;
}

export function PetModel3D({ species, style }: { species: string; style?: StyleProp<ViewStyle> }) {
  const modelUrl = petModelUrl[species];
  if (!modelUrl) return null;
  return (
    <View style={[{ backgroundColor: colors.cardAlt }, style]}>
      <WebView
        source={{ html: html(modelUrl) }}
        originWhitelist={['*']}
        scrollEnabled={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures={false}
        style={{ backgroundColor: colors.cardAlt }}
      />
    </View>
  );
}

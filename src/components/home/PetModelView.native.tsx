import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { t } from '@/lib/i18n';
import { dogModelHtml, handleModelMessage, type ModelViewProps } from '@/lib/petModels';
import { colors } from '@/lib/theme';

// Native: model-viewer inside a WebView. This is the viewer the old hero used.
export function PetModelView({ mood, top, onTouchLock, onShowPhoto }: ModelViewProps) {
  const html = dogModelHtml(top, t('home.showPhoto'), t(mood === 'sad' ? 'home.moodSad' : 'home.moodHappy'));

  function onMessage(event: WebViewMessageEvent) {
    handleModelMessage(event.nativeEvent.data, onTouchLock, onShowPhoto);
  }

  return (
    <WebView
      key={mood}
      originWhitelist={['*']}
      source={{ html }}
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.cardAlt }]}
      scrollEnabled={false}
      bounces={false}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      setSupportMultipleWindows={false}
      androidLayerType="hardware"
      onMessage={onMessage}
    />
  );
}

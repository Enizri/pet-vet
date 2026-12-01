import { useEffect, type ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '@/lib/i18n';
import { dogModelHtml, handleModelMessage, type ModelViewProps } from '@/lib/petModels';
import { colors } from '@/lib/theme';

// Web has no react-native-webview. The same model-viewer page runs in an iframe.
const Frame = 'iframe' as unknown as ComponentType<{
  title: string;
  srcDoc: string;
  style: { border: string; width: string; height: string; backgroundColor: string };
}>;

export function PetModelView({ mood, top, onTouchLock, onShowPhoto }: ModelViewProps) {
  const html = dogModelHtml(top, t('home.showPhoto'), t(mood === 'sad' ? 'home.moodSad' : 'home.moodHappy'));

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (typeof event.data !== 'string') return;
      handleModelMessage(event.data, onTouchLock, onShowPhoto);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onShowPhoto, onTouchLock]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Frame
        key={mood}
        title={t('home.show3d')}
        srcDoc={html}
        style={{ border: 'none', width: '100%', height: '100%', backgroundColor: colors.cardAlt }}
      />
    </View>
  );
}

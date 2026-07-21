import { Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { t } from '@/lib/i18n';
import { fonts, sp, useTheme } from '@/lib/theme';

// Full-screen error state with retry — shown when a load fails and there is
// no stale data to fall back on.
export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
        padding: sp(8),
      }}
    >
      <ScreenBackground />
      <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }}>{t('ui.errorTitle')}</Text>
      <Text
        style={{
          fontFamily: fonts.sans,
          fontSize: 12.5,
          color: colors.muted,
          textAlign: 'center',
          marginTop: sp(2),
          lineHeight: 18,
        }}
      >
        {message}
      </Text>
      <Button label={t('ui.tryAgain')} onPress={onRetry} style={{ marginTop: sp(5), alignSelf: 'stretch' }} />
    </View>
  );
}

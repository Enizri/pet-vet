import { Text, View } from 'react-native';
import { colors, fonts, sp } from '@/lib/theme';
import { Button } from '@/components/ui/Button';

// Full-screen error state with retry — shown when a load fails and there is
// no stale data to fall back on.
export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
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
      <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }}>
        Something went wrong
      </Text>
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
      <Button
        label="Try again"
        onPress={onRetry}
        style={{ marginTop: sp(5), alignSelf: 'stretch' }}
      />
    </View>
  );
}

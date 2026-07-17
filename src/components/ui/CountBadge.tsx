import { Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

// Small unread-count circle. Renders nothing when count is 0.
export function CountBadge({ count, size = 18 }: { count: number; size?: number }) {
  if (count <= 0) return null;
  const label = count > 9 ? '9+' : String(count);
  return (
    <View
      style={{
        minWidth: size,
        height: size,
        borderRadius: size / 2,
        paddingHorizontal: 5,
        backgroundColor: colors.danger,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontFamily: fonts.sansBold, fontSize: size * 0.55, color: colors.cream }}>{label}</Text>
    </View>
  );
}

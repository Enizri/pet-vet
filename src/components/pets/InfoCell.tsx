import { type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Skeleton } from '@/components/ui/Skeleton';
import { colors, fonts } from '@/lib/theme';

// `value` undefined means still loading — a cell whose value is genuinely empty
// passes the em dash, same as before.
export function InfoCell({ icon, label, value }: { icon: ReactNode; label: string; value?: string }) {
  return (
    <View style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 9, paddingRight: 8 }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.muted2 }}>{label}</Text>
        {value === undefined ? (
          <View style={{ marginTop: 3 }}>
            <Skeleton width={64} height={10} />
          </View>
        ) : (
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.ink }} numberOfLines={1}>
            {value}
          </Text>
        )}
      </View>
    </View>
  );
}

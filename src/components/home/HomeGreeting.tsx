import { Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { greeting } from '@/lib/format';
import { colors, fonts } from '@/lib/theme';

export function HomeGreeting({
  firstName,
  petName,
  avatarUrl,
}: {
  firstName: string;
  petName?: string | null;
  avatarUrl?: string | null;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginTop: 6,
      }}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 28, lineHeight: 31, color: colors.ink }}>
          {greeting()},{'\n'}
          {firstName}
          {petName ? ` & ${petName}` : ''}
        </Text>
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 12.5,
            color: colors.muted,
            marginTop: 9,
            lineHeight: 18,
          }}
        >
          We&apos;re here for every step of your pet&apos;s wellness.
        </Text>
      </View>
      <Avatar uri={avatarUrl} name={firstName} size={46} />
    </View>
  );
}

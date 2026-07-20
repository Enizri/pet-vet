import { Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { t } from '@/lib/i18n';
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
  const hour = new Date().getHours();
  const greetingText =
    hour < 12 ? t('home.greetingMorning') : hour < 18 ? t('home.greetingAfternoon') : t('home.greetingEvening');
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
          {greetingText},{'\n'}
          {petName ? t('home.nameAndPet', { name: firstName, pet: petName }) : firstName}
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
          {t('home.greetingSubtitle')}
        </Text>
      </View>
      <Avatar uri={avatarUrl} name={firstName} size={46} />
    </View>
  );
}

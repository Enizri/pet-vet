import { Text, View } from 'react-native';
import { IconChip } from '@/components/ui/IconChip';
import { t } from '@/lib/i18n';
import { Paw } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

export function ChatHeader() {
  return (
    <View
      style={{
        paddingHorizontal: 18,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderAlt,
      }}
    >
      <Text
        style={{
          fontFamily: fonts.serif,
          fontSize: 20,
          color: colors.ink,
          textAlign: 'center',
          paddingTop: 4,
        }}
      >
        {t('chat.title')}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 }}>
        <IconChip size={46} rounded={23} bg={colors.cardAlt}>
          <Paw size={22} color={colors.gold} />
        </IconChip>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink }}>{t('chat.vetName')}</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, marginTop: 1 }}>
            {t('chat.careTeamSubtitle')}
          </Text>
        </View>
      </View>
    </View>
  );
}

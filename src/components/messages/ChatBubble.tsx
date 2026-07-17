import { Text, View } from 'react-native';
import { IconChip } from '@/components/ui/IconChip';
import { formatChatTime } from '@/lib/format';
import { Paw } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Message } from '@/lib/types';

// `mine` is decided by the viewer's role (client vs vet), not the sender string,
// so the same thread renders correctly on both sides.
export function ChatBubble({ message, mine }: { message: Message; mine: boolean }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: mine ? 'flex-end' : 'flex-start',
        alignItems: 'flex-end',
        gap: 8,
      }}
    >
      {!mine ? (
        <IconChip size={28} rounded={14} bg={colors.cardAlt}>
          <Paw size={14} color={colors.gold} />
        </IconChip>
      ) : null}
      <View style={{ maxWidth: '76%' }}>
        <View
          style={{
            backgroundColor: mine ? colors.forest : colors.card,
            borderWidth: mine ? 0 : 1,
            borderColor: colors.border,
            borderRadius: 18,
            borderBottomRightRadius: mine ? 5 : 18,
            borderBottomLeftRadius: mine ? 18 : 5,
            paddingHorizontal: 14,
            paddingVertical: 10,
          }}
        >
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 14,
              lineHeight: 19,
              color: mine ? colors.cream : colors.ink,
            }}
          >
            {message.body}
          </Text>
        </View>
        <Text
          style={{
            fontFamily: fonts.sans,
            fontSize: 9.5,
            color: colors.muted2,
            marginTop: 3,
            textAlign: mine ? 'right' : 'left',
            paddingHorizontal: 4,
          }}
        >
          {formatChatTime(message.created_at)}
        </Text>
      </View>
    </View>
  );
}

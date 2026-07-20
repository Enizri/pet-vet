import { Pressable, TextInput, View } from 'react-native';
import { t } from '@/lib/i18n';
import { Send } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

export function ChatComposer({
  draft,
  onChangeDraft,
  onSend,
}: {
  draft: string;
  onChangeDraft: (text: string) => void;
  onSend: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 10,
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 12,
        borderTopWidth: 1,
        borderTopColor: colors.borderAlt,
        backgroundColor: 'transparent',
      }}
    >
      <TextInput
        value={draft}
        onChangeText={onChangeDraft}
        placeholder={t('chat.composerPlaceholder')}
        placeholderTextColor={colors.placeholder}
        multiline
        style={{
          flex: 1,
          maxHeight: 110,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 22,
          paddingHorizontal: 16,
          paddingTop: 11,
          paddingBottom: 11,
          fontFamily: fonts.sans,
          fontSize: 14.5,
          color: colors.ink,
        }}
      />
      <Pressable
        onPress={onSend}
        disabled={!draft.trim()}
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: colors.forest,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: draft.trim() ? 1 : 0.5,
        }}
      >
        <Send size={20} color={colors.cream} strokeWidth={1.8} />
      </Pressable>
    </View>
  );
}

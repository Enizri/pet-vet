import { useRef } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { useTabBarSpace } from '@/components/ui/PagerTabBar';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { useSharedScreenBackground } from '@/components/ui/SharedScreenBackground';
import { ChatBubble } from '@/components/messages/ChatBubble';
import { ChatComposer } from '@/components/messages/ChatComposer';
import { ChatHeader } from '@/components/messages/ChatHeader';
import { useChat } from '@/hooks/useChat';
import { t } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';

export default function Messages() {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const scrollRef = useRef<ScrollView>(null);
  const sharedBg = useSharedScreenBackground();

  const scrollToEnd = () => requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  const { messages, draft, setDraft, send, loading, error, reload, refresh, refreshing } = useChat(scrollToEnd);

  if (loading && !messages.length) return <Loading />;
  if (error && !messages.length) return <ErrorView message={error} onRetry={reload} />;

  return (
    // paddingBottom keeps the composer above the overlaid glass tab bar
    <View style={{ flex: 1, backgroundColor: sharedBg ? 'transparent' : colors.bg, paddingBottom: tabBarSpace }}>
      {sharedBg ? null : <ScreenBackground />}
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ChatHeader />

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={insets.bottom + 60}
        >
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 18, gap: 12 }}
            onContentSizeChange={scrollToEnd}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
          >
            {messages.length === 0 ? (
              <Text
                style={{
                  fontFamily: fonts.sans,
                  fontSize: 12.5,
                  color: colors.muted,
                  textAlign: 'center',
                  marginTop: 20,
                }}
              >
                {t('chat.emptyState')}
              </Text>
            ) : (
              messages.map((m) => <ChatBubble key={m.id} message={m} />)
            )}
          </ScrollView>

          <ChatComposer draft={draft} onChangeDraft={setDraft} onSend={send} />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

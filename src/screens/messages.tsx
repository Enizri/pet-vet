import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonScreen } from '@/components/ui/Skeleton';
import { useTabBarSpace } from '@/components/ui/PagerTabBar';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { useSharedScreenBackground } from '@/components/ui/SharedScreenBackground';
import { applyHideOnScroll, useTabBarAutoHide } from '@/components/ui/TabBarVisibility';
import { ChatBubble } from '@/components/messages/ChatBubble';
import { ChatComposer } from '@/components/messages/ChatComposer';
import { ChatHeader } from '@/components/messages/ChatHeader';
import { useChat } from '@/hooks/useChat';
import { t } from '@/lib/i18n';
import { colors, fonts } from '@/lib/theme';

export default function Messages() {
  const tabBarSpace = useTabBarSpace();
  const scrollRef = useRef<ScrollView>(null);
  const sharedBg = useSharedScreenBackground();
  const autoHide = useTabBarAutoHide();
  const scrollHandler = useAnimatedScrollHandler({ onScroll: (e) => applyHideOnScroll(autoHide, e.contentOffset.y) }, [
    autoHide,
  ]);

  const scrollToEnd = () => requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  const { messages, draft, setDraft, send, loading, error, reload, refresh, refreshing } = useChat(scrollToEnd);

  // Android edge-to-edge never resizes the window, so the keyboard overlays the
  // UI; KeyboardAvoidingView 'padding' handles it on both platforms — but only
  // if the composer hugs the window bottom while typing. So the tab-bar
  // clearance (the dial is behind the keyboard anyway) drops while it's open.
  const [kbOpen, setKbOpen] = useState(false);
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, () => {
      setKbOpen(true);
      scrollToEnd();
    });
    const hide = Keyboard.addListener(hideEvt, () => setKbOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Title, then the message bubbles.
  if (loading && !messages.length) return <SkeletonScreen shapes={[40, 64, 88, 64, 88]} />;
  if (error && !messages.length) return <ErrorView message={error} onRetry={reload} />;

  return (
    // paddingBottom keeps the composer above the overlaid glass tab bar
    <View
      style={{
        flex: 1,
        backgroundColor: sharedBg ? 'transparent' : colors.bg,
        paddingBottom: kbOpen ? 0 : tabBarSpace,
      }}
    >
      {sharedBg ? null : <ScreenBackground />}
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ChatHeader />

        {/* offset 0: with the tab-bar padding dropped while typing, this view's
            bottom is the window bottom, so the keyboard overlap is exact. */}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
          <Animated.ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 18, gap: 12 }}
            onContentSizeChange={scrollToEnd}
            onScroll={scrollHandler}
            scrollEventThrottle={16}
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
          </Animated.ScrollView>

          <ChatComposer draft={draft} onChangeDraft={setDraft} onSend={send} />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

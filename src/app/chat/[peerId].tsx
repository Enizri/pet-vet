import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/ui/Avatar';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { ChatBubble } from '@/components/messages/ChatBubble';
import { ChatComposer } from '@/components/messages/ChatComposer';
import { useThread } from '@/hooks/useThread';
import { markThreadRead } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ChevronLeft } from '@/lib/icons';
import { useResponsive } from '@/lib/responsive';
import { colors, fonts } from '@/lib/theme';
import { useUnread } from '@/lib/unread';

// Shared chat used by both roles. `peerId` is the OTHER participant; the current
// user's role decides which side of the (owner, vet) thread they are.
export default function Chat() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const { isDesktop } = useResponsive();
  const { user, role } = useAuth();
  const { peerId, peerName } = useLocalSearchParams<{ peerId: string; peerName?: string }>();

  const myRole = role ?? 'client';
  const me = user?.id ?? '';
  const ownerId = myRole === 'client' ? me : peerId;
  const vetId = myRole === 'vet' ? me : peerId;

  const { refresh: refreshUnread } = useUnread();
  const scrollToEnd = () => requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  const { messages, draft, setDraft, send, loading, error, reload, refresh, refreshing } = useThread(
    ownerId,
    vetId,
    myRole,
    scrollToEnd,
  );

  // Mark the thread read ONLY when the user actually opens/focuses this chat —
  // never on message arrival. So a new message keeps its unread badge until you
  // press into the conversation. useFocusEffect fires on navigation focus, not on
  // realtime data, so a backgrounded chat won't silently clear the badge.
  useFocusEffect(
    useCallback(() => {
      if (ownerId && vetId)
        markThreadRead(ownerId, vetId, myRole)
          .then(refreshUnread)
          .catch(() => {});
    }, [ownerId, vetId, myRole, refreshUnread]),
  );

  const title = peerName || (myRole === 'client' ? 'Your Vet' : 'Client');

  if (loading && !messages.length) return <Loading />;
  if (error && !messages.length) return <ErrorView message={error} onRetry={reload} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={{ flex: 1, width: '100%', maxWidth: isDesktop ? 760 : undefined, alignSelf: 'center' }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 11,
              paddingHorizontal: 16,
              paddingBottom: 12,
              paddingTop: isDesktop ? 8 : 0,
              borderBottomWidth: 1,
              borderBottomColor: colors.borderAlt,
            }}
          >
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <ChevronLeft size={24} color={colors.ink} strokeWidth={1.7} />
            </Pressable>
            <Avatar name={title} size={38} />
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color: colors.ink, flex: 1 }} numberOfLines={1}>
              {title}
            </Text>
          </View>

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
                  {myRole === 'client' ? 'Say hello to your vet 🐾' : 'Start the conversation with your client'}
                </Text>
              ) : (
                messages.map((m) => (
                  <ChatBubble key={m.id} message={m} mine={m.sender === (myRole === 'vet' ? 'vet' : 'client')} />
                ))
              )}
            </ScrollView>

            <ChatComposer draft={draft} onChangeDraft={setDraft} onSend={send} />
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
    </View>
  );
}

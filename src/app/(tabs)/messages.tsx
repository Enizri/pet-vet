import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ErrorView } from '../../components/ErrorView';
import { IconChip } from '../../components/IconChip';
import { Loading } from '../../components/Loading';
import { listMessages, sendMessage } from '../../lib/api';
import { formatChatTime } from '../../lib/format';
import { Paw, Send } from '../../lib/icons';
import { CANNED_REPLIES } from '../../lib/services';
import { colors, fonts, radius } from '../../lib/theme';
import type { Message } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

export default function Messages() {
  const insets = useSafeAreaInsets();
  const { data, loading, error, reload, setData } = useLoad<Message[]>(() => listMessages());
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  const messages = data ?? [];

  function scrollToEnd() {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  }

  async function send() {
    const body = draft.trim();
    if (!body) return;
    setDraft('');
    const optimistic: Message = {
      id: `tmp-${Date.now()}`,
      owner_id: '',
      sender: 'owner',
      body,
      created_at: new Date().toISOString(),
    };
    setData((prev) => [...(prev ?? []), optimistic]);
    scrollToEnd();
    try {
      const saved = await sendMessage(body, 'owner');
      setData((prev) => (prev ?? []).map((m) => (m.id === optimistic.id ? saved : m)));
      // Canned care-team reply so "send → get a reply" lands (no vet client yet).
      setTimeout(async () => {
        try {
          const reply = CANNED_REPLIES[Math.floor(Math.random() * CANNED_REPLIES.length)];
          const r = await sendMessage(reply, 'care_team');
          setData((prev) => [...(prev ?? []), r]);
          scrollToEnd();
        } catch {
          /* ignore reply failure */
        }
      }, 1300);
    } catch {
      // drop the optimistic bubble, put the text back in the composer
      setData((prev) => (prev ?? []).filter((m) => m.id !== optimistic.id));
      setDraft(body);
      Alert.alert('Message not sent', 'Check your connection and try again.');
    }
  }

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        {/* header */}
        <View style={{ paddingHorizontal: 18, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.borderAlt }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink, textAlign: 'center', paddingTop: 4 }}>
            Messages
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 }}>
            <IconChip size={46} rounded={23} bg={colors.cardAlt}><Paw size={22} color={colors.gold} /></IconChip>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink }}>Dr. Sophia Harper</Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, marginTop: 1 }}>Preferred Paws Care Team</Text>
            </View>
          </View>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={insets.bottom + 60}>
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 18, gap: 12 }}
            onContentSizeChange={scrollToEnd}
            showsVerticalScrollIndicator={false}>
            {messages.length === 0 ? (
              <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center', marginTop: 20 }}>
                Say hello to your care team 🐾
              </Text>
            ) : (
              messages.map((m) => <Bubble key={m.id} message={m} />)
            )}
          </ScrollView>

          {/* composer */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderTopColor: colors.borderAlt, backgroundColor: colors.bg }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message your care team…"
              placeholderTextColor={colors.placeholder}
              multiline
              style={{ flex: 1, maxHeight: 110, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontFamily: fonts.sans, fontSize: 14.5, color: colors.ink }}
            />
            <Pressable
              onPress={send}
              disabled={!draft.trim()}
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center', opacity: draft.trim() ? 1 : 0.5 }}>
              <Send size={20} color={colors.cream} strokeWidth={1.8} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function Bubble({ message }: { message: Message }) {
  const mine = message.sender === 'owner';
  return (
    <View style={{ flexDirection: 'row', justifyContent: mine ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8 }}>
      {!mine ? <IconChip size={28} rounded={14} bg={colors.cardAlt}><Paw size={14} color={colors.gold} /></IconChip> : null}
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
          }}>
          <Text style={{ fontFamily: fonts.sans, fontSize: 14, lineHeight: 19, color: mine ? colors.cream : colors.ink }}>
            {message.body}
          </Text>
        </View>
        <Text style={{ fontFamily: fonts.sans, fontSize: 9.5, color: colors.muted2, marginTop: 3, textAlign: mine ? 'right' : 'left', paddingHorizontal: 4 }}>
          {formatChatTime(message.created_at)}
        </Text>
      </View>
    </View>
  );
}

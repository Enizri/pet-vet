import { useState } from 'react';
import { Alert } from 'react-native';
import { listMessages, sendMessage } from '@/lib/api';
import { t } from '@/lib/i18n';
import { CANNED_REPLIES } from '@/lib/services';
import type { Message } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Chat state + optimistic send for the Messages screen. `onSent` fires after any
// append so the screen can scroll to the end.
export function useChat(onSent?: () => void) {
  const { data, loading, error, reload, refresh, refreshing, setData } = useLoad<Message[]>(() => listMessages());
  const [draft, setDraft] = useState('');

  const messages = data ?? [];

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
    onSent?.();
    try {
      const saved = await sendMessage(body, 'owner');
      setData((prev) => (prev ?? []).map((m) => (m.id === optimistic.id ? saved : m)));
      // Canned care-team reply so "send → get a reply" lands (no vet client yet).
      setTimeout(async () => {
        try {
          const reply = t(CANNED_REPLIES[Math.floor(Math.random() * CANNED_REPLIES.length)]);
          const r = await sendMessage(reply, 'care_team');
          setData((prev) => [...(prev ?? []), r]);
          onSent?.();
        } catch {
          /* ignore reply failure */
        }
      }, 1300);
    } catch {
      // drop the optimistic bubble, put the text back in the composer
      setData((prev) => (prev ?? []).filter((m) => m.id !== optimistic.id));
      setDraft(body);
      Alert.alert(t('errors.messageNotSentTitle'), t('errors.messageNotSentBody'));
    }
  }

  return { messages, draft, setDraft, send, loading, error, reload, refresh, refreshing };
}

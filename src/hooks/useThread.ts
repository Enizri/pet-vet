import { useEffect, useRef, useState } from 'react';
import { listThread, sendMessage } from '@/lib/api';
import { notify } from '@/lib/confirm';
import { supabase } from '@/lib/supabase';
import type { Message, Role } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Unique suffix per subscription so a remount never re-adds callbacks to a
// still-subscribed channel of the same name (Supabase throws if it does).
let channelSeq = 0;

// Two-sided chat for one (client, vet) thread, used by both roles. `myRole`
// decides the sender tag and which bubbles are "mine". `onSent` fires after any
// append so the screen can scroll to the end.
export function useThread(ownerId: string, vetId: string, myRole: Role, onSent?: () => void) {
  const { data, loading, error, reload, refresh, refreshing, setData } = useLoad<Message[]>(() =>
    listThread(ownerId, vetId),
  );
  const [draft, setDraft] = useState('');
  const onSentRef = useRef(onSent);
  useEffect(() => {
    onSentRef.current = onSent;
  });

  const messages = data ?? [];
  const mySender = myRole === 'vet' ? 'vet' : 'client';

  // Live: append the other party's new messages instantly (our own are handled
  // optimistically in send()). Requires realtime enabled (0005_realtime.sql).
  useEffect(() => {
    channelSeq += 1;
    const channel = supabase
      .channel(`thread-${ownerId}-${vetId}-${channelSeq}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `owner_id=eq.${ownerId}` },
        (payload) => {
          const m = payload.new as Message;
          if (m.vet_id !== vetId || m.sender === mySender) return;
          setData((prev) => ((prev ?? []).some((x) => x.id === m.id) ? prev : [...(prev ?? []), m]));
          onSentRef.current?.();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [ownerId, vetId, mySender, setData]);

  async function send() {
    const body = draft.trim();
    if (!body) return;
    setDraft('');
    const optimistic: Message = {
      id: `tmp-${Date.now()}`,
      owner_id: ownerId,
      vet_id: vetId,
      sender: mySender,
      body,
      read_by_owner: mySender === 'client',
      read_by_vet: mySender === 'vet',
      created_at: new Date().toISOString(),
    };
    setData((prev) => [...(prev ?? []), optimistic]);
    onSent?.();
    try {
      const saved = await sendMessage(ownerId, vetId, mySender, body);
      setData((prev) => (prev ?? []).map((m) => (m.id === optimistic.id ? saved : m)));
    } catch {
      setData((prev) => (prev ?? []).filter((m) => m.id !== optimistic.id));
      setDraft(body);
      notify('Message not sent', 'Check your connection and try again.');
    }
  }

  return { messages, draft, setDraft, send, loading, error, reload, refresh, refreshing };
}

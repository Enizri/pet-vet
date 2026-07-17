import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { listUnreadPeers } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

// Unique suffix per subscription (see the same note in useThread).
let channelSeq = 0;

type UnreadState = {
  total: number;
  byPeer: Record<string, number>; // peerId -> unread count
  refresh: () => void;
};

const UnreadContext = createContext<UnreadState>({ total: 0, byPeer: {}, refresh: () => {} });

// Polls unread message counts (no realtime backend) so the nav badge and inbox
// rows stay roughly live. Refresh is also called explicitly after opening a thread.
export function UnreadProvider({ children }: { children: ReactNode }) {
  const { user, role } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<{ total: number; byPeer: Record<string, number> }>({ total: 0, byPeer: {} });

  const refresh = useCallback(() => {
    if (!userId || !role) return; // no setState here → safe to call from an effect
    listUnreadPeers(role, userId)
      .then((peers) => {
        const byPeer: Record<string, number> = {};
        for (const p of peers) byPeer[p] = (byPeer[p] ?? 0) + 1;
        setState({ total: peers.length, byPeer });
      })
      .catch(() => {});
  }, [userId, role]);

  useEffect(() => {
    refresh();
    // Poll as a fallback; realtime (below) makes it feel instant.
    const id = setInterval(refresh, 15000);
    return () => clearInterval(id);
  }, [refresh]);

  // Live: any message insert/update the user can see (RLS-scoped) refreshes counts.
  useEffect(() => {
    if (!userId) return;
    channelSeq += 1;
    const channel = supabase
      .channel(`unread-${userId}-${channelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => refresh())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, refresh]);

  return <UnreadContext.Provider value={{ ...state, refresh }}>{children}</UnreadContext.Provider>;
}

export function useUnread(): UnreadState {
  return useContext(UnreadContext);
}

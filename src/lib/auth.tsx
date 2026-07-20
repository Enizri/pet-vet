import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getProfile } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Role } from '@/lib/types';

type AuthState = {
  session: Session | null;
  user: User | null;
  // Which app the user gets. Null while it's still being fetched — routing must
  // wait for it rather than guess, or a vet flashes the client tabs on launch.
  role: Role | null;
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  // Re-read the profile row after an onboarding RPC (claim_vet / bind_vet) so
  // `role` reflects a fresh promotion without waiting for a relaunch.
  refreshRole: () => Promise<void>;
};

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  // Stamped with the user it was fetched for, so `role` below can derive back to
  // null on sign-out or user switch instead of an effect resetting it.
  const [fetchedRole, setFetchedRole] = useState<{ userId: string; role: Role } | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setInitializing(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Role comes from the profiles row, never from session metadata: a vet is
  // provisioned by hand in the dashboard (see 0002_roles.sql), so the JWT knows
  // nothing about it — and user_metadata is self-writable, so it couldn't be
  // trusted for this anyway. RLS is still the real boundary; this only picks
  // which screens to show.
  const userId = session?.user.id;
  const role = userId && fetchedRole?.userId === userId ? fetchedRole.role : null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    // First-writer-wins for this user: if refreshRole (post claim_vet) already
    // landed a fresh role, a slower initial fetch must not clobber it back to
    // 'client' — that mis-routes a freshly-promoted vet into the client tabs.
    const settle = (role: Role) =>
      !cancelled && setFetchedRole((prev) => (prev?.userId === userId ? prev : { userId, role }));
    getProfile(userId)
      .then((p) => settle(p?.role ?? 'client'))
      // ponytail: a failed role fetch falls back to the client app — the strictly
      // less privileged of the two, and RLS blocks the vet queries regardless.
      .catch(() => settle('client'));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const signIn: AuthState['signIn'] = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return { error: error?.message ?? null };
  };

  const signUp: AuthState['signUp'] = async (email, password, fullName) => {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const refreshRole: AuthState['refreshRole'] = async () => {
    if (!userId) return;
    const p = await getProfile(userId).catch(() => null);
    setFetchedRole({ userId, role: p?.role ?? 'client' });
  };

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, role, initializing, signIn, signUp, signOut, refreshRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

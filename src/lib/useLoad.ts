import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { errorMessage } from '@/lib/errors';

// True when a screen is the pager's visible page. The client tab pager keeps
// all pages mounted, so route focus alone no longer means "user is looking at
// this screen". Defaults true so non-pager screens (vet, pet/*) are unaffected.
export const PageActiveContext = createContext(true);

// "The user is actually looking at this" — the pager page is the visible one AND
// no stack screen has been pushed over it. PageActiveContext alone isn't enough:
// `selected` doesn't change when a screen pushes, so a page-scoped effect (a
// light StatusBar, an entrance animation) would keep running underneath it.
export function usePageVisible(): boolean {
  const active = useContext(PageActiveContext);
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  return active && focused;
}

// The full-screen Loading view reports through this so the pager can hide the
// tab bar while the visible page is still loading. Counter deltas, not a
// boolean: pages overlap during transitions and last-write-wins would flicker.
// Default no-op so Loading outside the pager (vet, auth) is unaffected.
export const TabBarLoadingContext = createContext<(delta: 1 | -1) => void>(() => {});

// Loads data when the screen gains focus, so writes on other tabs (a new
// appointment, a sent message) are reflected when you return. (No realtime —
// see the plan; refetch-on-focus is the MVP stand-in.)
export function useLoad<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  // Keep the latest loader without re-running the focus effect (its deps are []).
  useEffect(() => {
    loaderRef.current = loader;
  });

  // ponytail: a reload failure when stale data exists stays silent — stale
  // beats blank; screens only gate on error when there's no data at all.
  const reload = useCallback(async () => {
    try {
      setError(null);
      const next = await loaderRef.current();
      setData(next);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // Pull-to-refresh wrapper: same load, visible spinner. `reload` stays
  // silent because it runs on every focus and after mutations.
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  // Silent refresh when this page is swiped/tapped back into view, so writes
  // made on sibling pages show up. Skips the first activation — the focus
  // effect above already covers the initial load.
  const active = useContext(PageActiveContext);
  const activatedRef = useRef(false);
  useEffect(() => {
    if (!active) return;
    if (!activatedRef.current) {
      activatedRef.current = true;
      return;
    }
    reload();
  }, [active, reload]);

  return { data, loading, refreshing, error, reload, refresh, setData };
}

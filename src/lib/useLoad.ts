import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

// Loads data when the screen gains focus, so writes on other tabs (a new
// appointment, a sent message) are reflected when you return. (No realtime —
// see the plan; refetch-on-focus is the MVP stand-in.)
export function useLoad<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  // ponytail: a reload failure when stale data exists stays silent — stale
  // beats blank; screens only gate on error when there's no data at all.
  const reload = useCallback(async () => {
    try {
      setError(null);
      const next = await loaderRef.current();
      setData(next);
    } catch (e: any) {
      setError(e?.message ?? String(e));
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

  return { data, loading, refreshing, error, reload, refresh, setData };
}

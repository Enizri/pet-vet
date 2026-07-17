import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const STORAGE_KEY = 'vet_gate_v1';

type VetSelectionState = {
  selectedVetId: string | null;
  vetGateComplete: boolean;
  initializing: boolean;
  completeVetGate: (vetId: string) => Promise<void>;
};

const VetSelectionContext = createContext<VetSelectionState | undefined>(undefined);

// Gate shown once on first app open (see src/app/(auth)/vet-code.tsx): the
// client enters their vet's 6-digit code, which resolves to a vet id we
// remember as their default. Purely a client-side convenience — it does not
// restrict which vet they can book with (see src/hooks/useClientBooking.ts).
export function VetSelectionProvider({ children }: { children: ReactNode }) {
  const [selectedVetId, setSelectedVetId] = useState<string | null>(null);
  const [vetGateComplete, setVetGateComplete] = useState(false);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (cancelled || !raw) return;
        const { vetId } = JSON.parse(raw) as { vetId: string };
        setSelectedVetId(vetId);
        setVetGateComplete(true);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function completeVetGate(vetId: string) {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ vetId }));
    setSelectedVetId(vetId);
    setVetGateComplete(true);
  }

  return (
    <VetSelectionContext.Provider value={{ selectedVetId, vetGateComplete, initializing, completeVetGate }}>
      {children}
    </VetSelectionContext.Provider>
  );
}

export function useVetSelection(): VetSelectionState {
  const ctx = useContext(VetSelectionContext);
  if (!ctx) throw new Error('useVetSelection must be used within a VetSelectionProvider');
  return ctx;
}

// Tiny external store backing the in-app dialog (see DialogHost). Call sites use
// confirmAction/notify in @/lib/confirm; those push a request here and the host
// renders a themed modal — no browser alert()/confirm().

export type DialogRequest = {
  key: number;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string; // omitted → single-button notification
  destructive?: boolean;
  onConfirm?: () => void;
};

let current: DialogRequest | null = null;
let seq = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): DialogRequest | null {
  return current;
}

export function requestDialog(req: Omit<DialogRequest, 'key'>) {
  current = { ...req, key: ++seq };
  emit();
}

export function dismissDialog() {
  current = null;
  emit();
}

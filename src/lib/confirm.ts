import { requestDialog } from '@/lib/dialog-store';

type ConfirmOpts = {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
};

// In-app confirm dialog (rendered by DialogHost) — themed, cross-platform, no
// browser alert()/confirm().
export function confirmAction(opts: ConfirmOpts, onConfirm: () => void) {
  requestDialog({
    title: opts.title,
    message: opts.message,
    confirmLabel: opts.confirmLabel,
    cancelLabel: opts.cancelLabel ?? 'Keep',
    destructive: opts.destructive,
    onConfirm,
  });
}

// In-app single-button notification.
export function notify(title: string, message?: string) {
  requestDialog({ title, message, confirmLabel: 'OK' });
}

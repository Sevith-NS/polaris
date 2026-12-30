/** `onGone` runs once when the message leaves the screen without its button having been used. */
export type Toast = {
  id: number;
  message: string;
  tone: 'neutral' | 'error';
  durationMs: number;
  action?: { label: string; onClick: () => void };
  onGone?: () => void;
};
export type ShowToast = Pick<Toast, 'message' | 'action' | 'onGone'> & Partial<Pick<Toast, 'tone' | 'durationMs'>>;

const MOST = 3;

/** The messages on screen, newest last. `changed` gets the whole list each time. One with a button stays 10 seconds, the others 6. */
export function toastQueue(changed: (toasts: Toast[]) => void) {
  let toasts: Toast[] = [];
  let nextId = 1;
  const put = (next: Toast[]) => { toasts = next; changed(next); };
  /** False when it had already gone. */
  const take = (toast: Toast): boolean => {
    if (!toasts.includes(toast)) return false;
    put(toasts.filter((t) => t !== toast));
    return true;
  };
  const close = (toast: Toast) => { if (take(toast)) toast.onGone?.(); };
  return {
    close,
    /** For leaving the app, so nothing waits on a message that can't be seen any more. */
    closeAll: () => toasts.forEach(close),
    act: (toast: Toast) => { if (take(toast)) toast.action?.onClick(); },
    show: (toast: ShowToast) => {
      if (toasts.length >= MOST) close(toasts[0]);
      put([...toasts, { id: nextId++, tone: 'neutral', durationMs: toast.action ? 10_000 : 6_000, ...toast }]);
    },
  };
}

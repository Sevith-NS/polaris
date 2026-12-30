'use client';

import clsx from 'clsx';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toastQueue, type ShowToast, type Toast } from '@/lib/toasts';
import { X } from './icons';

const ToastContext = createContext<{ show: (t: ShowToast) => void } | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

/**
 * Toasts confirm what just happened and, for reversible actions, offer Undo.
 * They sit in a polite live region so screen readers announce them without
 * interrupting, and they never steal focus.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [queue] = useState(() => toastQueue(setToasts));
  useEffect(() => queue.closeAll, [queue]);
  const value = useMemo(() => ({ show: queue.show }), [queue]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Phone and tablet: under the 56px top bar. Laptop: bottom left, clear of the sidebar (88px, 264px from xl)
          and of Ask Polaris, which is 424px wide with its margin, or 704px with the chats pane beside it. */}
      <div aria-live="polite" aria-atomic="false"
           className="pointer-events-none fixed inset-x-4 top-[calc(68px+env(safe-area-inset-top,0px))] z-[60] flex flex-col items-center gap-2 lg:bottom-6 lg:left-[100px] lg:right-[436px] lg:top-auto lg:items-start xl:left-[276px] lg:[html:has(#assistant-chats)_&]:right-[716px]">
        {toasts.map((t) => <ToastItem key={t.id} toast={t} close={queue.close} act={queue.act} />)}
      </div>
    </ToastContext.Provider>
  );
}

/** One toast. Its time stops while the pointer or keyboard focus is on it, so Undo can't vanish under either. */
function ToastItem({ toast: t, close, act }: { toast: Toast; close: (t: Toast) => void; act: (t: Toast) => void }) {
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const left = useRef(t.durationMs);
  const held = pointed || focused;

  useEffect(() => {
    if (held) return;
    const since = Date.now();
    const id = window.setTimeout(() => close(t), left.current);
    return () => {
      window.clearTimeout(id);
      left.current -= Date.now() - since;
    };
  }, [held, t, close]);

  return (
    <div role={t.tone === 'error' ? 'alert' : 'status'}
         onPointerEnter={() => setPointed(true)} onPointerLeave={() => setPointed(false)}
         onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
         className={clsx('glass-2 pointer-events-auto relative flex w-full max-w-sm items-center justify-between gap-3 rounded-lg py-2 pl-4 pr-1 text-body-sm',
           t.tone === 'error' && 'glass-down')}>
      <span>{t.message}</span>
      <span className="flex items-center">
        {t.action && (
          <button type="button" className="min-h-11 min-w-11 px-2 font-medium text-fg underline-offset-4 hover:underline lg:min-h-8 lg:min-w-8"
                  onClick={() => act(t)}>
            {t.action.label}
          </button>
        )}
        <button type="button" aria-label="Dismiss" onClick={() => close(t)}
                className="grid min-h-11 min-w-11 place-items-center text-fg-3 hover:text-fg lg:min-h-8 lg:min-w-8">
          <X size={14} />
        </button>
      </span>
    </div>
  );
}

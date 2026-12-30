import { useSyncExternalStore } from 'react';
import { errorMessage } from './api';
import type { ShowToast } from './toasts';

// Shared by every page, so a deleted row doesn't come back when someone leaves the page and returns.
const NONE: readonly string[] = [];
let ids = NONE;
const listeners = new Set<() => void>();
const put = (next: readonly string[]) => { ids = next; listeners.forEach((l) => l()); };
const bringBack = (id: string) => put(ids.filter((x) => x !== id));

/** What has been deleted in this tab, whether or not the server knows yet. Leave these out of every list. */
export const deletedIds = () => ids;
export const notDeleted = <T extends { id: string }>(rows: T[], gone = ids) => rows.filter((r) => !gone.includes(r.id));
export const useDeletedIds = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, deletedIds, () => NONE);

/**
 * Hides a row now, and deletes it once its message with Undo has gone. Undo
 * keeps it exactly as it was, and is never on screen after the delete was sent.
 * If the tab closes first, the row stays.
 */
export function deleteLater(toast: { show: (t: ShowToast) => void }, { id, message, send, undone }: {
  id: string; message: string; send: () => Promise<unknown>; undone?: () => void;
}) {
  put([...ids, id]);
  toast.show({
    message,
    action: { label: 'Undo', onClick: () => { bringBack(id); undone?.(); } },
    onGone: () => {
      send().catch((err) => {
        bringBack(id);
        toast.show({ message: errorMessage(err), tone: 'error' });
      });
    },
  });
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { Trash2, RefreshCw } from '@/components/ui/icons';
import type { JournalEntry } from '../../types/agents';
import { deleteJournalEntry, fetchJournal, restoreJournalEntry } from '../../lib/agentsDesk';
import { EmptyState, ErrorState, LoadingBlock, StaleNote } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/lib/api';
import { focusHeading } from '@/lib/focus';
import { formatDay } from '@/lib/format';

const HEADING = 'desk-notes-h';
const deleteId = (entry: JournalEntry) => `note-delete-${entry.id}`;

export const focusDeskNotes = () => focusHeading(HEADING);

function Row({ entry, onDelete }: { entry: JournalEntry; onDelete: (id: string) => void }) {
  // Notes written before the desk rebuild only have the old thesis.
  const text = entry.summary || entry.thesis;
  return (
    <div className="flex flex-col gap-2 border-t border-line py-3 first:border-t-0 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex min-w-0 shrink-0 flex-col sm:w-36">
        <span className="ticker text-body-sm font-medium text-fg">{entry.symbol}</span>
        <span className="text-caption text-fg-3">{formatDay(entry.date)}</span>
      </div>

      <div className="min-w-0 flex-1">
        {text && <p className="line-clamp-3 text-body-sm text-fg-2">{text}</p>}
        {entry.what_to_watch && entry.what_to_watch.length > 0 && (
          <p className="mt-1 text-caption text-fg-3"><span className="text-fg-2">To watch</span> {entry.what_to_watch.join(' · ')}</p>
        )}
      </div>

      <button
        id={deleteId(entry)}
        onClick={() => onDelete(entry.id)}
        aria-label={`Delete the ${formatDay(entry.date)} note on ${entry.symbol}`}
        // 44px to press, 20px in the layout.
        className="-m-3 -mt-2.5 grid min-h-11 min-w-11 shrink-0 place-items-center self-start rounded text-fg-3 transition-colors hover:text-down"
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}

/**
 * The user's desk notes: what each run explained and what it said to watch.
 * Nothing is scored, because the desk makes no calls. Deletes are soft, with
 * an undo.
 */
export default function DeskNotes({
  symbol, refreshKey,
}: { symbol?: string; refreshKey?: number }) {
  const [entries, setEntries] = useState<JournalEntry[]>();
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [scope, setScope] = useState<'symbol' | 'all'>(symbol ? 'symbol' : 'all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJournal(scope === 'symbol' ? symbol : undefined);
      setEntries(data.entries);
      setUpdatedAt(Date.now());
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [scope, symbol]);

  useEffect(() => {
    // Run as a task, not inside the effect: load() sets loading state first.
    const id = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(id);
  }, [load, refreshKey]);

  const show = (option: 'symbol' | 'all') => {
    if (option === scope) return;
    setScope(option);
    setEntries(undefined); // the other list's notes
  };

  const handleDelete = async (id: string) => {
    if (!entries) return;
    const at = entries.findIndex((e) => e.id === id);
    // The pressed button goes with its note, and keyboard focus with it, so focus moves on first.
    const near = entries[at + 1] ?? entries[at - 1];
    if (near) document.getElementById(deleteId(near))?.focus();
    else focusDeskNotes();
    setEntries((prev) => prev?.filter((e) => e.id !== id));
    try {
      await deleteJournalEntry(id);
      load();
      toast.show({
        message: 'Note deleted',
        action: {
          label: 'Undo',
          onClick: () => { restoreJournalEntry(id).then(load, (e) => toast.show({ message: errorMessage(e), tone: 'error' })); },
        },
      });
    } catch (e) {
      // A reload in the meantime may have brought the note back already.
      setEntries((prev) => prev && (prev.some((e) => e.id === id) ? prev : [...prev.slice(0, at), entries[at], ...prev.slice(at)]));
      toast.show({ message: errorMessage(e), tone: 'error' });
    }
  };

  return (
    <Panel title="Desk notes" level={2} id={HEADING}
           aside={
             <Button variant="ghost" size="sm" className="min-w-11 lg:min-w-8" loading={loading} onClick={() => void load()} aria-label="Reload desk notes">
               {!loading && <RefreshCw size={16} />}
             </Button>
           }>
      <p className="mb-4 text-body-sm text-fg-2">Each desk run leaves one note here, kept for you.</p>
      {symbol && (
        <Segmented label="Which notes" className="mb-3" value={scope} onChange={show}
                   options={[{ id: 'symbol', label: symbol }, { id: 'all', label: 'All' }]} />
      )}

      <StaleNote state={{ data: entries, error, loading, updatedAt, reload: () => void load() }} what="notes" className="mb-3" />
      {!entries && (error
        ? <ErrorState error={error} title="Couldn't load your desk notes" onRetry={() => void load()} />
        : <LoadingBlock lines={3} label="Loading desk notes" />)}

      {entries?.length === 0 && (
        <EmptyState title="No notes yet">A note holds the run&apos;s summary and what it said to watch.</EmptyState>
      )}

      {entries && entries.length > 0 && (
        <div>
          {entries.map((entry) => <Row key={entry.id} entry={entry} onDelete={handleDelete} />)}
        </div>
      )}
    </Panel>
  );
}

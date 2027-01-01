'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, describedBy } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { SYMBOL, SymbolSearch } from '@/components/watchlists/SymbolSearch';

const FIELD = 'order-symbol';

/** Finds a symbol, then goes to its page, which opens the paper ticket for ?order=1. Paper portfolios only. */
export function NewPaperOrder() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [touched, setTouched] = useState(false);
  const invalid = touched && !SYMBOL.test(text.trim());

  // The sheet opens on its close button, but the search box is why it was opened.
  useEffect(() => { if (open) document.getElementById(FIELD)?.focus(); }, [open]);

  const start = () => { setText(''); setTouched(false); setOpen(true); };
  const go = (symbol: string) => { setOpen(false); router.push(`/s/${encodeURIComponent(symbol)}?order=1`); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (SYMBOL.test(text.trim())) go(text.trim().toUpperCase());
  };

  return (
    <>
      <Button variant="secondary" size="sm" onClick={start}>New paper order</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="New paper order"
             description="Find a symbol. Its page opens with the order ticket ready."
             footer={<Button type="submit" form="order-form" className="w-full">Continue</Button>}>
        {/* On a phone the sheet is as high as this form, so it leaves room for the results. */}
        <form id="order-form" onSubmit={submit} noValidate className="min-h-[26rem]">
          <Field id={FIELD} label="Symbol" hint="Pick a result, or type a symbol like RELIANCE.NS or AAPL."
                 error={invalid ? 'Pick a result, or type a symbol like RELIANCE.NS or AAPL.' : null} className="relative">
            <SymbolSearch id={FIELD} value={text} onChange={setText} onPick={go} pickLabel="Choose"
                          noMatches={(typed) => <>No matches. You can still use <span className="ticker">{typed}</span> as typed.</>}
                          invalid={invalid} describedBy={describedBy(FIELD, invalid)} />
          </Field>
        </form>
      </Sheet>
    </>
  );
}

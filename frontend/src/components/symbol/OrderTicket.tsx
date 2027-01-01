'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, describedBy, inputClass } from '@/components/ui/Field';
import { ModeBadge } from '@/components/ui/ModeBadge';
import { Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { usePortfolio } from '@/context/PortfolioContext';
import { errorMessage } from '@/lib/api';
import { UNAVAILABLE, formatMoney, formatQuantity, priceDigits } from '@/lib/format';
import { fillMessage, orderIds } from '@/lib/orders';
import { orderRisk, orderValue, sizeForBook, suggestedSize } from '@/lib/sizing';

/**
 * Paper order ticket. Market orders only, filled by the server at its latest
 * price. Everything that decides whether the order is sensible (cost, cash,
 * the stop, the money at risk) is on screen before the button.
 */
type TicketProps = {
  open: boolean;
  onClose: () => void;
  symbol: string;
  price: number | null;
  /** How far behind the market `price` is. Null while newer prices can't be read. */
  delay: string | null;
  currency: string | null;
  /** Instrument currency -> account currency. */
  fx: { rate: number | null; failed: boolean; reload: () => void };
  riskPct: number | null;
  /** The plan's stop. Null when there is no plan, or it is for a falling price. */
  planStop: number | null;
  shortPlan: boolean;
  fractional: boolean;
};

const SIDES = [{ id: 'buy', label: 'Buy' }, { id: 'sell', label: 'Sell' }] as const;

export function OrderTicket(props: TicketProps) {
  // Every opening is a new ticket, so it always starts from the current plan. It stays mounted after closing, for the way out.
  const [seen, setSeen] = useState({ open: props.open, turn: 0 });
  if (props.open !== seen.open) setSeen({ open: props.open, turn: seen.turn + (props.open ? 1 : 0) });
  // Until an order is in, its id outlives the ticket: someone may close it while the reply is on its way, open it again and send the same order.
  const [idFor, setIdFor] = useState(orderIds);
  return <Ticket key={seen.turn} {...props} idFor={idFor} onPlaced={() => setIdFor(orderIds)} />;
}

function Ticket({ open, onClose, symbol, price, delay, currency, fx, riskPct, planStop, shortPlan, fractional, idFor, onPlaced }: TicketProps & {
  idFor: ReturnType<typeof orderIds>; onPlaced: () => void;
}) {
  const { book, loading, refresh, placeOrder } = usePortfolio();
  const toast = useToast();
  const router = useRouter();
  const base = book?.account.currency ?? currency;
  const holding = book?.positions.find((p) => p.symbol === symbol)?.quantity ?? '0';
  const held = Number(holding);
  const cash = Number(book?.cash ?? 0);

  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  // What the person typed. Until then the quantity follows the suggestion.
  const [typed, setTyped] = useState<string | null>(null);
  // A plan the price has already broken has no stop to offer.
  const [broken] = useState(planStop !== null && price !== null && price <= planStop);
  const [stop, setStop] = useState(planStop && !broken ? planStop.toFixed(priceDigits(planStop)) : '');
  // A suggestion already sent. With the same stop a retry must be this same order, even if the price moves the suggestion.
  const [sent, setSent] = useState<{ qty: string; stop: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const onScreen = useRef(open);
  useEffect(() => { onScreen.current = open; }, [open]);

  const s = stop ? Number(stop) : null;
  // Sized from the price this order would fill at, not the plan's entry.
  const size = side === 'buy' ? sizeForBook({ book, riskPct, entry: price, stop: s, fx: fx.rate, fractional }) : null;
  const suggested = size && size.quantity > 0 ? String(size.quantity) : '';
  const qty = typed ?? (side === 'buy' && sent?.stop === stop ? sent.qty : suggested);
  const q = Number(qty);
  const rate = fx.rate ?? 0;
  const costBase = price && rate ? q * price * rate : null;
  const riskBase = side === 'buy' && price && s && rate && s < price ? q * (price - s) * rate : null;

  const qtyError =
    !qty ? null
    : !(q > 0) ? 'Enter a quantity above zero.'
    : !fractional && !Number.isInteger(q) ? 'Whole units only for this instrument.'
    : !book ? null
    : side === 'sell' && q > held ? `You hold ${formatQuantity(held)}. Short selling isn't available yet.`
    : side === 'buy' && costBase !== null && costBase > cash ? `That needs ${formatMoney(costBase, base)}. You have ${formatMoney(cash, base)}.`
    : null;
  const stopError = side === 'buy' && s !== null && price !== null && !(s > 0 && s < price)
    ? 'A stop for a buy sits below the current price.' : null;
  const missing = !book ? { what: 'your paper account', failed: !loading, retry: refresh }
    : fx.rate === null ? { what: 'the exchange rate to your account currency', failed: fx.failed, retry: fx.reload } : null;
  const blocked = price === null ? 'There’s no price right now, so orders are paused.'
    : missing && (missing.failed ? `We couldn’t load ${missing.what}, so orders are paused.` : `Loading ${missing.what}.`);

  const viewPortfolio = { label: 'View portfolio', onClick: () => router.push('/portfolio') };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!open || !qty || qtyError || stopError || blocked) return;
    setSubmitting(true);
    setError('');
    if (typed === null) setSent({ qty, stop });
    try {
      const result = await placeOrder(idFor(symbol, side, qty, stop), symbol, side, qty, side === 'buy' && s ? { stop_price: s } : undefined);
      onPlaced();
      if (onScreen.current) onClose();
      toast.show({ message: fillMessage(result), action: viewPortfolio });
    } catch (err) {
      setError(errorMessage(err));
      if (!onScreen.current) toast.show({ message: `Your paper order for ${symbol} wasn’t confirmed. ${errorMessage(err)}`, tone: 'error', action: viewPortfolio });
    } finally {
      setSubmitting(false);
    }
  };

  // Outside the scrolling part, so the button, what stops it and the disclaimer are always in view.
  const footer = (
    <div className="flex flex-col gap-3">
      {(blocked || error) && <p role="alert" className="text-body-sm text-down">{blocked || error}</p>}
      {price !== null && missing?.failed && (
        <Button type="button" variant="secondary" size="sm" onClick={() => void missing.retry()} className="self-start">Try again</Button>
      )}
      <Button type="submit" form="paper-order" variant="paper" loading={submitting}
              disabled={!qty || Boolean(qtyError || stopError || blocked)}>
        Place paper {side}
      </Button>
      <p className="text-caption text-fg-3">
        Filled at the latest price Polaris has when you confirm. Paper trading only, educational, not investment advice.{' '}
        <Link href="/portfolio" className="underline underline-offset-2 hover:text-fg-2">Your portfolio</Link>
      </p>
    </div>
  );

  return (
    <Sheet open={open} onClose={onClose} title={`Paper order for ${symbol}`} footer={footer}>
      <form id="paper-order" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <div className="flex items-center justify-between gap-3">
          <Segmented label="Side" options={[...SIDES]} value={side} onChange={setSide} />
          <ModeBadge mode="paper" />
        </div>

        <dl className="grid grid-cols-2 gap-y-2 text-body-sm">
          <dt className="text-fg-2">{delay ? `Latest price, ${delay.toLowerCase()}` : 'Last known price'}</dt>
          <dd className="text-right tabular">{price ? formatMoney(price, currency) : UNAVAILABLE}</dd>
          <dt className="text-fg-2">Cash available</dt>
          <dd className="text-right tabular">{book ? formatMoney(cash, base) : 'Unavailable'}</dd>
          <dt className="text-fg-2">You hold</dt>
          <dd className="text-right tabular">
            {side === 'sell' && held > 0 && (
              <button type="button" onClick={() => setTyped(holding)}
                      className="-my-3 mr-3 inline-flex min-h-11 items-center text-fg-2 underline underline-offset-2 hover:text-fg">
                Sell all
              </button>
            )}
            {book ? formatQuantity(held) : 'Unavailable'}
          </dd>
        </dl>

        <Field id="qty" label="Quantity" error={qtyError}
               hint={suggestedSize(size)}>
          <input id="qty" inputMode="decimal" value={qty} onChange={(e) => setTyped(e.target.value.trim())}
                 aria-invalid={Boolean(qtyError)} aria-describedby={describedBy('qty', Boolean(qtyError))}
                 className={inputClass} autoComplete="off" />
        </Field>

        {side === 'buy' && (
          <Field id="stop" label={`Stop (${currency}, optional)`} error={stopError}
                 hint={`${shortPlan ? 'This plan is for a falling price. Paper trading can’t sell short yet, so the stop is left empty. '
                   : broken ? 'The price has already reached this plan’s stop, so the stop is left empty. ' : ''}Recorded with the order so your journal can check the plan. Not executed automatically yet.`}>
            <input id="stop" inputMode="decimal" value={stop} onChange={(e) => setStop(e.target.value.trim())}
                   aria-invalid={Boolean(stopError)} aria-describedby={describedBy('stop', Boolean(stopError))}
                   className={inputClass} autoComplete="off" />
          </Field>
        )}

        <dl className="grid grid-cols-2 gap-y-2 border-t border-line pt-3 text-body-sm">
          <dt className="text-fg-2">Order value</dt>
          <dd className="text-right font-medium tabular">{orderValue(q, costBase, base)}</dd>
          {side === 'buy' && (
            <>
              <dt className="text-fg-2">At risk if stopped</dt>
              <dd className={clsx('text-right font-medium tabular', riskBase !== null && 'text-down')}>
                {orderRisk({ quantity: q, stop, stopError: Boolean(stopError), risk: riskBase, currency: base })}
              </dd>
            </>
          )}
        </dl>
      </form>
    </Sheet>
  );
}

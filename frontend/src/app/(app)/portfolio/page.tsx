'use client';

import Link from 'next/link';
import { ButtonLink } from '@/components/ui/Button';
import { Change } from '@/components/ui/Change';
import { rowLink } from '@/components/portfolio/rowLink';
import { RealHoldings } from '@/components/portfolio/Real';
import { usePortfolioSelection } from '@/components/portfolio/selection';
import { SortHeader, SortPicker } from '@/components/ui/SortHeader';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States';
import { usePortfolio } from '@/context/PortfolioContext';
import { formatMoney, formatNumber } from '@/lib/format';
import { sortRows } from '@/lib/sort';
import { useSort } from '@/lib/useSort';
import type { PositionRow } from '@/types/api';

const SORTS = ['symbol', 'value', 'unrealised', 'realised'] as const;
/** All in the account's currency, so rows compare. The value is the one shown. */
const sortValue = (p: PositionRow, key: (typeof SORTS)[number]) => (
  key === 'symbol' ? p.symbol : key === 'value' ? p.market_value ?? p.cost_basis : key === 'unrealised' ? p.unrealized_pnl : p.realized_pnl);

function pnlPct(p: PositionRow) {
  const cost = Number(p.cost_basis);
  return p.unrealized_pnl !== null && cost > 0 ? (Number(p.unrealized_pnl) / cost) * 100 : null;
}

const qtyDigits = (q: string) => (Number(q) % 1 === 0 ? 0 : 4);

export default function Holdings() {
  const { selection } = usePortfolioSelection();
  if (selection.mode === 'real') return <RealHoldings key={selection.key} accounts={selection.accounts} />;
  return <PaperHoldings />;
}

function PaperHoldings() {
  const { book, loading, error, refresh } = usePortfolio();
  const [sort, setSort] = useSort(SORTS);

  if (loading && !book) return <LoadingBlock lines={6} label="Loading holdings" />;
  if (!book) return error ? <ErrorState error={error} title="Couldn't load your holdings" onRetry={() => void refresh()} /> : null;
  const ccy = book.account.currency;

  if (!book.positions.length) {
    return (
      <EmptyState title="No positions yet"
                  action={<ButtonLink href="/markets" variant="secondary">Find a symbol</ButtonLink>}>
        Open a symbol and place a paper order to start your track record. Every fill is kept here, tied to your account.
      </EmptyState>
    );
  }

  const positions = sortRows(book.positions, sort, sortValue);

  return (
    <section aria-label="Holdings" className="glass flex flex-col gap-4 rounded-2xl p-5 md:p-6">
      {/* Laptop: one table. */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-table [&_:is(td,th)+:is(td,th)]:pl-3">
          <caption className="sr-only">Open paper positions, values in {ccy}</caption>
          <thead>
            <tr className="border-b border-white/10 text-left text-caption text-fg-3">
              <SortHeader id="symbol" sort={sort} onSort={setSort} first="asc" align="left">Symbol</SortHeader>
              <th scope="col" className="py-2 text-right font-normal">Quantity</th>
              <th scope="col" className="py-2 text-right font-normal">Avg cost ({ccy})</th>
              <th scope="col" className="py-2 text-right font-normal">Last</th>
              <SortHeader id="value" sort={sort} onSort={setSort}>Value ({ccy})</SortHeader>
              <SortHeader id="unrealised" sort={sort} onSort={setSort}>Unrealised</SortHeader>
              <SortHeader id="realised" sort={sort} onSort={setSort}>Realised</SortHeader>
            </tr>
          </thead>
          <tbody>
            {positions.map((p) => (
              <tr key={p.symbol} className="border-b border-white/[0.07] last:border-0">
                <th scope="row" className="py-3 text-left font-normal">
                  <Link href={`/s/${encodeURIComponent(p.symbol)}`} className={`ticker hover:underline ${rowLink}`}>{p.symbol}</Link>
                </th>
                <td className="py-3 text-right tabular">{formatNumber(p.quantity, qtyDigits(p.quantity))}</td>
                <td className="py-3 text-right tabular">{formatMoney(p.avg_cost, ccy)}</td>
                <td className="py-3 text-right tabular">
                  {p.price_unavailable ? <span className="text-warn">Unavailable</span> : formatMoney(p.last_price, p.currency)}
                </td>
                <td className="py-3 text-right tabular">{formatMoney(p.market_value ?? p.cost_basis, ccy)}</td>
                <td className="py-3 text-right">
                  {p.unrealized_pnl !== null ? <Change amount={p.unrealized_pnl} pct={pnlPct(p)} currency={ccy} /> : <span className="text-warn">Unavailable</span>}
                </td>
                <td className="py-3 text-right"><Change amount={p.realized_pnl} currency={ccy} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phone: one card per holding, same numbers. */}
      {positions.length > 1 && (
        <SortPicker sort={sort} onSort={setSort} className="md:hidden" columns={[
          { id: 'symbol', label: 'Symbol', first: 'asc' }, { id: 'value', label: 'Value' },
          { id: 'unrealised', label: 'Unrealised' }, { id: 'realised', label: 'Realised' },
        ]} />
      )}
      <ul className="flex flex-col divide-y divide-white/[0.07] md:hidden">
        {positions.map((p) => (
          <li key={p.symbol}>
            <Link href={`/s/${encodeURIComponent(p.symbol)}`} className="flex min-h-16 items-center justify-between gap-4 py-3">
              <span className="flex flex-col">
                <span className="ticker">{p.symbol}</span>
                <span className="text-caption text-fg-3 tabular">
                  {formatNumber(p.quantity, qtyDigits(p.quantity))} at {formatMoney(p.avg_cost, ccy)}
                </span>
              </span>
              <span className="flex flex-col items-end">
                <span className="tabular">{formatMoney(p.market_value ?? p.cost_basis, ccy)}</span>
                {p.unrealized_pnl !== null
                  ? <Change amount={p.unrealized_pnl} pct={pnlPct(p)} currency={ccy} className="text-caption" />
                  : <span className="text-caption text-warn">No live price</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-caption text-fg-3">Values in {ccy}, converted at live exchange rates. Average cost includes the rate on each fill day.</p>
    </section>
  );
}

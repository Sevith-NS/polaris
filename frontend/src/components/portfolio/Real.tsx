'use client';

import Link from 'next/link';
import { Change } from '@/components/ui/Change';
import { SortHeader, SortPicker } from '@/components/ui/SortHeader';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States';
import { SyncBadge } from '@/components/ui/SyncBadge';
import { BROKER_LABEL } from '@/lib/brokers';
import { useNow } from '@/lib/browser';
import { formatList, formatMoney, formatNumber } from '@/lib/format';
import { REAL_SORTS, readStatus, realTotals, sortHoldings, type RealRow } from '@/lib/real';
import { useSort } from '@/lib/useSort';
import type { Account } from '@/types/api';
import { BrokerNotices, RateChips, RealFootnote } from './BrokerNotes';
import { PulseLoading } from './PulseLoading';
import { rowLink } from './rowLink';
import { useRealHoldings } from './useRealHoldings';

const qtyDigits = (q: string) => (Number(q) % 1 === 0 ? 0 : 4);
/** Shares bought with money borrowed from the broker. */
const marginFunded = (q: string) => `${formatNumber(q, qtyDigits(q))} margin funded`;

const unavailable = <span className="text-warn">Unavailable</span>;
/** The broker keeps no purchase price, as with crypto: nothing is wrong, and it won't arrive later. */
const notKnown = <span className="whitespace-nowrap text-fg-3">Not known</span>;

/** Header figures for one real account or all of them together. Never mixed with paper. */
export function RealSummary({ accounts, label }: { accounts: Account[]; label: string }) {
  const { reads, loading, reload } = useRealHoldings(accounts);
  useNow(); // so "2m ago" keeps counting

  if (loading) return <PulseLoading />;

  const totals = realTotals(reads);
  const { base, value, pnl, invested, missing } = totals;
  const read = reads.filter((r) => r.data);

  return (
    <section aria-label="Real holdings summary" className="glass rounded-2xl p-5 md:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-body-sm text-fg">{label}</span>
        <span className="text-caption text-fg-2">Read-only from your broker, never added to paper totals</span>
      </div>
      <dl className="flex flex-wrap items-end gap-x-10 gap-y-4">
        <div className="flex flex-col gap-1">
          <dt className="flex flex-wrap items-center gap-2 text-caption text-fg-2">Real value ({base})<RateChips totals={totals} /></dt>
          <dd className="text-silver text-figure tabular md:text-[56px] md:leading-[60px]">
            {value === null ? <span className="text-h3 text-warn">Unavailable</span> : formatMoney(value, base)}
          </dd>
          {value !== null && missing.length > 0 && <dd className="text-body-sm text-warn">Doesn’t include {formatList(missing)}</dd>}
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-caption text-fg-2">Unrealised</dt>
          <dd className="flex text-h4">
            {pnl === null || invested === null ? (value === null ? unavailable : notKnown)
              : <Change amount={pnl} pct={invested ? (pnl / invested) * 100 : null} currency={base} />}
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-caption text-fg-2">Holdings</dt>
          <dd className="text-h4 tabular">{read.length ? read.reduce((n, r) => n + (r.data?.holdings.length ?? 0), 0) : unavailable}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {reads.map((r) => (
          <SyncBadge key={r.account.id} broker={accounts.length > 1 || !r.account.broker ? r.account.name : BROKER_LABEL[r.account.broker]}
                     status={readStatus(r)} lastSyncedAt={null} />
        ))}
      </div>

      <BrokerNotices reads={reads} reload={reload} className="mt-4" />
      <p className="mt-3 text-caption text-fg-3"><RealFootnote totals={totals} /></p>
    </section>
  );
}

/** Holdings table for real accounts: currency per row, value in the base currency, no trade actions. */
export function RealHoldings({ accounts }: { accounts: Account[] }) {
  const { reads, loading, reload } = useRealHoldings(accounts);
  const multi = accounts.length > 1;
  const [sort, setSort] = useSort(multi ? REAL_SORTS : REAL_SORTS.filter((k) => k !== 'account'));
  const rows: RealRow[] = reads.flatMap((r) => (r.data?.holdings ?? []).map((h) => ({ ...h, accountName: r.account.name })));

  if (!rows.length) {
    if (loading) return <LoadingBlock lines={6} label="Loading holdings" />;
    if (reads.some((r) => r.data)) return <EmptyState title="No holdings">Your broker shows no holdings here right now.</EmptyState>;
    // Nothing could be read. The card above names each account and offers the way back.
    const failed = reads.find((r) => readStatus(r) === 'error');
    return failed ? <ErrorState error={failed.error} title="Couldn’t load your holdings" onRetry={reload} />
      : <EmptyState title="Reconnect to see your holdings">Your broker session has ended. Once you reconnect, your holdings load here again.</EmptyState>;
  }
  const { base } = realTotals(reads);
  const sorted = sortHoldings(rows, sort);

  return (
    <section aria-label="Real holdings" className="glass flex flex-col gap-4 rounded-2xl p-5 md:p-6">
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-table [&_:is(td,th)+:is(td,th)]:pl-1.5 lg:[&_:is(td,th)+:is(td,th)]:pl-3">
          <caption className="sr-only">Real holdings, read-only, live from the broker</caption>
          <thead>
            <tr className="border-b border-white/10 text-left text-caption text-fg-3">
              <SortHeader id="symbol" sort={sort} onSort={setSort} first="asc" align="left">Symbol</SortHeader>
              {multi && <SortHeader id="account" sort={sort} onSort={setSort} first="asc" align="left">Account</SortHeader>}
              <th scope="col" className="py-2 text-right font-normal">Quantity</th>
              <th scope="col" className="py-2 text-right font-normal">Avg price</th>
              <th scope="col" className="py-2 text-right font-normal">Last</th>
              <SortHeader id="day" sort={sort} onSort={setSort}>Day</SortHeader>
              <SortHeader id="value" sort={sort} onSort={setSort}>Value ({base})</SortHeader>
              <SortHeader id="unrealised" sort={sort} onSort={setSort}>Unrealised</SortHeader>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={`${r.accountName}:${r.symbol}`} className="border-b border-white/[0.07] last:border-0">
                <th scope="row" className="py-3 text-left font-normal">
                  <Link href={`/s/${encodeURIComponent(r.symbol)}`} className={`ticker hover:underline ${rowLink}`}>{r.broker_symbol}</Link>
                  <span className="ml-2 text-caption text-fg-3">{r.exchange}</span>
                </th>
                {multi && <td className="py-3 text-fg-2">{r.accountName}</td>}
                <td className="py-3 text-right tabular">
                  {formatNumber(r.quantity, qtyDigits(r.quantity))}
                  {r.margin_funded_quantity && <span className="block text-caption text-fg-3">{marginFunded(r.margin_funded_quantity)}</span>}
                </td>
                <td className="py-3 text-right tabular">{r.avg_price !== null ? formatMoney(r.avg_price, r.currency) : notKnown}</td>
                <td className="py-3 text-right tabular">{r.last_price !== null ? formatMoney(r.last_price, r.currency) : unavailable}</td>
                <td className="py-3 text-right">{r.day_change_pct !== null ? <Change pct={r.day_change_pct} /> : unavailable}</td>
                <td className="py-3 text-right tabular">
                  {r.market_value_base !== null ? formatMoney(r.market_value_base, base) : unavailable}
                </td>
                <td className="py-3 text-right">
                  {r.unrealized_pnl !== null ? <Change amount={r.unrealized_pnl} pct={r.unrealized_pnl_pct} currency={r.currency} />
                    : r.avg_price === null ? notKnown : unavailable}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sorted.length > 1 && (
        <SortPicker sort={sort} onSort={setSort} className="md:hidden" columns={[
          { id: 'symbol', label: 'Symbol', first: 'asc' }, ...(multi ? [{ id: 'account', label: 'Account', first: 'asc' } as const] : []),
          { id: 'day', label: 'Day' }, { id: 'value', label: 'Value' }, { id: 'unrealised', label: 'Unrealised' },
        ]} />
      )}
      <ul className="flex flex-col divide-y divide-white/[0.07] md:hidden">
        {sorted.map((r) => (
          <li key={`${r.accountName}:${r.symbol}`}>
            <Link href={`/s/${encodeURIComponent(r.symbol)}`} className="flex min-h-16 items-center justify-between gap-4 py-3">
              <span className="flex min-w-0 flex-col">
                <span className="ticker">{r.broker_symbol}</span>
                <span className="text-caption text-fg-3 tabular">
                  {formatNumber(r.quantity, qtyDigits(r.quantity))}
                  {r.avg_price !== null && ` at ${formatMoney(r.avg_price, r.currency)}`}
                  {r.margin_funded_quantity && ` · ${marginFunded(r.margin_funded_quantity)}`}
                  {multi && ` · ${r.accountName}`}
                </span>
              </span>
              <span className="flex flex-col items-end">
                <span className="tabular">
                  {r.market_value_base !== null ? formatMoney(r.market_value_base, base) : unavailable}
                </span>
                {r.unrealized_pnl !== null
                  ? <Change amount={r.unrealized_pnl} pct={r.unrealized_pnl_pct} currency={r.currency} className="text-caption" />
                  : r.avg_price === null && <span className="text-caption text-fg-3">Gain not known</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-caption text-fg-3">
        Read-only and live from your broker. Values in {base} use the latest exchange rate. Crypto balances carry no
        purchase price, so their average price and gain aren&apos;t known. Polaris can&apos;t trade {multi ? 'these accounts' : 'this account'}.
      </p>
    </section>
  );
}

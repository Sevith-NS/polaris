'use client';

import clsx from 'clsx';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import NewsIntelPanel from '@/components/intel/NewsIntelPanel';
import { rememberSymbol } from '@/components/shell/CommandPalette';
import { Button } from '@/components/ui/Button';
import { Change } from '@/components/ui/Change';
import { Price } from '@/components/ui/Price';
import { DataChip, ErrorState, LoadingBlock, Skeleton, StaleNote } from '@/components/ui/States';
import { LinkTabs } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/Toast';
import { usePortfolio } from '@/context/PortfolioContext';
import { errorMessage } from '@/lib/api';
import { HUNDREDTHS, UNAVAILABLE, priceDigits } from '@/lib/format';
import { useNow } from '@/lib/browser';
import { describe, normalizeQuote, priceTime, useFxRate } from '@/lib/instrument';
import { exchangesOf, stockSession } from '@/lib/sessions';
import { sizeForBook } from '@/lib/sizing';
import { isFirst, useApi } from '@/lib/useApi';
import { addToWatchlist, removeFromWatchlist, useWatchlists } from '@/lib/watchlist';
import type { Quote } from '@/types/api';
import type { Failed, NewsIntel } from '@/types/intel';
import type { MlInsights, QuantSignals } from '@/types/quant';
import { ChartPanel } from './ChartPanel';
import { BacktestTab, DeskTab, FundamentalsTab } from './LazyTabs';
import { OrderTicket } from './OrderTicket';
import { KeyStats, PlanDetail, PlanSummary } from './PlanPanels';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'plan', label: 'Plan' },
  { id: 'desk', label: 'AI desk' },
  { id: 'backtest', label: 'Backtest' },
  { id: 'fundamentals', label: 'Fundamentals' },
  { id: 'news', label: 'News' },
] as const;
type TabId = (typeof TABS)[number]['id'];

function Session({ symbol, tradedAt }: { symbol: string; tradedAt?: number | null }) {
  const now = useNow();
  const session = now && stockSession(symbol, tradedAt, now);
  if (!session) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-caption text-fg-2">
      <span aria-hidden="true" className={clsx('h-1.5 w-1.5 rounded-full', session.open ? 'bg-fg' : 'border border-fg-3')} />
      {session.text}
    </span>
  );
}

export function SymbolView({ symbol }: { symbol: string }) {
  const params = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get('tab'))?.id ?? 'overview') as TabId;
  const enc = encodeURIComponent(symbol);
  const info = describe(symbol);
  const fractional = info.assetClass === 'Crypto';

  const quoteApi = useApi<Quote>(`/api/quote?symbol=${enc}`, { refreshMs: 30_000, markets: exchangesOf([symbol]) });
  const quantApi = useApi<QuantSignals>(`/api/quant-signals?symbol=${enc}`);
  const mlApi = useApi<MlInsights>(tab === 'plan' ? `/api/ml-insights?symbol=${enc}` : null);
  const newsApi = useApi<NewsIntel | Failed>(tab === 'news' ? `/api/news-intel?symbol=${enc}` : null);

  const { profile, book, loading: bookLoading } = usePortfolio();
  const { price, currency } = normalizeQuote(quoteApi.data);
  // Plan levels and key stats come as the exchange quotes them, which is pence for a London stock.
  const quotedIn = quoteApi.data?.currency ?? null;
  const unit = quotedIn && HUNDREDTHS[quotedIn] ? 0.01 : 1;
  const base = book?.account.currency ?? null;
  const fx = useFxRate(quoteApi.data ? currency : null, base);
  const toast = useToast();
  const [ticketOpen, setTicketOpen] = useState(false);
  const [watching, setWatching] = useState(false);

  useEffect(() => { rememberSymbol(symbol); }, [symbol]);

  const levels = quantApi.data?.levels;
  const riskPct = profile ? Number(profile.risk_per_trade_pct) : null;
  const size = useMemo(
    () => sizeForBook({ book, riskPct, entry: levels?.entry, stop: levels?.stop_loss, fx: fx.rate && fx.rate * unit, fractional }),
    [book, riskPct, levels, fx.rate, unit, fractional],
  );

  const sizing = !quoteApi.data || (!(book && profile) && bookLoading) || Boolean(currency && base && fx.rate === null && !fx.failed);

  // Portfolio's New paper order links here with ?order=1. The ticket opens once, when it can start from a price and
  // the plan's stop, and the address forgets it, so a reload or Back doesn't open it again.
  const orderLink = params.get('order') === '1' && price !== null && !isFirst(quantApi);
  const [linked, setLinked] = useState(false);
  if (orderLink !== linked) {
    setLinked(orderLink);
    if (orderLink) setTicketOpen(true);
  }
  useEffect(() => {
    if (!orderLink) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('order');
    window.history.replaceState(null, '', url);
  }, [orderLink]);

  const listsApi = useWatchlists();
  const holding = (listsApi.data?.watchlists ?? []).filter((w) => w.symbols.includes(symbol)).map((w) => w.id);

  const toggleWatch = async () => {
    // With a list to change, the button flips at once (optimistic); creating the first list waits.
    setWatching(!listsApi.data?.watchlists.length);
    try {
      if (holding.length) {
        await removeFromWatchlist(symbol, holding);
        toast.show({
          message: holding.length > 1 ? `${symbol} removed from ${holding.length} watchlists` : `${symbol} removed from your watchlist`,
          action: { label: 'Undo', onClick: () => { void Promise.all(holding.map((id) => addToWatchlist(symbol, id))).catch((err) => toast.show({ message: errorMessage(err), tone: 'error' })); } },
        });
      } else {
        await addToWatchlist(symbol, listsApi.data?.watchlists[0]?.id);
        toast.show({ message: `${symbol} added to your watchlist` });
      }
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    } finally {
      setWatching(false);
    }
  };

  const q = quoteApi.data;
  const unknown = quoteApi.error && !q;

  return (
    <div className="flex flex-col gap-6">
      <header className="glass flex flex-col gap-4 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="ticker text-h4">{symbol}</h1>
          {/* The name has a line of its own on a phone, so its length never moves what's below. */}
          {q ? q.shortName && q.shortName !== symbol && <span className="order-last basis-full text-body-sm text-fg-2 md:order-none md:basis-auto">{q.shortName}</span>
            : !unknown && <span className="order-last flex h-5 basis-full items-center md:order-none md:basis-auto"><Skeleton className="w-44" /></span>}
          <span className="pill text-fg-2">{info.assetClass}</span>
          {(info.exchange || q) && (
            <span className="text-caption text-fg-3">{[info.exchange, q ? currency : null].filter(Boolean).join(' · ')}</span>
          )}
        </div>

        {unknown ? (
          <ErrorState error={quoteApi.error} title={`No market data for ${symbol}`} onRetry={quoteApi.reload} />
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              {q && price === null ? <p className="text-h3 text-warn">{UNAVAILABLE}</p> : q ? (
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Price value={price} currency={currency} announce className="text-silver text-figure tabular md:text-[56px] md:leading-[60px]" />
                  <Change pct={q.regularMarketChangePercent}
                          amount={price != null && q.previousClose ? price - normalizeQuote({ ...q, regularMarketPrice: q.previousClose }).price! : null}
                          currency={currency} digits={price != null ? priceDigits(price) : undefined} className="basis-full text-body md:basis-auto" />
                </div>
              ) : <div className="flex h-[72px] items-center md:h-[60px]"><Skeleton className="h-9 w-56" /></div>}
              <div className="flex min-h-[22px] flex-wrap items-center gap-3">
                <Session symbol={symbol} tradedAt={q?.regularMarketTime} />
                {/* Once a refresh has failed the price is older than its usual delay, and the note below says from when. */}
                {q && (q.stale || !quoteApi.error) && <DataChip stale={q.stale}>{q.stale ? `Old price${priceTime(q) ? `, from ${priceTime(q)}` : ''}` : `Yahoo · ${info.delay}`}</DataChip>}
              </div>
              <StaleNote state={quoteApi} />
            </div>
            <div className="flex w-full flex-wrap gap-2 lg:w-auto [&>button]:grow [&>button]:px-3 sm:[&>button]:grow-0 sm:[&>button]:px-5">
              <Button variant="secondary" onClick={toggleWatch} loading={watching} disabled={!listsApi.data && !listsApi.error}>
                {holding.length ? 'Remove from watchlist' : 'Add to watchlist'}
              </Button>
              <Button variant="paper" onClick={() => setTicketOpen(true)} disabled={!q || price === null}>Paper trade</Button>
            </div>
          </div>
        )}
      </header>

      <LinkTabs label="Symbol sections" exact
                tabs={TABS.map((t) => ({ href: t.id === 'overview' ? `/s/${enc}` : `/s/${enc}?tab=${t.id}`, label: t.label }))} />

      {!unknown && (
        <div className="min-h-[50vh]">
          {tab === 'overview' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              <ChartPanel symbol={symbol} currency={quotedIn} levels={levels} />
              <div className="flex flex-col gap-4">
                <StaleNote state={quantApi} />
                {quantApi.error && !quantApi.data ? (
                  <ErrorState error={quantApi.error} title="Couldn't load the trade plan" onRetry={quantApi.reload} />
                ) : (
                  <PlanSummary quant={quantApi.data} loading={quantApi.loading && !quantApi.data} currency={quotedIn} size={size} sizing={sizing} baseCurrency={base ?? currency}
                               riskPct={riskPct}
                               onTrade={() => setTicketOpen(true)} canTrade={Boolean(q && price !== null)} assetClass={info.assetClass} />
                )}
                <KeyStats symbol={symbol} quote={q} currency={quotedIn} />
              </div>
            </div>
          )}
          {tab === 'plan' && (
            quantApi.loading && !quantApi.data ? <LoadingBlock lines={8} label="Loading plan" />
              : quantApi.error && !quantApi.data ? <ErrorState error={quantApi.error} onRetry={quantApi.reload} />
              : (
                <div className="flex flex-col gap-4">
                  <StaleNote state={quantApi} />
                  <PlanDetail quant={quantApi.data} ml={mlApi} currency={quotedIn} />
                </div>
              )
          )}
          {tab === 'desk' && <DeskTab symbol={symbol} />}
          {tab === 'backtest' && <BacktestTab symbol={symbol} currency={currency} />}
          {tab === 'fundamentals' && <FundamentalsTab symbol={symbol} currency={currency} />}
          {tab === 'news' && (
            newsApi.loading && !newsApi.data ? <LoadingBlock lines={6} label="Loading news" />
              : newsApi.error && !newsApi.data ? <ErrorState error={newsApi.error} onRetry={newsApi.reload} />
              : (
                <div className="flex flex-col gap-4">
                  <StaleNote state={newsApi} />
                  <NewsIntelPanel data={newsApi.data} />
                </div>
              )
          )}
        </div>
      )}

      <p className="text-caption text-fg-3 lg:hidden">Paper trading. Educational, not investment advice.</p>

      <OrderTicket open={ticketOpen} onClose={() => setTicketOpen(false)} symbol={symbol} price={price}
                   delay={quoteApi.error || q?.stale ? null : info.delay} currency={currency} fx={fx} riskPct={riskPct}
                   planStop={levels?.stop_loss && levels.side !== 'short' ? levels.stop_loss * unit : null} shortPlan={levels?.side === 'short'}
                   fractional={fractional} />
    </div>
  );
}

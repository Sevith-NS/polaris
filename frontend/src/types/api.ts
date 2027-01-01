/** Shapes returned by the Polaris API's user-data routes. Money arrives as strings. */

export type Market = 'india' | 'us' | 'europe' | 'asia' | 'crypto' | 'fx' | 'commodities' | 'bonds';

export type Profile = {
  id: string;
  plan: 'free' | 'pro';
  base_currency: string;
  risk_per_trade_pct: string;
  markets: Market[];
  onboarded: boolean;
  onboarded_at: string | null;
  created_at: string;
};

export type SyncStatus = 'connected' | 'syncing' | 'needs_reconnect' | 'error';

/** Brokers Polaris can read from (flint_api/brokers). */
export type BrokerName = 'zerodha' | 'upstox' | 'groww' | 'angel' | 'fyers' | 'dhan' | 'indmoney' | 'binance';

/** oauth: the broker's own login page. keys: the user pastes a read-only token or API key. */
export type BrokerAuth = 'oauth' | 'keys';

export type BrokerField = { name: string; label: string; secret: boolean };

/** Paper accounts take simulated orders; real ones mirror a broker, read-only. */
export type Account = {
  id: string;
  name: string;
  kind: 'paper' | 'real';
  currency: string;
  /** Null for real accounts. */
  starting_cash: string | null;
  created_at: string;
  broker: BrokerName | null;
  sync: { connection_id: string; status: SyncStatus; last_synced_at: string | null } | null;
};

export type BrokerConnection = {
  id: string;
  broker: BrokerName;
  label: string;
  auth: BrokerAuth;
  currency: string;
  broker_user_id: string;
  broker_user_name: string | null;
  status: SyncStatus;
  /** The real account this connection appears as in /api/accounts (same id). */
  account_id: string;
  token_expires_at: string;
  connected_at: string;
  /** When this browser forgets the connection and its keys, as the user chose. */
  kept_until: string;
  /** Kept only until the browser closes. */
  session_only: boolean;
  last_error: string | null;
  scopes: string[];
};

/** How long to keep a connection, like a GitHub token's expiration. */
export type BrokerKeep = 'session' | 'token' | '7d' | '30d' | '90d' | 'custom';

export type BrokersResponse = {
  connections: BrokerConnection[];
  max_keep_days: number;
  available: {
    broker: BrokerName; label: string; markets: string[]; configured: boolean;
    /** oauth: the user's own broker-app keys. keys: a pasted read-only token or key. */
    auth: BrokerAuth; fields: BrokerField[]; help: string; help_url: string;
    /** Polaris's callback path, to save as the broker app's Redirect URL (oauth only). */
    callback_path: string | null;
  }[];
};

/** One symbol of a broker watchlist: held quantity and today's net position, live from the broker. */
export type BrokerWatchlistItem = {
  symbol: string;
  broker_symbol: string;
  exchange: string;
  held: string | null;
  position: string | null;
};

/** Read-only, one per broker connection; separate from the user's own watchlists. */
export type BrokerWatchlist = { connection: BrokerConnection; as_of: string; items: BrokerWatchlistItem[] };

/** One holding of a real account, live from the broker. Money fields are decimal strings; cost and
 * P&L are null where the broker keeps no cost (crypto balances), value where no price is available. */
export type HoldingRow = {
  symbol: string;
  broker_symbol: string;
  exchange: string;
  isin: string | null;
  quantity: string;
  currency: string;
  avg_price: string | null;
  last_price: string | null;
  market_value: string | null;
  invested: string | null;
  unrealized_pnl: string | null;
  unrealized_pnl_pct: string | null;
  day_change_pct: string | null;
  fx_rate: string | null;
  /** In the user's base currency; null when the FX rate is unavailable. */
  market_value_base: string | null;
  price_unavailable: boolean;
  /** Shares bought with the broker's money (Zerodha's margin funding). Null when none, or not reported. */
  margin_funded_quantity: string | null;
};

export type HoldingsResponse = {
  account: { id: string; name: string; kind: 'real'; currency: string };
  /** When the holdings were read live from the broker. */
  as_of: string | null;
  base_currency: string;
  /** The rate behind `fx_rate`, for each currency in the rows other than the base. Missing from an older API. */
  fx?: Record<string, { rate: string | null; as_of: string | null; source: string }>;
  holdings: HoldingRow[];
  /** Held at the broker, but in rows Polaris couldn't read. */
  not_shown: string[];
  /** Over the holdings with a price. `left_out` names the ones without. */
  totals: { market_value: string | null; invested: string | null; unrealized_pnl: string | null;
            unrealized_pnl_pct: string | null; market_value_base: string | null; left_out: string[] };
};

export type PositionRow = {
  symbol: string;
  quantity: string;
  currency: string;
  avg_cost: string;
  cost_basis: string;
  realized_pnl: string;
  last_price: string | null;
  fx_rate: string | null;
  market_value: string | null;
  unrealized_pnl: string | null;
  price_unavailable: boolean;
};

export type PositionsResponse = {
  account: { id: string; name: string; currency: string; starting_cash: string };
  cash: string;
  realized_pnl: string;
  positions: PositionRow[];
};

export type Fill = {
  id: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: string;
  price: string;
  currency: string;
  fx_rate: string;
  fee: string;
  stop_price: string | null;
  note: string | null;
  filled_at: string;
};

export type OrderResult = {
  fill_id: string;
  duplicate: boolean;
  symbol?: string;
  side?: 'buy' | 'sell';
  quantity?: string;
  price?: string;
  currency?: string;
  filled_at?: string;
  /** Null when the exchange's hours aren't known. Missing on a repeat of an order already placed. */
  market_closed?: boolean | null;
  /** When the market last traded at this price. */
  price_as_of?: string | null;
};

export type Watchlist = { id: string; name: string; created_at: string; symbols: string[] };

export type Quote = {
  symbol: string;
  shortName?: string;
  longName?: string;
  currency?: string | null;
  regularMarketPrice?: number;
  previousClose?: number | null;
  /** Null when the close before isn't known, so the day's change isn't either. */
  regularMarketChangePercent?: number | null;
  regularMarketVolume?: number;
  /** When it last traded, in seconds since 1970. */
  regularMarketTime?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  stale?: boolean;
  /** Set when no price could be had for this symbol (batch quotes). */
  error?: string;
  /** Yahoo has no such symbol, as opposed to a price that is down for now. */
  unknown?: boolean;
};

/** GET /api/quotes?symbols=A,B: quotes and a month of daily closes, keyed by symbol. */
export type QuotesResponse = { quotes: Record<string, Quote>; closes: Record<string, number[]> };

export type SearchResult = {
  symbol: string;
  shortname?: string;
  longname?: string;
  quoteType?: string;
  exchDisp?: string;
  exchange?: string;
};


/** One index or sector row from /api/markets/pulse. */
export type PulseRow = {
  symbol: string;
  name: string;
  price: number;
  change: number | null;
  change_pct: number;
  spark: number[];
  as_of: string | null;
};

export type MarketPulse = {
  market: 'in' | 'us';
  label: string;
  currency: string;
  session: { state: 'open' | 'closed'; hours: string; note: string };
  indices: PulseRow[];
  /** Counts over `universe`, which always names what was counted. */
  breadth: {
    universe: string;
    advancing: number;
    declining: number;
    unchanged: number;
    priced: number;
    scanned: number;
    coverage_pct: number;
    partial: boolean;
    as_of: string | null;
  };
  sectors: PulseRow[];
  missing: string[];
  source: string;
  computed_at: string;
};

/** GET /api/markets/moves?market=in|us: the day's move of every large company in one market. */
export type MarketMoves = {
  market: 'in' | 'us';
  /** Who was counted: "NIFTY 500", or "48 large US companies". */
  universe: string;
  /** The day the moves belong to. */
  as_of: string | null;
  scanned: number;
  priced: number;
  /** Still filling: some of them have no price yet. */
  partial: boolean;
  /** Symbol and percent. */
  moves: [string, number][];
  biggest: { symbol: string; name: string; price: number; currency: string; change_pct: number }[];
};

/** Who a symbol is. Sectors and industries are Yahoo's, null when it has none (a fund, a coin) or nobody knows. */
export type Company = { name: string; kind: string | null; sector: string | null; industry: string | null };

/** GET /api/companies?symbols=A,B */
export type CompaniesResponse = { companies: Record<string, Company>; missing: string[] };

export type FxQuote = {
  pair: string;
  base: string;
  quote: string;
  rate: number;
  source: string;
  as_of: string | null;
  stale: boolean;
};


export type AlertKind = 'price_above' | 'price_below' | 'move_pct';
export type AlertStatus = 'active' | 'paused' | 'triggered';

export type Alert = {
  id: string;
  symbol: string;
  kind: AlertKind;
  /** Decimal string: a price, or a percentage for move_pct. */
  threshold: string;
  status: AlertStatus;
  note: string | null;
  /** Price when the alert was created, when one was available. */
  reference_price: string | null;
  created_at: string;
  triggered_at: string | null;
  last_checked_at: string | null;
};

export type AlertFiring = {
  id: string;
  alert_id: string;
  symbol: string;
  kind: AlertKind;
  threshold: string;
  price: string;
  change_pct: string | null;
  fired_at: string;
  seen: boolean;
};

export type PerformancePeriod = '1m' | '3m' | '6m' | '1y' | 'ytd' | 'all';

/** GET /api/accounts/{id}/performance. `index` is growth of 100 from `start`. */
export type Performance = {
  account_id: string;
  kind: 'paper' | 'real';
  currency: string;
  period: PerformancePeriod;
  start: string | null;
  end: string | null;
  method: string;
  twr_pct: number | null;
  xirr_pct: number | null;
  xirr_note: string | null;
  series: { date: string; value: number; index: number }[];
  benchmark: { symbol: string; name: string; return_pct: number | null; series: { date: string; index: number }[] } | null;
};

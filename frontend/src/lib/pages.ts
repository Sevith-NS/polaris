/** A page of the app, as search lists it. `words` are other names people look for it under. */
export type Page = { label: string; href: string; section?: string; words: string[] };

export const PAGES: Page[] = [
  { label: 'Home', href: '/home', words: ['dashboard', 'overview', 'today'] },
  { label: 'Markets', href: '/markets', words: ['indices', 'indexes', 'sectors', 'breadth'] },
  { label: 'Movers', href: '/markets/movers', section: 'Markets', words: ['gainers', 'losers'] },
  { label: 'Ideas', href: '/markets/ideas', section: 'Markets', words: ['discover', 'setups'] },
  { label: 'Levels', href: '/markets/levels', section: 'Markets', words: ['support', 'resistance'] },
  { label: 'Screens', href: '/markets/screens', section: 'Markets', words: ['screener', 'scanner', 'filters'] },
  { label: 'Portfolio', href: '/portfolio', words: ['holdings', 'positions', 'investments'] },
  { label: 'Performance', href: '/portfolio/performance', section: 'Portfolio', words: ['returns', 'growth', 'benchmark'] },
  { label: 'Activity', href: '/portfolio/activity', section: 'Portfolio', words: ['orders', 'trades', 'history', 'transactions'] },
  { label: 'Risk', href: '/portfolio/risk', section: 'Portfolio', words: ['volatility', 'drawdown'] },
  { label: 'Journal', href: '/portfolio/journal', section: 'Portfolio', words: ['desk notes', 'diary'] },
  { label: 'Allocation', href: '/portfolio/allocation', section: 'Portfolio', words: ['weights', 'diversification', 'rebalance'] },
  { label: 'Watchlists', href: '/watchlists', words: ['watch list', 'favourites', 'favorites'] },
  { label: 'News', href: '/news', words: ['headlines', 'articles', 'stories'] },
  { label: 'Alerts', href: '/alerts', words: ['price alerts', 'notifications'] },
  { label: 'Institutions', href: '/institutions', words: ['ownership', 'who owns', 'big money', 'whales', 'hedge funds', 'owners', '13f', 'insiders', 'insider trading', 'directors', 'indian stocks'] },
  { label: 'Order book', href: '/institutions/order-book', section: 'Institutions', words: ['market depth', 'bids and asks', 'coins', 'crypto', 'liquidity'] },
  { label: 'FII and DII', href: '/institutions/fii-dii', section: 'Institutions', words: ['india', 'foreign investors', 'foreign money', 'fpi', 'mutual funds', 'sip', 'ipo', 'rupee', 'sebi', 'rbi'] },
  { label: 'Short interest', href: '/institutions/short-interest', section: 'Institutions', words: ['bets on a fall', 'hedge funds', 'short selling', 'short sellers', 'shorts', 'futures', 'leverage', 'borrowing'] },
  { label: 'Global flows', href: '/institutions/global-flows', section: 'Institutions', words: ['world', 'map', 'capital flows', 'treasury bonds', 'japan', 'gold', 'central banks', 'fed', 'auctions'] },
  { label: 'Your fund', href: '/fund', words: ['run a hedge fund', 'hedge fund', 'replay', 'scenarios', 'true stories', '2008', 'pound', 'satyam', 'crisis', 'simulator', 'game'] },
  { label: 'Learn', href: '/learn', words: ['lessons', 'education', 'how institutions invest', 'hedge funds'] },
  { label: 'Settings', href: '/settings', words: ['preferences', 'account', 'profile', 'base currency'] },
  { label: 'Brokers', href: '/settings#brokers-h', section: 'Settings', words: ['connections', 'connect a broker'] },
];

const tidy = (query: string) => query.trim().toLowerCase();
/** `query` is the start of the name, or of a later word in it. */
const starts = (name: string, query: string) => ` ${name.toLowerCase()}`.includes(` ${query}`);

/** Pages found by the start of a word, their own names first. All of them for an empty box. */
export function matchPages(query: string): Page[] {
  const q = tidy(query);
  if (!q) return PAGES;
  const named = PAGES.filter((p) => starts(p.label, q));
  return [...named, ...PAGES.filter((p) => !named.includes(p) && p.words.some((w) => starts(w, q)))];
}

/** Whether the text is a page's whole name, so it means the page and not a ticker spelled the same. */
export const isPageName = (query: string) => PAGES.some((p) => p.label.toLowerCase() === tidy(query));

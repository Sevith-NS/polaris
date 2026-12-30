import { direction, formatMoney, formatPct } from './format';

/*
 * The star map on Home, in plain numbers. Each holding is a star placed by
 * today's move. Everything that has to be right is here, away from the drawing:
 * which sector a star belongs to, what the sentences say, and how much of one
 * wild move counts.
 */

export type Star = {
  id: string;
  symbol: string;
  name: string;
  /** Yahoo's sector and industry. Null when nobody says. */
  sector: string | null;
  industry: string | null;
  /** The market it is measured against, or null when it has none (a coin, a fund). */
  market: string | null;
  /** What it is worth now, in the currency of the whole page. */
  value: number;
  /** Today's change in percent, and in money. Null when there is no price for today. */
  move: number | null;
  gain: number | null;
  /** Its place in the order, when its size changes too often to go by. The highest comes first. */
  rank?: number;
};

export type MarketLine = { id: string; name: string; move: number };

/** `label` is null for a holding whose sector nobody knows, and `words` is then its own name. */
export type Sector = { key: string; label: string | null; words: string; stars: Star[]; weight: number };

// Yahoo's names, in the words people use. `words` goes inside a sentence.
const SECTORS: Record<string, { label: string; words: string }> = {
  'Financial Services': { label: 'Financials', words: 'financial stocks' },
  Technology: { label: 'Tech', words: 'tech stocks' },
  Healthcare: { label: 'Health care', words: 'health care stocks' },
  Energy: { label: 'Energy', words: 'energy stocks' },
  'Consumer Cyclical': { label: 'Consumer', words: 'consumer stocks' },
  'Consumer Defensive': { label: 'Everyday goods', words: 'everyday goods stocks' },
  'Communication Services': { label: 'Telecom and media', words: 'telecom and media stocks' },
  Industrials: { label: 'Industrials', words: 'industrial stocks' },
  'Basic Materials': { label: 'Materials', words: 'materials stocks' },
  Utilities: { label: 'Utilities', words: 'utility stocks' },
  'Real Estate': { label: 'Property', words: 'property stocks' },
  CRYPTOCURRENCY: { label: 'Crypto', words: 'crypto' },
  ETF: { label: 'Funds', words: 'funds' },
  MUTUALFUND: { label: 'Funds', words: 'funds' },
};

/** A sector in the words people use, or null for one nobody knows. */
export const sectorLabel = (sector: string | null): string | null => SECTORS[sector ?? '']?.label ?? null;

const weight = (star: Star) => star.rank ?? star.value;
export const largestFirst = (a: Star, b: Star) => weight(b) - weight(a);

/** The same list with its markets taking turns, each in its own order. */
export function byTurns<T extends { market: string }>(list: T[]): T[] {
  const seen = new Map<string, number>();
  return list.map((item) => {
    const turn = seen.get(item.market) ?? 0;
    seen.set(item.market, turn + 1);
    return { item, turn };
  }).sort((a, b) => a.turn - b.turn).map(({ item }) => item);
}

/** Stars by sector, the largest sector first and the largest holding first inside each. A star with no known sector stands alone. */
export function sectorsOf(stars: Star[]): Sector[] {
  const groups = new Map<string, Star[]>();
  for (const star of [...stars].sort(largestFirst)) {
    const known = star.sector !== null && star.sector in SECTORS;
    const key = known ? SECTORS[star.sector!].label : `own:${star.id}`;
    groups.set(key, [...(groups.get(key) ?? []), star]);
  }
  return [...groups].map(([key, own]) => {
    const banks = own.every((s) => s.industry?.startsWith('Banks'));
    const { label, words } = banks ? { label: 'Banks', words: 'banks' }
      : SECTORS[own[0].sector ?? ''] ?? { label: null, words: own[0].name };
    return { key, label, words, stars: own, weight: own.reduce((sum, s) => sum + weight(s), 0) };
  }).sort((a, b) => b.weight - a.weight);
}

const PARTS: [number, string][] = [
  [1 / 10, 'about a tenth'], [1 / 4, 'about a quarter'], [1 / 3, 'about a third'], [1 / 2, 'about half'],
  [2 / 3, 'about two thirds'], [3 / 4, 'about three quarters'], [9 / 10, 'most of it'], [1, 'almost all of it'],
];
const part = (share: number) => PARTS.reduce((best, p) => (Math.abs(p[0] - share) < Math.abs(best[0] - share) ? p : best))[1];
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * One plain sentence about the day, worked out from the numbers on the page and
 * never written by a model: how much, what did it, and what pulled the other way.
 * `day` names a finished session ("Friday"). Without it the day is today.
 * `paper` is for simulated money, which is never called yours without that word.
 */
export function daySentence(stars: Star[], currency: string, day?: string, paper = false): string | null {
  const moved = stars.filter((s): s is Star & { move: number; gain: number } => s.move !== null && s.gain !== null);
  if (!moved.length) return null;
  const total = moved.reduce((sum, s) => sum + s.gain, 0);
  const value = moved.reduce((sum, s) => sum + s.value, 0);
  const up = total > 0;

  // One entry per sector, or per holding when it is the only one in its sector.
  const parts = sectorsOf(moved).map((g) => ({
    name: g.stars.length > 1 ? g.words : g.stars[0].name,
    gain: g.stars.reduce((sum, s) => sum + (s.gain ?? 0), 0),
  })).sort((a, b) => (up ? b.gain - a.gain : a.gain - b.gain)); // what drove the day comes first
  const lead = parts[0];
  const against = parts[parts.length - 1];
  const sum = (sign: 1 | -1) => parts.reduce((all, p) => all + Math.max(0, p.gain * sign), 0);
  const rose = sum(1);
  const fell = sum(-1);

  if (Math.abs(total) < value * 0.0005) {
    const flat = `Your ${paper ? 'paper portfolio' : 'holdings'} barely moved ${day ? `on ${day}` : 'today'}.`;
    if (Math.min(rose, fell) < value * 0.002) return flat;
    const [winner, loser] = up ? [lead, against] : [against, lead];
    const [rise, drop] = [winner.gain, -loser.gain];
    if (Math.min(rise, drop) / Math.max(rise, drop) >= 0.8) return `${flat} ${capital(winner.name)} rose, and ${loser.name} fell by about as much.`;
    return drop > rise ? `${flat} ${capital(loser.name)} fell most, and ${winner.name} rose most.` : `${flat} ${capital(winner.name)} rose most, and ${loser.name} fell most.`;
  }

  const amount = formatMoney(Math.abs(total), currency, Math.abs(total) < 100 ? 2 : 0);
  const way = `${up ? 'up' : 'down'} ${amount}`;
  const opening = day ? `${paper ? 'Your paper portfolio' : 'You'} finished ${day} ${way}.`
    : `${paper ? 'Your paper portfolio is' : 'You’re'} ${way} today.`;
  if (moved.length === 1) {
    const [only] = moved;
    return `${opening} ${only.name} ${up ? 'rose' : 'fell'} ${formatPct(Math.abs(only.move)).slice(1)}.`;
  }

  const driving = up ? rose : fell;
  const share = Math.abs(lead.gain) / driving;
  const work = up ? 'the lifting' : 'the damage';
  const did = share > 0.995 ? `did all of ${work}` : share > 0.85 ? `did nearly all of ${work}`
    : share >= 0.5 ? `did most of ${work}` : up ? 'helped most' : 'hurt most';
  const back = (up ? -against.gain : against.gain) / driving;
  const pushback = back >= 0.1 ? `, and ${against.name} ${up ? 'gave' : 'won'} back ${part(back)}` : '';
  return `${opening} ${capital(lead.name)} ${did}${pushback}.`;
}

/** How many holdings did better than their own market. Ones with no market, or no price today, aren't counted. */
export function aheadOfMarket(stars: Star[], markets: MarketLine[]): { ahead: number; of: number } {
  const measured = stars.flatMap((s) => {
    const market = markets.find((m) => m.id === s.market);
    return market && s.move !== null ? [s.move > market.move] : [];
  });
  return { ahead: measured.filter(Boolean).length, of: measured.length };
}

/**
 * The most that a move counts for in the drawing. One far beyond the rest would
 * press all the others against the horizon, so it stands at this height, next to
 * its real number. With fewer than five moves there's no rest, and all of them count.
 */
export function limitOf(moves: number[]): number {
  const sizes = moves.map(Math.abs).sort((a, b) => a - b);
  return sizes.length < 5 ? Infinity : Math.max(3, 4 * sizes[Math.floor(0.75 * (sizes.length - 1))]);
}

/** One piece of a sentence, and which way it went when that has a colour. */
export type Part = { text: string; move?: 'up' | 'down' };

/**
 * The two that moved furthest, so nobody has to compare 12 numbers: "Microsoft rose
 * most, and Airtel fell most." One without a name in the sky isn't in here, because
 * nobody could find it there.
 */
export function mostInWords(stars: Star[], named: { id: string }[]): Part[] {
  const went = (way: Part['move']) => stars.filter((s) => s.move !== null && direction(s.move) === way);
  const parts: Part[] = [];
  if (went('up').length + went('down').length < 2) return parts;
  for (const way of ['up', 'down'] as const) {
    const [first, ...others] = went(way).sort((a, b) => Math.abs(b.move!) - Math.abs(a.move!) || largestFirst(a, b));
    if (!first || !named.some((s) => s.id === first.id)) continue;
    const who = `${others.length ? '' : 'only '}${first.name} `;
    parts.push({ text: parts.length ? `, and ${who}` : capital(who) }, { text: way === 'up' ? 'rose' : 'fell', move: way });
    if (others.length) parts.push({ text: ' most' });
  }
  return parts.length ? [...parts, { text: '.' }] : [];
}

/** How many somebody has in all, and whether it's paper money. */
type Owned = { held?: number; paper?: boolean };

/**
 * "6 of your 12 holdings are" whatever `state` says. When more are `held` than
 * could be counted, it doesn't call the smaller number all of them. Null when
 * there was nothing to count.
 */
export function countSentence(count: number, of: number, state: string, { held = of, paper = false }: Owned = {}): string | null {
  if (!of) return null;
  const some = held > of;
  const one = paper ? 'paper position' : 'holding';
  if (of === 1) return `${some ? `The one ${one} we can check` : `Your ${one}`} ${count ? 'is' : 'isn’t'} ${state}.`;
  const who = count === of ? `${of === 2 ? 'Both' : `All ${of}`} of ${some ? `the ${one}s we can check` : `your ${one}s`} are`
    : `${count || 'None'} of ${some ? `the ${of} ${one}s we can check` : `your ${of} ${one}s`} ${count > 1 ? 'are' : 'is'}`;
  return `${who} ${state}.`;
}

/** "6 of your 12 holdings are ahead of their own market." Null when none could be compared. */
export const aheadSentence = ({ ahead, of }: { ahead: number; of: number }, market: string, owned?: Owned): string | null =>
  countSentence(ahead, of, `ahead of ${market}`, owned);

/** The same plain fact for someone with no holdings yet, about companies that aren't theirs. */
export function companySentence(stars: Star[], day?: string): string | null {
  const moved = stars.filter((s): s is Star & { move: number } => s.move !== null).sort((a, b) => b.move - a.move);
  if (!moved.length) return null;
  const up = moved.filter((s) => s.move > 0).length;
  const { name, move } = moved[0];
  if (moved.length === 1) {
    const way = move > 0 ? 'up' : move < 0 ? 'down' : 'unchanged';
    return day ? `${name} finished ${day} ${way}.` : `${name} is ${way} today.`;
  }
  const these = `of these ${moved.length} large companies`;
  if (!up) return day ? `None ${these} finished ${day} up. ${name} fell least.` : `None ${these} is up today. ${name} has fallen least.`;
  return day ? `${up} ${these} finished ${day} up. ${name} was furthest ahead.`
    : `${up} ${these} ${up === 1 ? 'is' : 'are'} up today. ${name} is furthest ahead.`;
}

/** A fixed spot between 0 and 1 for each id, so a dot keeps its height from one visit to the next. */
export function scatter(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
}

/** The four-pointed star of a market on Home, and of the stock in the middle of Ownership. */
export const poleStar = (x: number, y: number, r: number) =>
  `M${x} ${y - r * 1.35}L${x + r * 0.14} ${y - r * 0.14}L${x + r * 0.78} ${y}L${x + r * 0.14} ${y + r * 0.14}L${x} ${y + r * 0.95}`
  + `L${x - r * 0.14} ${y + r * 0.14}L${x - r * 0.78} ${y}L${x - r * 0.14} ${y - r * 0.14}Z`;

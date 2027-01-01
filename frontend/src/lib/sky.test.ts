import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aheadOfMarket, aheadSentence, byTurns, companySentence, daySentence, limitOf, mostInWords, scatter, sectorsOf, type Star } from './sky';

/** What a holding of `value` that moved `move` percent today added in money. */
const gain = (value: number, move: number) => value - value / (1 + move / 100);
const star = (name: string, sector: string | null, value: number, move: number | null, more: Partial<Star> = {}): Star => ({
  id: name, symbol: name.toUpperCase(), name, sector, industry: null, market: 'in',
  value, move, gain: move === null ? null : gain(value, move), ...more,
});
const bank = { industry: 'Banks - Regional' };

const PORTFOLIO: Star[] = [
  star('HDFC Bank', 'Financial Services', 110473, 2.14, bank),
  star('ITC', 'Consumer Defensive', 89892, 0.24),
  star('Infosys', 'Technology', 79410, -1.18),
  star('Reliance', 'Energy', 69684.75, 0.62),
  star('ICICI Bank', 'Financial Services', 55666, 1.72, bank),
  star('Sun Pharma', 'Healthcare', 53464.5, -0.86),
  star('L&T', 'Industrials', 48628.8, 0.95),
  star('Airtel', 'Communication Services', 45864.5, 0.41),
  star('TCS', 'Technology', 44940, -1.42),
  star('Nvidia', 'Technology', 128898.43, -0.74, { market: 'us' }),
  star('Apple', 'Technology', 95464.51, 0.35, { market: 'us' }),
  star('Microsoft', 'Technology', 91187.46, 0.28, { market: 'us' }),
];

test('the sentence says how the day went, who did it, and who took some back', () => {
  assert.equal(daySentence(PORTFOLIO, 'INR'),
    'You’re up ₹2,113 today. Banks did most of the lifting, and tech stocks gave back about half.');
});

test('a losing day reads the other way round', () => {
  const flipped = PORTFOLIO.map((s) => ({ ...s, move: -s.move!, gain: -s.gain! }));
  assert.equal(daySentence(flipped, 'INR'),
    'You’re down ₹2,113 today. Banks did most of the damage, and tech stocks won back about half.');
});

test('a finished session is named, so Friday never reads as today', () => {
  assert.match(daySentence(PORTFOLIO, 'INR', 'Friday')!, /^You finished Friday up ₹2,113\. Banks/);
  assert.equal(daySentence([star('TCS', 'Technology', 200000, 0.01)], 'INR', 'Friday'), 'Your holdings barely moved on Friday.');
});

test('a small pushback is left out, and so is one that isn’t there', () => {
  const rise = [star('HDFC Bank', 'Financial Services', 100000, 2, bank), star('ICICI Bank', 'Financial Services', 100000, 1, bank)];
  assert.equal(daySentence([...rise, star('ITC', 'Consumer Defensive', 10000, -1)], 'INR'), 'You’re up ₹2,850 today. Banks did all of the lifting.');
  assert.equal(daySentence([...rise, star('ITC', 'Consumer Defensive', 100000, 0)], 'INR'), 'You’re up ₹2,951 today. Banks did all of the lifting.');
});

test('what was given back is put in words that are close to the real share', () => {
  const back = (move: number) => daySentence([star('ITC', null, 100000, 5), star('Airtel', null, 100000, move)], 'INR')!.split('gave back ')[1];
  const words = [-0.5, -1.2, -1.7, -2.4, -3.2, -3.7, -4.1].map(back);
  assert.deepEqual(words, ['about a tenth.', 'about a quarter.', 'about a third.', 'about half.', 'about two thirds.', 'about three quarters.', 'most of it.']);
});

test('when nobody dominates, the biggest helper is only called the biggest', () => {
  const even = [star('Reliance', 'Energy', 1000, 3), star('L&T', 'Industrials', 1000, 2.9), star('Airtel', 'Communication Services', 1000, 2.8)];
  assert.equal(daySentence(even, 'INR'), 'You’re up ₹84.55 today. Reliance helped most.');
});

test('a sector with one holding is called by that holding’s name, and an unknown sector too', () => {
  assert.match(daySentence([star('Airtel', 'Communication Services', 1000, 3), star('ITC', null, 1000, 0.1)], 'INR')!, /Airtel did nearly all of the lifting\.$/);
  assert.match(daySentence([star('ITC', null, 1000, 3), star('Zomato', null, 1000, -2)], 'INR')!, /ITC did all of the lifting, and Zomato gave back about two thirds\.$/);
});

test('a day that cancels out says so instead of naming a tiny gain', () => {
  const level = [star('HDFC Bank', 'Financial Services', 100000, 1, bank), star('ICICI Bank', 'Financial Services', 100000, 1, bank), star('TCS', 'Technology', 200000, -0.99)];
  assert.equal(daySentence(level, 'INR'), 'Your holdings barely moved today. Banks rose, and TCS fell by about as much.');
  assert.equal(daySentence([star('TCS', 'Technology', 200000, 0.01)], 'INR'), 'Your holdings barely moved today.');
});

test('two moves are only called about as large when they are', () => {
  // Three holdings gained about ₹900 each, and it took all of them to make up for TCS.
  const quiet = [star('L&T', 'Industrials', 100000, 0.95), star('Reliance', 'Energy', 100000, 0.9), star('Sun Pharma', 'Healthcare', 100000, 0.9), star('TCS', 'Technology', 100000, -2.65)];
  assert.equal(daySentence(quiet, 'INR'), 'Your holdings barely moved today. TCS fell most, and L&T rose most.');
  const close = (move: number) => daySentence([star('L&T', 'Industrials', 100000, 1), star('ITC', 'Consumer Defensive', 100000, 0.25), star('TCS', 'Technology', 100000, move)], 'INR')!;
  assert.match(close(-1.2), /L&T rose, and TCS fell by about as much\.$/);
  assert.match(close(-1.3), /TCS fell most, and L&T rose most\.$/);
});

test('paper money is always called paper', () => {
  assert.equal(daySentence(PORTFOLIO, 'INR', undefined, true),
    'Your paper portfolio is up ₹2,113 today. Banks did most of the lifting, and tech stocks gave back about half.');
  assert.match(daySentence(PORTFOLIO, 'INR', 'Friday', true)!, /^Your paper portfolio finished Friday up ₹2,113\. Banks/);
  assert.equal(daySentence([star('TCS', 'Technology', 200000, 0.01)], 'INR', 'Friday', true), 'Your paper portfolio barely moved on Friday.');
});

test('one holding is one plain fact', () => {
  assert.equal(daySentence([star('HDFC Bank', 'Financial Services', 110473, 2.14, bank)], 'INR'), 'You’re up ₹2,315 today. HDFC Bank rose 2.14%.');
  assert.equal(daySentence([star('Apple', 'Technology', 1000, -1)], 'USD'), 'You’re down $10.10 today. Apple fell 1.00%.');
});

test('holdings with no change today are left out, and with none left there is no sentence', () => {
  assert.equal(daySentence([], 'INR'), null);
  assert.equal(daySentence([star('ITC', 'Consumer Defensive', 1000, null)], 'INR'), null);
  assert.match(daySentence([...PORTFOLIO, star('Unlisted', null, 9e9, null)], 'INR')!, /^You’re up ₹2,113 today/);
});

test('sectors come largest first, and so do the holdings inside them', () => {
  const groups = sectorsOf(PORTFOLIO);
  assert.deepEqual(groups.map((g) => g.label),
    ['Tech', 'Banks', 'Everyday goods', 'Energy', 'Health care', 'Industrials', 'Telecom and media']);
  assert.deepEqual(groups[0].stars.map((s) => s.name), ['Nvidia', 'Apple', 'Microsoft', 'Infosys', 'TCS']);
});

test('banks are only called banks when all of them are', () => {
  const [group] = sectorsOf([star('HDFC Bank', 'Financial Services', 2, 1, bank), star('LIC', 'Financial Services', 1, 1, { industry: 'Insurance - Life' })]);
  assert.equal(group.label, 'Financials');
});

test('holdings with no known sector never share one, and their group has no name', () => {
  assert.deepEqual(sectorsOf([star('A', null, 2, 1), star('B', null, 1, 1)]).map((g) => [g.label, g.words, g.stars.length]), [[null, 'A', 1], [null, 'B', 1]]);
});

test('each holding is measured against its own market', () => {
  const markets = [{ id: 'in', name: 'NIFTY 50', move: 0.48 }, { id: 'us', name: 'S&P 500', move: -0.12 }];
  assert.deepEqual(aheadOfMarket(PORTFOLIO, markets), { ahead: 6, of: 12 });
  assert.deepEqual(aheadOfMarket([star('Bitcoin', null, 1, 5, { market: null }), star('ITC', null, 1, null)], markets), { ahead: 0, of: 0 });
  assert.deepEqual(aheadOfMarket(PORTFOLIO, [markets[0]]), { ahead: 4, of: 9 });
});

test('one wild move doesn’t press everything else against the horizon', () => {
  const day = [-1.2, -0.4, 0.3, 0.8, 1.1, 1.6];
  assert.equal(limitOf([...day, 19.9]), 4.8); // four times what most of them moved
  assert.equal(limitOf([0.1, -0.2, 0.1, 0.3, 9]), 3); // on a quiet day, a move of 3% still shows in full
  assert.ok(limitOf([-9, -7, -8, -6, -13.2]) > 13.2); // in a crash nobody is an outlier
});

test('with only a few holdings, every move counts in full', () => {
  assert.equal(limitOf([0.4, 9]), Infinity);
  assert.equal(limitOf([]), Infinity);
});

const most = (list: Star[], named = list) => mostInWords(list, named).map((p) => p.text).join('');

test('who rose most and who fell most is said, so nobody has to compare all the numbers', () => {
  const day = [star('Apple', null, 1, 0.95), star('Microsoft', null, 1, 1.4), star('TCS', null, 1, -1), star('Airtel', null, 1, -2.51)];
  assert.equal(most(day), 'Microsoft rose most, and Airtel fell most.');
  assert.deepEqual(mostInWords(day, day).map((p) => p.move), [undefined, 'up', undefined, undefined, 'down', undefined, undefined]);
});

test('on a day that went one way there is only one of them, and one that is alone did it on its own', () => {
  const day = (moves: [string, number | null][]) => moves.map(([name, move]) => star(name, null, 1, move));
  assert.equal(most(day([['Apple', 1], ['Microsoft', 2], ['TCS', null]])), 'Microsoft rose most.');
  assert.equal(most(day([['Apple', 1], ['TCS', -1], ['ITC', -2]])), 'Only Apple rose, and ITC fell most.');
  assert.equal(most(day([['Apple', 1], ['Microsoft', 2], ['ITC', -2], ['TCS', 0.004]])), 'Microsoft rose most, and only ITC fell.');
  assert.equal(most(day([['Apple', 1]])), '');
  assert.equal(most(day([['Apple', 0], ['TCS', 0.001]])), '');
});

test('nobody is named there without a name in the sky', () => {
  const all = [star('Apple', null, 1, 1), star('Tiny Mills', null, 1, 9), star('TCS', null, 1, -1), star('Airtel', null, 1, -3)];
  assert.equal(most(all, all.filter((s) => s.name !== 'Tiny Mills')), 'Airtel fell most.');
});

test('being ahead of the market is said the way a person would', () => {
  assert.equal(aheadSentence({ ahead: 6, of: 12 }, 'their own market'), '6 of your 12 holdings are ahead of their own market.');
  assert.equal(aheadSentence({ ahead: 1, of: 9 }, 'NIFTY 50'), '1 of your 9 holdings is ahead of NIFTY 50.');
  assert.equal(aheadSentence({ ahead: 2, of: 2 }, 'their own market'), 'Both of your holdings are ahead of their own market.');
  assert.equal(aheadSentence({ ahead: 5, of: 5 }, 'NIFTY 50'), 'All 5 of your holdings are ahead of NIFTY 50.');
  assert.equal(aheadSentence({ ahead: 0, of: 4 }, 'NIFTY 50'), 'None of your 4 holdings is ahead of NIFTY 50.');
  assert.equal(aheadSentence({ ahead: 1, of: 1 }, 'NIFTY 50'), 'Your holding is ahead of NIFTY 50.');
  assert.equal(aheadSentence({ ahead: 0, of: 1 }, 'NIFTY 50'), 'Your holding isn’t ahead of NIFTY 50.');
  assert.equal(aheadSentence({ ahead: 0, of: 0 }, 'NIFTY 50'), null);
});

test('when some holdings can’t be compared, nobody is told that they own fewer', () => {
  const some = (ahead: number, of: number, held: number) => aheadSentence({ ahead, of }, 'NIFTY 50', { held });
  assert.equal(some(4, 9, 10), '4 of the 9 holdings we can check are ahead of NIFTY 50.');
  assert.equal(some(1, 9, 10), '1 of the 9 holdings we can check is ahead of NIFTY 50.');
  assert.equal(some(0, 4, 10), 'None of the 4 holdings we can check is ahead of NIFTY 50.');
  assert.equal(some(2, 2, 3), 'Both of the holdings we can check are ahead of NIFTY 50.');
  assert.equal(some(5, 5, 6), 'All 5 of the holdings we can check are ahead of NIFTY 50.');
  assert.equal(some(1, 1, 2), 'The one holding we can check is ahead of NIFTY 50.');
  assert.equal(some(0, 1, 2), 'The one holding we can check isn’t ahead of NIFTY 50.');
  assert.equal(some(9, 9, 9), 'All 9 of your holdings are ahead of NIFTY 50.');
});

test('paper positions are never called holdings', () => {
  const paper = (ahead: number, of: number, held = of) => aheadSentence({ ahead, of }, 'NIFTY 50', { held, paper: true });
  assert.deepEqual([paper(1, 1), paper(2, 2), paper(4, 9)], [
    'Your paper position is ahead of NIFTY 50.', 'Both of your paper positions are ahead of NIFTY 50.', '4 of your 9 paper positions are ahead of NIFTY 50.']);
  assert.deepEqual([paper(0, 1, 2), paper(1, 3, 4)], [
    'The one paper position we can check isn’t ahead of NIFTY 50.', '1 of the 3 paper positions we can check is ahead of NIFTY 50.']);
});

test('someone with no holdings reads about companies, never about “your” money', () => {
  const [hdfc, , infosys, reliance] = PORTFOLIO;
  assert.equal(companySentence([hdfc, infosys, reliance]), '2 of these 3 large companies are up today. HDFC Bank is furthest ahead.');
  assert.equal(companySentence([hdfc, infosys], 'Friday'), '1 of these 2 large companies finished Friday up. HDFC Bank was furthest ahead.');
  assert.equal(companySentence([infosys, PORTFOLIO[8]]), 'None of these 2 large companies is up today. Infosys has fallen least.');
  assert.equal(companySentence([infosys, PORTFOLIO[8]], 'Friday'), 'None of these 2 large companies finished Friday up. Infosys fell least.');
  assert.equal(companySentence([{ ...hdfc, move: null }]), null);
  // With a price for only one of them, it has a name instead of a count.
  assert.deepEqual([companySentence([hdfc]), companySentence([infosys, { ...hdfc, move: null }])], ['HDFC Bank is up today.', 'Infosys is down today.']);
  assert.deepEqual([companySentence([infosys], 'Friday'), companySentence([{ ...hdfc, move: 0 }])], ['Infosys finished Friday down.', 'HDFC Bank is unchanged today.']);
});

test('a dot keeps its height on every visit, and the heights are spread out', () => {
  assert.equal(scatter('INFY'), scatter('INFY'));
  const heights = Array.from({ length: 500 }, (_, i) => scatter(`S${i}`));
  assert.ok(heights.every((h) => h >= 0 && h < 1));
  for (let tenth = 0; tenth < 10; tenth++) {
    const here = heights.filter((h) => Math.floor(h * 10) === tenth).length;
    assert.ok(here > 25 && here < 80, `${here} of 500 in tenth ${tenth}`);
  }
});

test('the markets take turns, so the few names a phone has room for come from both', () => {
  const of = (market: string, ...names: string[]) => names.map((name) => ({ name, market }));
  const list = [...of('in', 'Reliance', 'HDFC Bank', 'TCS', 'Airtel', 'Infosys'), ...of('us', 'Apple', 'Nvidia')];
  assert.deepEqual(byTurns(list).map((c) => c.name),
    ['Reliance', 'Apple', 'HDFC Bank', 'Nvidia', 'TCS', 'Airtel', 'Infosys']);
  assert.deepEqual(byTurns([]), []);
});

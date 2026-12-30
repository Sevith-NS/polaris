import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paperParts, realParts, split, type Part } from './allocation';
import type { RealRead } from './real';
import type { Company, HoldingRow, PositionsResponse } from '../types/api';

const company = (kind: string | null, sector: string | null = null): Company => ({ name: 'X', kind, sector, industry: null });
const COMPANIES: Record<string, Company> = {
  'INFY.NS': company('EQUITY', 'Technology'), AAPL: company('EQUITY', 'Technology'), 'HDFCBANK.NS': company('EQUITY', 'Financial Services'),
  'NIFTYBEES.NS': company('ETF'), 'BTC-USD': company('CRYPTOCURRENCY'), 'OLDCO.NS': company('EQUITY', null),
};
const part = (symbol: string | null, value: number | null, currency = 'INR', account = 'Zerodha'): Part =>
  ({ symbol, label: symbol ?? 'Cash', value, currency, account });
const said = (parts: Part[], by: Parameters<typeof split>[1]) =>
  split(parts, by, COMPANIES).slices.map((s) => `${s.name} ${s.share.toFixed(1)}`);

test('money is split by sector, largest first, with funds and coins as groups of their own', () => {
  const parts = [part('INFY.NS', 300), part('AAPL', 200, 'USD'), part('HDFCBANK.NS', 350), part('NIFTYBEES.NS', 100), part('BTC-USD', 50, 'USD')];
  assert.deepEqual(said(parts, 'sector'), ['Tech 50.0', 'Financials 35.0', 'Funds 10.0', 'Crypto 5.0']);
  assert.deepEqual(split(parts, 'sector', COMPANIES).slices.map((s) => s.count), [2, 1, 1, 1]);
  assert.equal(split(parts, 'sector', COMPANIES).total, 1000);
});

test('money is split by what it is, by currency and by account', () => {
  const parts = [part('INFY.NS', 500), part('BTC-USD', 100, 'USD', 'Binance'), part('NIFTYBEES.NS', 150, 'INR', 'Groww'), part(null, 250)];
  assert.deepEqual(said(parts, 'class'), ['Shares 50.0', 'Cash 25.0', 'Funds 15.0', 'Crypto 10.0']);
  assert.deepEqual(said(parts, 'currency'), ['INR 90.0', 'USD 10.0']);
  assert.deepEqual(said(parts, 'account'), ['Zerodha 75.0', 'Groww 15.0', 'Binance 10.0']);
});

test('cash is money but not a holding', () => {
  const [cash] = split([part(null, 250)], 'sector', COMPANIES).slices;
  assert.deepEqual([cash.name, cash.count], ['Cash', 0]);
});

test('what nobody knows is said, never guessed, and comes last however large it is', () => {
  const parts = [part('NEWCO.NS', 900), part('INFY.NS', 60), part('OLDCO.NS', 40)];
  assert.deepEqual(said(parts, 'sector'), ['Tech 6.0', 'Not known 94.0']);
  assert.deepEqual(said(parts, 'class'), ['Shares 10.0', 'Not known 90.0']);
  assert.deepEqual(split(parts, 'sector', COMPANIES).unknown, ['NEWCO.NS', 'OLDCO.NS']);
  assert.deepEqual(split(parts, 'currency', COMPANIES).unknown, []);
  // The symbol itself says it's a coin.
  assert.deepEqual(said([part('ETH-USD', 10, 'USD')], 'class'), ['Crypto 100.0']);
  assert.deepEqual(said([part('ETH-USD', 10, 'USD')], 'sector'), ['Crypto 100.0']);
});

test('a holding without a price or a rate is named and left out of every share', () => {
  const s = split([part('INFY.NS', 100), part('AAPL', null, 'USD')], 'currency', COMPANIES);
  assert.deepEqual([s.slices.map((x) => x.name), s.total, s.leftOut], [['INR'], 100, ['AAPL']]);
});

test('nothing held is no slices, not a division by zero', () => {
  assert.deepEqual(split([part('INFY.NS', 0)], 'sector', COMPANIES), { slices: [], total: 0, unknown: [], leftOut: [] });
});

const holding = (symbol: string, value: string | null, base: string | null, currency = 'INR') =>
  ({ symbol, broker_symbol: symbol.split('.')[0], currency, market_value: value, market_value_base: base }) as HoldingRow;

test('real holdings are counted in the base currency, under their account', () => {
  const read = (name: string, holdings?: HoldingRow[]) =>
    ({ account: { name }, data: holdings && { holdings }, error: holdings ? null : new Error('down') }) as unknown as RealRead;
  assert.deepEqual(realParts([read('Zerodha', [holding('INFY.NS', '100', '100')]), read('Groww'), read('Binance', [holding('BTC-USD', '10', null, 'USD')])]), [
    { symbol: 'INFY.NS', label: 'INFY', value: 100, currency: 'INR', account: 'Zerodha' },
    { symbol: 'BTC-USD', label: 'BTC-USD', value: null, currency: 'USD', account: 'Binance' },
  ]);
});

test('a paper portfolio counts its cash, and a holding without a price at what it cost, as its total does', () => {
  const book = {
    account: { id: 'a1', name: 'Paper', currency: 'INR', starting_cash: '1000' }, cash: '400', realized_pnl: '0',
    positions: [{ symbol: 'AAPL', currency: 'USD', market_value: '350', cost_basis: '300' }, { symbol: 'INFY.NS', currency: 'INR', market_value: null, cost_basis: '250' }],
  } as unknown as PositionsResponse;
  const parts = paperParts(book);
  assert.deepEqual(parts.map((p) => [p.label, p.value, p.currency]), [['AAPL', 350, 'USD'], ['INFY.NS', 250, 'INR'], ['Cash', 400, 'INR']]);
  assert.equal(split(parts, 'class', COMPANIES).total, 1000);
});

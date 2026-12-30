import { ApiError, apiPost, errorMessage } from '@/lib/api';
import type { BrokerField, BrokerKeep, BrokerName } from '@/types/api';

// Mirrors the API (flint_api/brokers).
export const BROKER_LABEL: Record<BrokerName, string> = {
  zerodha: 'Zerodha',
  upstox: 'Upstox',
  groww: 'Groww',
  angel: 'Angel One',
  fyers: 'FYERS',
  dhan: 'Dhan',
  indmoney: 'INDmoney',
  binance: 'Binance',
};

/** Each company's own icon, saved from its website into public/brokers. */
export const brokerLogo = (broker: BrokerName) => `/brokers/${broker}.png`;

/**
 * The one-time login values each OAuth broker sends back to its callback page.
 * Brokers connected with a pasted token or key have no callback.
 */
export const CALLBACK_PARAMS: Record<BrokerName, string[]> = {
  zerodha: ['request_token'],
  upstox: ['code'],
  groww: [],
  angel: ['auth_token', 'feed_token'],
  fyers: ['auth_code'],
  dhan: ['tokenId'],
  indmoney: [],
  binance: [],
};

/**
 * What a broker's login sent back, from the address's fragment (proxy.ts moves
 * it there). Null when the user cancelled or the broker left its values out.
 */
export function callbackLogin(broker: BrokerName, hash: string): { state?: string; params: Record<string, string> } | null {
  const sent = new URLSearchParams(hash.replace(/^#/, ''));
  const params = Object.fromEntries(CALLBACK_PARAMS[broker]
    .map((k) => [k, sent.get(k)] as const).filter((e): e is readonly [string, string] => Boolean(e[1])));
  // Zerodha also reports the outcome; the others just omit the values on cancel.
  const refused = sent.get('status') === 'cancelled' || sent.get('status') === 'error';
  if (refused || !params[CALLBACK_PARAMS[broker][0]]) return null;
  const state = sent.get('state');
  return { ...(state ? { state } : {}), params };
}

/** Only brokers with a login page have a callback route. */
export const isBroker = (b: string | undefined): b is BrokerName =>
  Boolean(b && b in BROKER_LABEL && CALLBACK_PARAMS[b as BrokerName].length);

/** Where the broker must send users back to, as registered in its developer console. */
export const callbackUrl = (broker: BrokerName) =>
  `${window.location.origin}/settings/brokers/callback${broker === 'zerodha' ? '' : `/${broker}`}`;

/**
 * What to say when connecting is refused, and which part of the form that is
 * about: a field, 'until' for the custom date, or null when it is none of them.
 */
export function refusal(err: unknown, fields: BrokerField[]): { message: string; field: string | null } {
  const message = errorMessage(err);
  const unread = err instanceof ApiError ? err.fields.map((path) => path.split('.').pop()) : [];
  const wrong = fields.find((f) => unread.includes(f.name));
  if (wrong) return { message: `${wrong.label} doesn’t look right. Copy it again, then connect.`, field: wrong.name };
  if (message.startsWith('Pick a date')) return { message, field: 'until' };
  const said = message.toLowerCase();
  return { message, field: fields.find((f) => said.includes(f.label.toLowerCase()))?.name ?? null };
}

const CHANNEL = 'polaris-brokers';

/**
 * What a broker login starts from: the user's own broker-app keys and how long
 * to keep them, or an existing connection whose saved keys are reused.
 */
export type ConnectStart =
  | { app: Record<string, string>; keep: BrokerKeep; keep_until?: string }
  | { connection_id: string };

/**
 * Starts a broker login in a new tab, so Polaris stays open here. The tab is
 * opened before the API call, inside the click, or popup blockers stop it.
 * The login state, with the app keys, is an httpOnly cookie shared with the
 * new tab. Falls back to this tab if the browser refuses new tabs.
 */
export async function startBrokerConnect(broker: BrokerName, start: ConnectStart): Promise<void> {
  const tab = window.open('', '_blank');
  if (tab) tab.opener = null; // the broker's page gets no handle on this one
  try {
    const { redirect_url } = await apiPost<{ redirect_url: string }>(
      `/api/brokers/${broker}/connect`, { ...start, redirect_uri: callbackUrl(broker) });
    if (tab && !tab.closed) tab.location.href = redirect_url;
    else window.location.assign(redirect_url);
  } catch (err) {
    tab?.close();
    throw err;
  }
}

/** Tells every Polaris tab that broker connections changed. */
export function announceBrokersChanged(): void {
  try {
    const ch = new BroadcastChannel(CHANNEL);
    ch.postMessage('changed');
    ch.close();
  } catch {
    // No BroadcastChannel: the other tab refreshes on its next load.
  }
}

/** Runs `cb` when another tab connects or disconnects a broker. Returns the unsubscribe. */
export function onBrokersChanged(cb: () => void): () => void {
  try {
    const ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = () => cb();
    return () => ch.close();
  } catch {
    return () => {};
  }
}

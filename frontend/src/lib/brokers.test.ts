import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from './api';
import { callbackLogin, refusal } from './brokers';

test('a broker login is read from the fragment, and only the values that broker sends', () => {
  assert.deepEqual(callbackLogin('angel', '#auth_token=a.b-c&feed_token=f&state=s1&extra=x'),
    { state: 's1', params: { auth_token: 'a.b-c', feed_token: 'f' } });
  // Dhan sends no state back.
  assert.deepEqual(callbackLogin('dhan', '#tokenId=t1'), { params: { tokenId: 't1' } });
});

test('a cancelled login reads as nothing to send', () => {
  assert.equal(callbackLogin('upstox', ''), null);
  assert.equal(callbackLogin('zerodha', '#status=cancelled&request_token=r'), null);
  assert.equal(callbackLogin('zerodha', '#status=error&request_token=r'), null);
  // The main value is what counts: a feed token alone can't connect anything.
  assert.equal(callbackLogin('angel', '#feed_token=f'), null);
});

const groww = [{ name: 'access_token', label: 'Access token', secret: true }];
const binance = [{ name: 'api_key', label: 'API key', secret: false }, { name: 'api_secret', label: 'Secret key', secret: true }];
const refused = (message: string, fields: string[] = []) => new ApiError(message, fields.length ? 422 : 409, 'x', undefined, undefined, fields);

test('a refusal that names a field points at that field', () => {
  assert.equal(refusal(refused("Groww didn't accept that access token. Generate a new one and connect again."), groww).field, 'access_token');
  assert.equal(refusal(refused("Binance didn't accept that API key. Check the key, secret and IP restriction."), binance).field, 'api_key');
  assert.equal(refusal(refused('Pick a date within the next 90 days.'), groww).field, 'until');
});

test('a refusal about anything else points at no field', () => {
  assert.equal(refusal(refused("Broker connections aren't available right now."), groww).field, null);
  assert.deepEqual(refusal(refused("Groww didn't respond. Try again in a moment."), groww),
    { message: "Groww didn't respond. Try again in a moment.", field: null });
});

test('a key the API could not read is named, not "some fields"', () => {
  assert.deepEqual(refusal(refused('Some fields are invalid.', ['credentials.api_secret']), binance),
    { message: 'Secret key doesn’t look right. Copy it again, then connect.', field: 'api_secret' });
  assert.deepEqual(refusal(refused('Some fields are invalid.', ['app.api_key', 'app.api_secret']), binance),
    { message: 'API key doesn’t look right. Copy it again, then connect.', field: 'api_key' });
  assert.equal(refusal(refused('Some fields are invalid.', ['redirect_uri']), binance).message, 'Some fields are invalid.');
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newAccessKey, settingFor } from '../../scripts/owner-key.mjs';
import { DAYS, goodPass, isOwner, passFor, safeNext, Tries } from './owner';

const KEY = 'polaris-7kq2-m9vd-x3hp';
const PASSWORD = 'correct horse battery';
const SETTING = settingFor(KEY, PASSWORD);
const NOW = Date.UTC(2026, 11, 27);
const DAY = 86_400_000;

test('only the right key with the right password is the owner', () => {
  assert.equal(isOwner(SETTING, KEY, PASSWORD), true);
  assert.equal(isOwner(SETTING, ` ${KEY}\n`, PASSWORD), true); // pasted with a space around it
  for (const [key, password] of [[KEY, 'wrong'], ['polaris-0000-0000-0000', PASSWORD], [PASSWORD, KEY], [KEY, ''], ['', PASSWORD], ['', ''], [KEY, `${PASSWORD} `], [KEY.toUpperCase(), PASSWORD]]) {
    assert.equal(isOwner(SETTING, key, password), false, `${key} ${password}`);
  }
});

test('without a setting, or with a broken one, nobody is the owner and no pass is good', () => {
  const [, salt, hash] = SETTING.split('.');
  for (const broken of [undefined, '', 's1', 's1..', `s1.${salt}`, `s2.${salt}.${hash}`, `s1.${salt}.${hash.slice(1)}`, `s1.${salt.slice(1)}.${hash}`, `s1.${salt}.${hash}.x`, 's1.!!!.???']) {
    assert.equal(isOwner(broken, KEY, PASSWORD), false, broken);
    assert.equal(isOwner(broken, '', ''), false, broken);
    assert.equal(goodPass(broken, passFor(SETTING, NOW), NOW), null, broken);
    assert.throws(() => passFor(broken, NOW), /OWNER_KEY/, broken);
  }
});

test('a pass is good for 30 days, and says when it ends', () => {
  const pass = passFor(SETTING, NOW);
  assert.equal(DAYS, 30);
  assert.equal(goodPass(SETTING, pass, NOW)?.getTime(), NOW + 30 * DAY);
  assert.ok(goodPass(SETTING, pass, NOW + 30 * DAY - 1000));
  assert.equal(goodPass(SETTING, pass, NOW + 30 * DAY), null);
});

test('nobody can change a pass, make one up, or keep one after the password changed', () => {
  const pass = passFor(SETTING, NOW);
  const [until, mac] = pass.split('.');
  const later = `${Number(until) + 1}.${mac}`;
  const other = `${until}.${mac.startsWith('A') ? 'B' : 'A'}${mac.slice(1)}`;
  for (const bad of [undefined, '', '.', until, `${until}.`, `.${mac}`, later, other, `0${pass}`, ` ${pass}`, `${pass}.x`, `1e99.${mac}`, 'é.é', 'x'.repeat(5000)]) assert.equal(goodPass(SETTING, bad, NOW), null, bad);
  assert.equal(goodPass(settingFor(KEY, 'another password'), pass, NOW), null);
});

test('the API reads the same passes', () => {
  // The backend's tests/test_pass.py has these three lines too.
  const setting = 's1.AAECAwQFBgcICQoLDA0ODw.NBf7w7hX1W2TUeJV4F8mgfk-vuRLBLnK7NpM2eL0-jo';
  assert.equal(isOwner(setting, 'polaris-test-key', 'correct horse battery'), true);
  assert.equal(goodPass(setting, '1900000000.yZxugH_os0qPXpKuUucj7eGupqnCFu5bw9yTepGusw4', NOW)?.getTime(), 1_900_000_000_000);
  assert.equal(goodPass(setting, '1700000000.N5tmO3jbwDlN74RUPKp9sn_6_GaSOowkq9cktYlLY6Y', NOW), null);
});

test('after 5 wrong tries, the next one waits until 15 minutes have passed', () => {
  const tries = new Tries();
  for (let i = 0; i < 5; i++) { assert.equal(tries.allowed(NOW + i), true); tries.wrong(NOW + i); }
  assert.equal(tries.allowed(NOW + 5), false);
  assert.equal(tries.allowed(NOW + 15 * 60_000 - 1), false);
  assert.equal(tries.allowed(NOW + 15 * 60_000), true); // the first of the five is old enough by now
  tries.right();
  assert.equal(tries.allowed(NOW + 5), true);
});

test('after unlocking you only ever land on a page of Polaris', () => {
  for (const [asked, page] of [['/fund/2008', '/fund/2008'], ['/institutions?q=AAPL', '/institutions?q=AAPL']]) assert.equal(safeNext(asked), page);
  for (const bad of [null, '', 'https://evil.example', '//evil.example', '/\\evil.example', '\\\\evil.example', '/\t/evil.example', 'javascript:alert(1)', 'fund', '/unlock']) assert.equal(safeNext(bad), '/institutions', String(bad));
});

test('every new key is another one, easy to read out', () => {
  const keys = Array.from({ length: 200 }, newAccessKey);
  assert.equal(new Set(keys).size, 200);
  for (const key of keys) assert.match(key, /^polaris(-[2-9a-hjkmnp-z]{4}){3}$/); // no 0, 1, i, l, or o
});

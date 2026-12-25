import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, command, startPayload, tick, listText } from './alerts.mjs';

const tok = (o) => ({ alphaId: 'A_' + o.symbol, price: 1, ch24h: 0, total: 10, volRaw: 0, hist: { hi7: 2, qv7avg: 1, ch7: 5 }, ...o });
const syms = new Set(['STAR', 'H']);

test('commands change only what they should', () => {
  const u = {};
  command('/watch', ['star', '$H', 'NOPE'], 'en', syms).change(u);
  assert.deepEqual(u.w, ['STAR', 'H']);
  command('/alert', ['STAR', '>0,05'], 'vi', syms).change(u);
  assert.deepEqual(u.a, [{ s: 'STAR', op: '>', p: 0.05 }]);
  assert.equal(command('/alert', ['STAR', '0.05'], 'en', syms).change, undefined);
  command('/sub', ['weekly'], 'en', syms).change(u); command('/sub', ['brk'], 'en', syms).change(u);
  assert.deepEqual([u.f, u.sc], [{ wk: 1 }, ['brk']]);
  command('/unsub', ['brk'], 'en', syms).change(u); command('/unwatch', ['H'], 'en', syms).change(u);
  assert.deepEqual([u.sc, u.w], [[], ['STAR']]);
  assert.match(listText(u, 'vi'), /STAR/);
});

test('deep links from the web', () => {
  assert.deepEqual(startPayload('w-STAR-H'), ['/watch', ['STAR', 'H']]);
  assert.deepEqual(startPayload('a-STAR-d-0_031'), ['/alert', ['STAR', '<0.031']]);
  assert.equal(startPayload('x'), null);
});

test('tick fires alerts once and seeds screens on first run', () => {
  const subs = { 7: { l: 'en', w: ['STAR'], a: [{ s: 'STAR', op: '>', p: 0.9 }, { s: 'STAR', op: '<', p: 0.5 }], sc: ['brk'] } };
  const now = new Date('2026-12-14T03:00:00Z'); // Monday
  let scan = { tokens: [tok({ symbol: 'STAR', ch24h: 25 })] };
  let out = tick(subs, scan, [], now);
  assert.equal(out.length, 2); // price alert + 25% move; brk seeded, not sent
  assert.deepEqual(subs[7].a, [{ s: 'STAR', op: '<', p: 0.5 }]);
  assert.equal(tick(subs, scan, [], now).length, 0); // nothing twice
  scan = { tokens: [tok({ symbol: 'STAR', ch24h: 25, price: 3, volRaw: 5 })] };
  subs[7].f = { wk: 1, dr: 1 }; subs._.wk = null;
  out = tick(subs, scan, [{ sym: 'NEW', t: +now + 36e5 }], now);
  assert.equal(out.length, 3); // breakout entrant + airdrop + weekly report
  assert.equal(tick(subs, scan, [{ sym: 'NEW', t: +now + 36e5 }], now).length, 0);
});

test('tick leaves non-chat store keys (drops, xOutbox) untouched', () => {
  const subs = { drops: { 'STRN-x': { sym: 'STRN', status: 'posted' } }, xOutbox: [] };
  tick(subs, { tokens: [] }, [], new Date('2026-12-13T10:00:00Z'));
  assert.deepEqual(Object.keys(subs.drops), ['STRN-x']);
});
test('/sub cex: coins with ≥ 1% of supply sent to exchanges in 24h', () => {
  assert.equal(SCREENS.cex.f({ cexPct: 1.2 }), true);
  assert.equal(SCREENS.cex.f({ cexPct: 0.4 }), false);
  assert.equal(SCREENS.cex.f({}), false);
});
test('cex channel: an outage of the exchange data does not re-announce old coins', () => {
  const now = new Date('2026-12-13T10:00:00Z'), tok = { alphaId: 'A1', symbol: 'AAA', price: 1, ch24h: 0, cexPct: 2 }, subs = { 1: { sc: ['cex'] } };
  tick(subs, { tokens: [tok] }, [], now); // first run seeds
  assert.equal(tick(subs, { tokens: [{ ...tok, cexPct: undefined }], noCex: true }, [], now).length, 0);
  assert.equal(tick(subs, { tokens: [tok] }, [], now).length, 0);
});

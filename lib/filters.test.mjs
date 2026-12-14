import test from 'node:test';
import assert from 'node:assert/strict';
import { decode, pass, label } from './filters.mjs';
import { command, startPayload, tick } from './alerts.mjs';

test('decode: numbers, decimals, negatives, flags; rejects junk', () => {
  const F = decode('c50_e90_n0p01_nm0p05_s_t15_u2');
  assert.equal(F.mcMax, 50); assert.equal(F.t10Min, 90); assert.equal(F.fundMax, -0.05); assert.equal(F.np, 1);
  assert.deepEqual(F.must, [1, 5]); assert.deepEqual(F.smust, [2]);
  assert.equal(decode('zz9'), null); assert.equal(decode('C50'), null); assert.equal(decode(''), null);
  assert.equal(label(decode('c50_e90')), 'MC ≤ $50M · Top 10 > 90%');
});

test('pass: Top 10 > X% skips coins without holder data', () => {
  const F = decode('e90');
  assert.equal(pass({ top10: 95 }, F), true); assert.equal(pass({ top10: 90 }, F), false); assert.equal(pass({ top10: null }, F), false);
});

test('bot: /start f-… saves a filter; tick seeds first, then sends only new matches', () => {
  assert.deepEqual(startPayload('f-e90'), ['/filter', ['e90']]);
  const u = {}; command('/filter', ['e90'], 'en', new Set()).change(u); assert.deepEqual(u.fl, ['e90']);
  const subs = { 5: u }, tok = (id, top10) => ({ alphaId: id, symbol: id, top10, price: 1, ch24h: 0, checks: {}, strict: [] });
  assert.equal(tick(subs, { tokens: [tok('A', 95)] }, []).filter((m) => m.text.includes('🧲')).length, 0);
  const out = tick(subs, { tokens: [tok('A', 95), tok('B', 99), tok('C', 10)] }, []).filter((m) => m.text.includes('🧲'));
  assert.equal(out.length, 1); assert.match(out[0].text, />B</); assert.doesNotMatch(out[0].text, />A</);
});

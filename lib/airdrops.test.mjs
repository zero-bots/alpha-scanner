import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize, totals, isDrop } from './airdrops.mjs';

const tok = { symbol: 'AAA', name: 'Aaa', chainName: 'BSC', alphaId: 'ALPHA_1', onlineAirdrop: true, listingTime: 1000, price: '0.5', marketCap: '1000000', listingCex: false };
const hour = [['1000', '0.1', '1.2', '0.1', '1.0'], ['4600', '1', '1.1', '0.8', '0.9']];
const day = [['0', '0.1', '2.0', '0.1', '0.7'], ['86400000', '0.7', '0.9', '0.4', '0.5']];

test('claim price is first hourly close; ATH from daily highs', () => {
  const r = summarize(tok, hour, day);
  assert.equal(r.claim, 1);
  assert.equal(r.ath, 2);
  assert.equal(r.athT, 0);
  assert.equal(r.chg, -50);
  assert.equal(r.athX, 2);
  assert.equal(r.vClaim, null); // no amount known: never guessed
  assert.equal(r.kind, 'airdrop');
});

test('manual amount gives values; bad source link dropped', () => {
  const r = summarize(tok, hour, day, { AAA: { amount: 100, points: 220, src: 'https://evil.example/x' } });
  assert.deepEqual([r.vClaim, r.vNow, r.vAth, r.points, r.src], [100, 50, 200, 220, null]);
});

test('missing klines keep fields null', () => {
  const r = summarize(tok, [], []);
  assert.deepEqual([r.claim, r.ath, r.chg, r.athX], [null, null, null, null]);
});

test('totals', () => {
  const t = totals([{ chg: -10, vClaim: 10, vNow: 9 }, { chg: 20, vClaim: null, vNow: null }, { chg: null }]);
  assert.equal(t.priced, 2);
  assert.equal(t.below, 50);
  assert.equal(t.avgClaim, 10);
  assert.ok(isDrop({ onlineTge: true }) && !isDrop({}));
});

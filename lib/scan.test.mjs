import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseKlines, potential, top5, pumpedBefore } from './scan.mjs';

const DAY = 864e5, T0 = Date.UTC(2026, 0, 1);
const k = (i, l, h, c = (l + h) / 2) => [T0 + i * DAY, c, h, l, c, 0, 0, 0];

test('detects a +100% pump within 7 days, skipping the listing day', () => {
  const rows = [k(0, 1, 50), k(1, 1, 1.1), k(2, 1.2, 1.5), k(3, 1.5, 2.5), ...Array.from({ length: 10 }, (_, i) => k(4 + i, 2, 2.2))];
  const h = analyseKlines(rows);
  assert.equal(h.pumps.length, 1);
  assert.equal(h.pumps[0].pct, 150);
});

test('potential: 20/20 criteria and perfect numbers score 100; missing data scores low', () => {
  const best = { score: 10, strictScore: 10, futVol7ToMc: 1, circRatio: 1, top10: 90, futOnboard: Date.now() - 10 * 864e5, hist: { last: 2, sma7: 1, fromLow30: 100, ch30: 100, pumps: [], volWake: true, testPump: true } };
  assert.equal(potential(best).s, 100);
  assert.equal(potential({ ...best, strictScore: 0 }).p.crit, 10);
  assert.equal(potential({ ...best, futOnboard: Date.now() - 200 * 864e5 }).p.sig, 10); // Futures older than 120 days
  assert.equal(potential({ ...best, hist: { ...best.hist, last: 0.5 } }).p.rec, 0); // below the 7d average: no recovery points
  assert.equal(potential({ score: 0, futVol7ToMc: null, circRatio: null, top10: null, hist: null }).s, 2);
});

test('top5 skips coins with Spot or a Korean listing and ranks by potential', () => {
  const P = { s: 'pass' };
  const mk = (id, s, c3 = 'pass', hist = {}) => ({ alphaId: id, pot: { s }, mc: 1e7, hist: { days: 30, pumps: [], ...hist }, checks: { c1: P, c2: P, c3: { s: c3 }, c4: P, c5: P } });
  assert.deepEqual(top5([mk('a', 10), mk('b', 90, 'fail'), mk('c', 50)]), ['c', 'a']);
});

test('a pump-and-crash token can never be in the Top 5; a current run-up can', () => {
  const P = { s: 'pass' }, F = { s: 'fail' };
  const mk = (id, hist, c5 = P) => ({ alphaId: id, pot: { s: 99 }, mc: 1e7, hist: { days: 30, pumps: [], last: 1, ...hist }, checks: { c1: P, c2: P, c3: P, c4: P, c5 } });
  const crash = { fame: { mult: 6, peak: 10 }, last: 3.9 }, running = { fame: { mult: 6, peak: 10 }, last: 9 };
  assert.equal(pumpedBefore({ hist: { pumps: [], ...crash } }), true);
  assert.equal(pumpedBefore({ hist: { pumps: [], ...running } }), false);
  assert.deepEqual(top5([mk('crash', crash, F), mk('crashC5pass', crash), mk('running', running), mk('ok', {})]), ['running', 'ok']);
});

test('hall of fame: 5x within 30 days is recorded with day-before checks', () => {
  const rows = [k(0, 9, 10), k(1, 4, 5, 4.5), k(2, 1, 1.2), ...Array.from({ length: 10 }, (_, i) => k(3 + i, 1, 1 + i * 0.6)), k(13, 2, 3)];
  const f = analyseKlines(rows).fame;
  assert.equal(f.mult, 6.4);
  assert.equal(f.belowAthBefore, 55);
  assert.equal(f.pumpsBefore, 0);
  assert.equal(analyseKlines([k(0, 1, 1), k(1, 1, 1.5), k(2, 1, 2)]).fame, undefined);
});

test('OI change, similarity and since-listing stats', async () => {
  const { oiChange, similarity, sinceStats } = await import('./scan.mjs');
  const r = (v) => ({ sumOpenInterestValue: String(v) });
  assert.deepEqual(oiChange([r(100), r(110), r(120), r(150)]), { oiCh1d: 25, oiCh3d: 50 });
  assert.deepEqual(oiChange([r(1)]), { oiCh1d: null, oiCh3d: null });
  const pre = { fromAth: -70, ch7: 5, ch30: -20, range14: 30 };
  const T = [{ symbol: 'MYX', hist: { fame: { pre }, shape: { fromAth: 0, ch7: 0, ch30: 0, range14: 0 } } }, { symbol: 'NEW', hist: { shape: pre } }];
  similarity(T);
  assert.deepEqual(T[1].like, { score: 100, sym: 'MYX' });
  const S = sinceStats([{ hist: { since: { 1: 10, 7: -5 } } }, { hist: { since: { 1: -2, 7: 20 } } }, { hist: { since: { 1: 4 } } }]);
  assert.deepEqual(S[1], { n: 3, median: 4, up: 67 });
  assert.equal(S[30], null);
});

test('analyseKlines: 7-day breakout inputs', () => {
  const k = Array.from({ length: 10 }, (_, i) => [i * 864e5, 1, i === 3 ? 2 : 1.1, 0.9, 1, 0, 0, i < 9 ? 100 : 500]);
  const h = analyseKlines(k);
  assert.equal(h.hi7, 2);        // max high of days 2..8 (day 3 = 2)
  assert.equal(h.qv7avg, 100);   // last candle not included
});

test('snap: compact + series keep one point per day', async () => {
  const { compact, addSeries } = await import('./snap.mjs');
  const rows = compact({ top5: ['A'], tokens: [{ alphaId: 'A', symbol: 'AA', price: 1.234567891, total: 15, hold: { smartMoneyHolders: 3 } }] });
  assert.equal(rows[0].t5, 1); assert.equal(rows[0].sm, 3); assert.equal(rows[0].p, 1.23457);
  const s = addSeries(addSeries({}, 'd1', rows), 'd1', rows);
  assert.equal(s.A.length, 1);
  assert.deepEqual(addSeries(s, 'd2', rows, 1).A, [['d2', 15, 1.23457, 1]]);
});

test('v1.1 signals: volume waking up and a test pump', () => {
  const rows = Array.from({ length: 70 }, (_, i) => { const r = k(i, 1, 1.1, 1); r[7] = i >= 63 ? 200 : 100; return r; });
  rows[65] = k(65, 1, 1.4, 1.2); rows[65][7] = 200;
  const h = analyseKlines(rows);
  assert.equal(h.volWake, true);
  assert.equal(h.testPump, true);
  const flat = analyseKlines(Array.from({ length: 70 }, (_, i) => { const r = k(i, 1, 1.1, 1); r[7] = 100; return r; }));
  assert.equal(flat.volWake, false);
  assert.equal(flat.testPump, false);
});

test('runNow: open run since the last -50% drop, ignores closed runs', () => {
  const day = (i, l, h) => [i * 864e5, l, h, l, h, 0, 0, 0];
  // old run 1→20 then crash to 2, new run 2→30 still open (price 25)
  const k = [day(0, 1, 1), day(1, 1, 1.2), day(2, 3, 20), day(3, 2, 4), day(4, 2, 2.5), day(5, 5, 30), day(6, 25, 28)];
  const r = analyseKlines(k);
  assert.equal(r.runNow.low, 2); assert.equal(r.runNow.peak, 30); assert.equal(r.runNow.mult, 15);
  assert.equal(analyseKlines([day(0, 1, 1), day(1, 1, 1.2), day(2, 3, 20), day(3, 2, 4)]).runNow, undefined);
});

test('earlyMoney and washFlag', async () => {
  const { earlyMoney, washFlag } = await import('./scan.mjs');
  const fl = (b24, s24, b1, s1) => ({ '24h': { buy: b24, sell: s24 }, '1h': { buy: b1, sell: s1 } });
  // 24h = 240k → 10k/h; this hour 40k = 4×, price flat
  assert.deepEqual(earlyMoney({ flow: fl(120000, 120000, 20000, 20000), ch1h: 1, hist: { qv7avg: 240000 } }), { v1h: 40000, x24: 4, x7: 4 });
  assert.equal(earlyMoney({ flow: fl(120000, 120000, 20000, 20000), ch1h: 5 }), null); // price moved
  assert.equal(earlyMoney({ flow: fl(120000, 120000, 5000, 5000), ch1h: 0 }), null);    // under $20k
  assert.deepEqual(washFlag({ flow: fl(500, 501, 0, 0), volRaw: 1001, liquidity: 100 }), { turn: 10, bal: 0.1 });
  assert.equal(washFlag({ flow: fl(600, 400, 0, 0), volRaw: 1000, liquidity: 100 }), null); // one-sided
  assert.equal(washFlag({ flow: fl(500, 500, 0, 0), volRaw: 1000, liquidity: 500 }), null);  // turnover 2×
});

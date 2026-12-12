import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseKlines, potential, top5 } from './scan.mjs';

const DAY = 864e5, T0 = Date.UTC(2026, 0, 1);
const k = (i, l, h, c = (l + h) / 2) => [T0 + i * DAY, c, h, l, c, 0, 0, 0];

test('detects a +100% pump within 7 days, skipping the listing day', () => {
  const rows = [k(0, 1, 50), k(1, 1, 1.1), k(2, 1.2, 1.5), k(3, 1.5, 2.5), ...Array.from({ length: 10 }, (_, i) => k(4 + i, 2, 2.2))];
  const h = analyseKlines(rows);
  assert.equal(h.pumps.length, 1);
  assert.equal(h.pumps[0].pct, 150);
});

test('potential: 20/20 criteria and perfect numbers score 100; missing data scores low', () => {
  const best = { score: 10, strictScore: 10, volToMc: 1, circRatio: 1, top10: 90, hist: { last: 2, sma7: 1, fromLow30: 60, fromAth: -80 } };
  assert.equal(potential(best).s, 100);
  assert.equal(potential({ ...best, strictScore: 0 }).p.crit, 20);
  assert.equal(potential({ score: 0, volToMc: null, circRatio: null, top10: null, hist: null }).s, 3);
});

test('top5 skips coins with Spot or a Korean listing and ranks by potential', () => {
  const mk = (id, s, c3 = 'pass') => ({ alphaId: id, pot: { s }, mc: 1e7, hist: { days: 30 }, checks: { c3: { s: c3 }, c4: { s: 'pass' } } });
  assert.deepEqual(top5([mk('a', 10), mk('b', 90, 'fail'), mk('c', 50)]), ['c', 'a']);
});

test('hall of fame: 5x within 30 days is recorded with day-before checks', () => {
  const rows = [k(0, 9, 10), k(1, 4, 5, 4.5), k(2, 1, 1.2), ...Array.from({ length: 10 }, (_, i) => k(3 + i, 1, 1 + i * 0.6)), k(13, 2, 3)];
  const f = analyseKlines(rows).fame;
  assert.equal(f.mult, 6.4);
  assert.equal(f.belowAthBefore, 55);
  assert.equal(f.pumpsBefore, 0);
  assert.equal(analyseKlines([k(0, 1, 1), k(1, 1, 1.5), k(2, 1, 2)]).fame, undefined);
});

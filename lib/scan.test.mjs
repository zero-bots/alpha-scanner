import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseKlines, potential } from './scan.mjs';

const DAY = 864e5, T0 = Date.UTC(2026, 0, 1);
const k = (i, l, h, c = (l + h) / 2) => [T0 + i * DAY, c, h, l, c, 0, 0, 0];

test('detects a +100% pump within 7 days, skipping the listing day', () => {
  const rows = [k(0, 1, 50), k(1, 1, 1.1), k(2, 1.2, 1.5), k(3, 1.5, 2.5), ...Array.from({ length: 10 }, (_, i) => k(4 + i, 2, 2.2))];
  const h = analyseKlines(rows);
  assert.equal(h.pumps.length, 1);
  assert.equal(h.pumps[0].pct, 150);
});

test('potential: perfect token scores 100, recent pump costs 10 points', () => {
  const now = T0 + 100 * DAY;
  const base = { score: 10, volToMc: 1, futVol24h: 50e6, mc: 50e6, hist: { recovering: true, fromLow30: 30, fromAth: -90, ch7: 5, pumps: [], dumps: [] } };
  assert.equal(potential(base, now).score, 100);
  const pumped = { ...base, hist: { ...base.hist, pumps: [{ to: now - 3 * DAY }] } };
  assert.equal(potential(pumped, now).score, 90);
  assert.equal(potential({ ...base, hist: null, score: 0, volToMc: 0, futVol24h: 0, mc: 0 }, now).score, 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { strictChecks } from './strict.mjs';

const now = Date.UTC(2026, 11, 12), DAY = 864e5;
const ideal = {
  futOnboard: now - 100 * DAY, hist: { fromAth: -30, ch30: 80 }, top10: 92, liquidity: 1e6, mc: 40e6,
  oiUsd: 12e6, funding: -0.0001, futVol24h: 60e6, lsRatio: 0.9, holders: 25000,
};

test('ideal token passes all 10 strict criteria', () => {
  assert.equal(strictChecks(ideal, now).score, 10);
});

test('thresholds are inclusive', () => {
  const edge = { ...ideal, futOnboard: now - 365 * DAY, hist: { fromAth: -50, ch30: 50.1 }, top10: 80, liquidity: 2e6, oiUsd: 8e6,
    funding: 0.00005, futVol24h: 40e6, lsRatio: 1.2, mc: 40e6, holders: 10000 };
  assert.equal(strictChecks(edge, now).score, 10);
});

test('each criterion fails just past its threshold', () => {
  const bad = [
    { futOnboard: now - 366 * DAY }, { hist: { fromAth: -51, ch30: 80 } }, { top10: 79.9 }, { liquidity: 2.1e6 },
    { oiUsd: 7.9e6 }, { funding: 0.0001 }, { futVol24h: 39e6 }, { lsRatio: 1.21 }, { hist: { fromAth: -30, ch30: 50 } }, { holders: 9999 },
  ];
  bad.forEach((p, i) => assert.equal(strictChecks({ ...ideal, ...p }, now).checks[i].s, 'fail', 'S' + (i + 1)));
});

test('missing data is unknown, never pass', () => {
  const r = strictChecks({ mc: null }, now);
  assert.equal(r.score, 0);
  assert.ok(r.checks.every((c) => c.s === 'unk'));
});

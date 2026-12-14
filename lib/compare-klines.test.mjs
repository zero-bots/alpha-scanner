// Compare charts must get a coin's whole listed history (COAI: listed 25 Sep 2025, peak in Oct 2025, was cut off by a 400-row cap).
// Runs the real klAll() from index.html against a fake kline API.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.slice(html.indexOf('async function klAll('), html.indexOf('// end klines'));
const klAll = new Function('AKL', src + ';return klAll')('https://kl');
const DAY = 864e5, T0 = Date.UTC(2023, 0, 1);
// fake API: `days` daily bars; honours limit (max 1000) and endTime like Binance
const api = (days, calls = []) => async (url) => {
  calls.push(url);
  const q = new URL(url).searchParams, lim = Math.min(1000, +q.get('limit')), end = q.get('endTime') ? +q.get('endTime') : Infinity;
  const all = Array.from({ length: days }, (_, i) => [T0 + i * DAY, 1, i === 20 ? 46 : 1.1, i === days - 1 ? 0.001 : 0.9, 1]).filter((r) => r[0] <= end);
  return { json: async () => ({ data: all.slice(-lim).map((r) => r.map(String)) }) };
};

test('short history (446 days, like COAI) comes back whole in one request, pump and bottom included', async () => {
  const calls = [], k = await klAll('ALPHA_391', '1d', api(446, calls));
  assert.equal(k.length, 446);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /limit=1000/);
  assert.equal(Math.max(...k.map((x) => x[2])), 46);
  assert.equal(Math.min(...k.map((x) => x[3])), 0.001);
});

test('longer history pages back with endTime, oldest first, no duplicates', async () => {
  const k = await klAll('X', '1d', api(2300));
  assert.equal(k.length, 2300);
  assert.equal(k[0][0], T0);
  assert.ok(k.every((x, i) => !i || x[0] - k[i - 1][0] === DAY));
});

test('4h bars stay a single short request', async () => {
  const calls = [];
  await klAll('X', '4h', api(500, calls));
  assert.equal(calls.length, 1);
  assert.match(calls[0], /limit=60/);
});

test('"All" period keeps every bar and the period list offers it', () => {
  assert.match(html, /CDAYS=\{'7d':7,'30d':30,'90d':90,'1y':365,all:1e5\}/);
  assert.equal(Array.from({ length: 446 }).slice(-(1e5 + 1)).length, 446);
});

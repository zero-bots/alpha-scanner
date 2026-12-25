import test from 'node:test';
import assert from 'node:assert/strict';
import { DATA, collect, texts, card, holderDays } from './dataposts.mjs';
import { xProblem } from './xposts.mjs';

const NOW = Date.parse('2026-12-25T13:00:00Z'), iso = new Date(NOW - 6e5).toISOString();
const coin = (i, o = {}) => ({ alphaId: 'A' + i, symbol: 'COIN' + i, name: 'Coin ' + i, contract: '0x' + String(i).padStart(40, '0'), icon: null, mc: 1e7 * i, fdv: 2e7, liquidity: 1e6, volRaw: 1e6 * i, ch24h: i, ...o });
const scanCoin = (i) => coin(i, { mulPoint: 1, oiCh1d: 10 * i, oiUsd: 1e6, funding: (i - 4) / 1000, fundingHours: 4, gap: i / 2, top10: 10 * i, early: i === 1 ? { x24: 4 } : null, wash: null,
  flow: { '24h': { bnNet: (i - 4) * 10000 } }, hist: { ch7: i, fromAth: -i, fromListOpen: i - 4 }, hold: { smartMoneyHolders: i, kolHolders: i } });
const N = [1, 2, 3, 4, 5, 6, 7], ca = (i) => coin(i).contract;
const flows = Object.fromEntries(N.map((i) => [ca(i), { pct: i / 10, ex: { Gate: i / 20, MEXC: i / 30 } }]));
const world = () => ({
  '/api/list': { tokens: N.map((i) => coin(i)) }, '/api/scan': { updatedAt: iso, tokens: N.map(scanCoin) },
  '/data/cexflow.json': { at: iso, hours: 24, tokens: flows, out: { hours: 24, tokens: flows } },
  '/data/hist/index.json': { days: ['2026-12-18', '2026-12-24', '2026-12-25'], mkt: { '2026-12-24': { at: NOW - 30 * 36e5, vol: 2e8, up: 100, dn: 200 }, '2026-12-25': { at: NOW - 6 * 36e5, vol: 3e8, up: 210, dn: 90 } } },
  '/data/hist/2026-12-25.json': { rows: N.map((i) => ({ id: 'A' + i, h: 1000 + 10 * i })) }, '/data/hist/2026-12-18.json': { rows: N.map((i) => ({ id: 'A' + i, h: 1000 })) },
  '/data/pumphours.json': { at: NOW, n: Array(24).fill(1000), up: Array.from({ length: 24 }, (_, h) => h) },
  '/api/airdrops': { totals: { priced: 361, below: 94.5, medChg: -93.3 } },
});
const from = (w) => async (p) => { assert.ok(w[p], 'unexpected source ' + p); return w[p]; };

test('every data post has four texts X and Telegram accept, and a card in both languages', async () => {
  for (const { key } of DATA) {
    const d = await collect(key, from(world()), NOW); assert.ok(d, key);
    const t = texts(key, d);
    for (const l of ['en', 'vi']) {
      assert.equal(xProblem(t['x_' + l]), null, `${key} ${l}`); assert.match(t['x_' + l], /NFA$/); assert.ok(t['tg_' + l].length <= 1024);
      assert.doesNotMatch(t['x_' + l] + t['tg_' + l] + JSON.stringify(card(key, l, d)), /undefined|NaN|null%/, key);
    }
  }
});
test('exchange flows wait for 20 hours of data, each direction on its own', async () => {
  const w = world(); w['/data/cexflow.json'].out.hours = 5;
  assert.equal(await collect('cexout', from(w), NOW), null);
  const d = await collect('cexin', from(w), NOW);
  assert.deepEqual(d.rows.map((r) => r.t.symbol), ['COIN7', 'COIN6', 'COIN5', 'COIN4', 'COIN3']);
  assert.equal(d.rows[0].v.en, '0.70%'); assert.equal(d.rows[0].m.k.en, 'Gate');
  delete w['/data/cexflow.json'].out; assert.equal(await collect('cexout', from(w), NOW), null); // file from before withdrawals were read
});
test('net buying and net selling by Binance users never mix', async () => {
  const buy = await collect('bnbuy', from(world()), NOW), sell = await collect('bnsell', from(world()), NOW);
  assert.deepEqual(buy.rows.map((r) => r.v.en), ['+$30K', '+$20K', '+$10K']); assert.deepEqual(sell.rows.map((r) => r.v.en), ['-$30K', '-$20K', '-$10K']);
});
test('stale scan, thin coins and missing days give no post', async () => {
  const w = world(); w['/api/scan'].updatedAt = new Date(NOW - 3 * 36e5).toISOString();
  assert.equal(await collect('oi', from(w), NOW), null);
  const v = world(); v['/api/scan'].tokens.forEach((t) => { t.liquidity = 1000; }); assert.equal(await collect('week', from(v), NOW), null);
  assert.equal(holderDays({ days: ['2026-12-17', '2026-12-25'] }, NOW), null);
});
test('unusual: one coin per signal, never the same coin twice', async () => {
  const d = await collect('odd', from(world()), NOW), s = d.rows.map((r) => r.t.symbol);
  assert.equal(new Set(s).size, s.length); assert.equal(s[0], 'COIN1');
});

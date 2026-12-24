import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './xposts.mjs';
import { oauthHeader } from './xpost.mjs';
import { plan } from '../scripts/x-tick.mjs';

const scanTok = (sym, o = {}) => ({ alphaId: 'A_' + sym, symbol: sym, total: 15, mc: 12.3e6, ch24h: 4.2, futSyms: ['X'], ...o });

test('posts: no URL, tag at the end, ≤280 chars, missing values left out', () => {
  const s = P.newListing({ symbol: 'NEW', chainName: 'BSC', marketCap: '5000000', liquidity: null, holders: '1200' }, undefined);
  assert.ok(!/https?:\/\//.test(s));
  assert.ok(s.endsWith('#BinanceAlpha · NFA'));
  assert.ok(!/Liquidity|Score|Futures/.test(s));
  assert.match(s, /MC: \$5\.0M/);
  const t = P.top5('daily', ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((x) => scanTok(x)));
  assert.ok(t.length <= 280 && /6\. \$F/.test(t) && !/\$G/.test(t));
  assert.equal(P.movers([scanTok('A', { ch24h: 5 })]), null);
});

test('plan: first run seeds, then new listings, daily top 5 once', async () => {
  const st = {}, list = [{ alphaId: 'A_A', symbol: 'A' }];
  const src = { list: async () => list, scan: async () => ({ tokens: [scanTok('A', { ch24h: 1 }), scanTok('B', { ch24h: 1 })], top5: ['A_A', 'A_B'] }), drops: async () => ({ upcoming: [] }) };
  let p = await plan(new Date('2026-12-12T01:00:00Z'), st, src);
  assert.equal(p.length, 0);
  list.push({ alphaId: 'A_B', symbol: 'B', marketCap: 2e6 });
  p = await plan(new Date('2026-12-12T03:00:00Z'), st, src);
  assert.deepEqual(p.map((x) => x.key), ['new:A_B', 'daily:2026-12-12']);
  st.posted = { 'daily:2026-12-12': 'x' };
  p = await plan(new Date('2026-12-12T03:10:00Z'), st, src);
  assert.equal(p.length, 0);
});

test('oauth header is well formed', () => {
  const h = oauthHeader('POST', 'https://api.x.com/2/tweets', { key: 'k', secret: 's', token: 't', tokenSecret: 'ts' }, 'nonce', 1);
  assert.match(h, /^OAuth oauth_consumer_key="k", oauth_nonce="nonce", oauth_signature="[^"]+", oauth_signature_method="HMAC-SHA1", oauth_timestamp="1", oauth_token="t", oauth_version="1.0"$/);
});

test('X version: at most 1 cashtag, ≤280, NFA never cut; Telegram keeps the $', () => {
  const long = ['GRIFFAIN', 'COLLECT', 'BLUAI', '龙虾龙虾', 'LONGSYMBOL', '$DOLLAR'].map((s) => scanTok(s, { ch24h: -24.4, mc: 137.5e6 }));
  for (const kind of ['daily', 'weekly', 'monthly']) {
    const s = P.top5(kind, long, { x: true });
    assert.equal(P.xProblem(s), null);
    assert.ok(s.endsWith('#BinanceAlpha · NFA') && /6\. DOLLAR/.test(s));
    const tg = P.top5(kind, long);
    assert.ok(tg.endsWith('#BinanceAlpha · NFA') && /1\. \$GRIFFAIN .*-24\.4%/.test(tg));
  }
  const raw = long.map((t) => ({ symbol: t.symbol.repeat(4), marketCap: 1e6 }));
  const batch = P.newListingBatch(raw, { x: true });
  assert.equal(P.xProblem(batch), null);
  assert.ok(batch.endsWith('NFA'));
  assert.equal(P.cashtags(P.movers(long.map((t) => ({ ...t, ch24h: 30 })), { x: true })), 0);
  assert.equal(P.cashtags(P.upcoming([{ sym: 'A', t: 0 }, { sym: 'B', t: 0 }], { x: true })), 0);
  assert.match(P.movers([scanTok('4', { ch24h: 30 }), scanTok('BR', { ch24h: 30 })], { x: true }), /• \$4 .*\n• BR /);
  assert.match(P.xProblem('$AB and $CD'), /2 cashtags/);
  assert.equal(P.cashtags('$AB · MC $28.6M'), 1);
});

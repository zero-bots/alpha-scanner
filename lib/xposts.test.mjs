import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from './xposts.mjs';
import { oauthHeader } from './xpost.mjs';

const tok = (symbol, o = {}) => ({ symbol, name: symbol, chain: 'BSC', mc: 137.5e6, liquidity: 1e6, holders: 21565, ch24h: -24.4, score: 48, listingTime: 1000, ...o });
const LONG = ['GRIFFAIN', 'COLLECT', 'BLUAI', '龙虾龙虾', 'LONGSYMBOLLONGSYMBOL', '$DOLLAR'].map((s) => tok(s));

test('four versions: X has at most 1 cashtag, ≤280 and the NFA line; Telegram keeps the $; English has no Vietnamese', () => {
  for (const p of [P.top6Post(LONG), P.moversPost('up', LONG.slice(0, 5)), P.moversPost('down', LONG.slice(0, 5)), P.listing(tok('NEW'), 2000)]) {
    assert.deepEqual(Object.keys(p).sort(), ['tg_en', 'tg_vi', 'x_en', 'x_vi']);
    for (const k of ['x_en', 'x_vi']) { assert.equal(P.xProblem(p[k]), null); assert.ok(p[k].endsWith('#BinanceAlpha · NFA')); }
    assert.ok(p.tg_vi.endsWith('Không phải lời khuyên đầu tư</i>')); assert.ok(p.tg_en.endsWith('Not financial advice</i>'));
    for (const t of Object.values(p)) assert.doesNotMatch(t, /https?:|\$\$|undefined|null|NaN/);
    assert.doesNotMatch(p.tg_en + p.x_en, /[ăđơưạ-ỹ]/i);
  }
  assert.match(P.top6Post(LONG).x_en, /6\. DOLLAR · 48\/100/);
  assert.match(P.top6Post(LONG).tg_vi, /1\. <b>\$GRIFFAIN<\/b> · 48\/100 · MC \$137\.5M · -24\.4%/);
  assert.match(P.moversPost('up', [tok('4'), tok('BR')]).x_en, /1\. \$4 .*\n2\. BR /); // $4 is no cashtag, a bare 4 is unreadable
});
test('listing: opening time only while it is ahead, missing values left out, HTML escaped', () => {
  const t = tok('A<B', { listingTime: Date.UTC(2026, 11, 26, 13, 30), liquidity: null, holders: 0 });
  const p = P.listing(t, Date.UTC(2026, 11, 26, 12));
  assert.match(p.tg_vi, /Mở lúc 20:30 ngày 26\/12 \(giờ VN\)/); assert.match(p.x_en, /Opens 2026-12-26 13:30 UTC/);
  assert.match(p.tg_en, /\$A&lt;B/); assert.match(p.x_vi, /\$A<B/);
  assert.doesNotMatch(Object.values(p).join(''), /Liquidity|Thanh khoản|Holders|Số ví/);
  assert.doesNotMatch(P.listing(t, t.listingTime + 1).x_en, /Opens/);
});
test('xProblem: cashtags, length, links count as 23', () => {
  assert.match(P.xProblem('$AB and $CD'), /2 mã/);
  assert.equal(P.cashtags('$AB · MC $28.6M'), 1);
  assert.match(P.xProblem('x'.repeat(281)), /281\/280/);
  assert.equal(P.xProblem('x'.repeat(250) + ' https://alpharadar.org/' + 'y'.repeat(200)), null);
});
test('oauth header is well formed', () => {
  const h = oauthHeader('POST', 'https://api.x.com/2/tweets', { key: 'k', secret: 's', token: 't', tokenSecret: 'ts' }, 'nonce', 1);
  assert.match(h, /^OAuth oauth_consumer_key="k", oauth_nonce="nonce", oauth_signature="[^"]+", oauth_signature_method="HMAC-SHA1", oauth_timestamp="1", oauth_token="t", oauth_version="1.0"$/);
});

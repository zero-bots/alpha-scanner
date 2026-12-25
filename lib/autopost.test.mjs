import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as A from './autopost.mjs';
import { dropTexts, xLen } from './drop.mjs';
import { postCardUrl, readCard } from './postcard.mjs';

const MIN = 6e4, at = (h, m = 0, d = 25) => Date.UTC(2026, 11, d, h, m); // UTC; Vietnam = +7
const tok = (i, o = {}) => ({ alphaId: 'A' + i, symbol: 'C' + i, name: 'Coin ' + i, chain: 'BSC', price: 1, mc: 1e7, liquidity: 1e6, volRaw: 1e6, mul: 1, holders: 10, ch24h: i * 5 - 32, listingTime: 0, icon: null, ...o });
const TOK = Array.from({ length: 12 }, (_, i) => tok(i + 1));
const KEYS = { ALPHA_DATA_TOKEN: 'd', TG_BOT_TOKEN: 'b', TG_WEBHOOK_SECRET: 's', TG_CHANNEL: '@en', TG_CHANNEL_VI: '@vi', X_API_KEY: 'app', X_API_SECRET: 'b', X_ACCESS_TOKEN: 'EN', X_ACCESS_SECRET: 'd', X_VI_ACCESS_TOKEN: 'VI', X_VI_ACCESS_SECRET: 'd' };
let files, rev, sent, tweets, reply, list;
beforeEach(() => {
  files = { 'subs.json': { drops: {} } }; rev = {}; sent = []; tweets = []; reply = {}; list = TOK;
  for (const k of ['X_POST_MODE', 'X_MONTHLY_BUDGET_USD', 'TG_CHANNEL_EN']) delete process.env[k];
  Object.assign(process.env, KEYS);
});
const J = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  u = String(u);
  const f = /contents\/(\w+\.json)$/.exec(u);
  if (f) {
    if (o.method === 'PUT') { const b = JSON.parse(o.body); if (String(b.sha) !== String(files[f[1]] && (rev[f[1]] || 0))) return J({}, 409); files[f[1]] = JSON.parse(Buffer.from(b.content, 'base64')); rev[f[1]] = (rev[f[1]] || 0) + 1; return J({}); }
    return files[f[1]] ? J({ content: Buffer.from(JSON.stringify(files[f[1]])).toString('base64'), sha: rev[f[1]] || 0 }) : J({}, 404);
  }
  if (u.endsWith('/api/list')) return J({ tokens: list });
  if (u.endsWith('/api/scan')) return J({ tokens: TOK.map((t) => ({ ...t, pot: { s: 50 } })), top5: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'] });
  if (u.includes('api.telegram.org')) { if (reply.tg === 'throw') throw new Error('timeout'); const b = o.body instanceof FormData ? Object.fromEntries(o.body) : JSON.parse(o.body); if (reply.tg) return J({ ok: false, description: reply.tg }); sent.push({ m: u.split('/').pop(), ...b }); return J({ ok: true, result: { message_id: sent.length } }); }
  if (u.includes('api.x.com')) {
    const who = /oauth_token="(\w+)"/.exec(o.headers.authorization)[1]; assert.match(o.headers.authorization, /oauth_consumer_key="app"/);
    if (u.endsWith('/2/media/upload')) return reply.media ? J({}, reply.media) : J({ data: { id: 'm' + who } });
    const b = JSON.parse(o.body); if (b.reply && reply.noReply) return J({}, 403); if (reply.x) return J({ e: 1 }, reply.x); tweets.push({ who, ...b }); return J({ data: { id: who + tweets.filter((t) => t.who === who).length } }, 201);
  }
  if (u.includes('/api/og')) return new Response('PNG', { headers: { 'content-type': 'image/png' } });
  throw new Error('unexpected ' + u);
};
const live = () => { process.env.X_POST_MODE = 'live'; };
const drop = (t, o = {}) => ({ sym: 'NEW', name: 'New', pts: 200, amt: 100, type: 'fcfs', slots: 10, price: 0.5, t, status: 'pending', ...o });
const by = (chat) => sent.filter((s) => s.chat_id === chat), who = (w) => tweets.filter((t) => t.who === w);
const VN = /[ăđơưạ-ỹ]/i;

test('clock: 20:00 gainers, 20:05 losers, 22:00 Top 6 (Vietnam), each once per place, in the right language', async () => {
  const seen = [];
  for (let t = at(0); t < at(24); t += 5 * MIN) for (const r of await A.tick(t)) { seen.push([new Date(t + 7 * 36e5).toISOString().slice(11, 16), r.key]); assert.equal(Object.keys(r.results).length, 4); }
  assert.deepEqual(seen, [['20:00', 'up5:2026-12-25'], ['20:05', 'down5:2026-12-25'], ['22:00', 'top6:2026-12-25']]);
  assert.equal(tweets.length, 0); // dry: X never called
  assert.equal(by('@en').length, 3); assert.equal(by('@vi').length, 3);
  for (const s of by('@en')) assert.doesNotMatch(s.caption, VN);
  for (const s of by('@vi')) assert.match(s.caption, VN);
  const lang = (s) => readCard(new URL(s.photo).searchParams.get('card'), new URL(s.photo).searchParams.get('sig')).l;
  assert.equal(lang(by('@en')[0]), 'en'); assert.equal(lang(by('@vi')[0]), 'vi');
  assert.equal(files['autopost.json'].done['up5:2026-12-25'].x_vi, 'dry');
});
test('places without a key or channel are skipped quietly and work once connected', async () => {
  for (const k of ['TG_CHANNEL_VI', 'X_VI_ACCESS_TOKEN', 'X_ACCESS_TOKEN']) delete process.env[k];
  const [r] = await A.tick(at(13)); assert.deepEqual(Object.keys(r.results), ['tg_en']);
  const s = await A.status(); assert.deepEqual(Object.values(s.targets).map((t) => t.connected), [true, false, false, false]); assert.equal(s.targets.tg_en.name, '@en');
  assert.doesNotMatch(JSON.stringify(s), /"app"/);
  assert.equal((await A.compose({ posts: { tg_vi: { text: 'a' } } })).tg_vi.error, 'chưa kết nối');
  process.env.TG_CHANNEL_VI = '@vi'; const [q] = await A.tick(at(13, 1)); assert.deepEqual(Object.keys(q.results), ['tg_vi']); assert.equal(by('@en').length, 1);
});
test('restart: late by up to 30 minutes still posts, later skips the day', async () => {
  assert.equal((await A.tick(at(13, 25))).length, 2);
  delete files['autopost.json']; delete rev['autopost.json'];
  assert.equal((await A.tick(at(13, 40))).length, 0);
});
test('two processes at once post once', async () => {
  await A.tick(at(1)); await Promise.all([A.tick(at(13)), A.tick(at(13))]);
  assert.equal(sent.length, 2);
});
test('thin coins are left out of the movers; losers are never coins that went up', () => {
  const T = [tok(1, { ch24h: 149251, volRaw: 3457 }), tok(2, { ch24h: 90, liquidity: 8000 }), tok(3, { ch24h: 70, volRaw: 1.2e5, mul: 4 }), tok(4, { ch24h: 9 }), tok(5, { ch24h: null })];
  assert.deepEqual(A.movers(T, 'up').map((t) => t.symbol), ['C4']); assert.deepEqual(A.movers(T, 'down'), []);
});
test('airdrop: ✅ posts to all four at once; the reminder replies to the right original in each place, with a poll', async () => {
  live(); const t = Date.now() + 5 * 36e5; files['subs.json'].drops.a = drop(t);
  sent.push({ chat_id: 'x' }); // so the two channels get different message ids
  const r = await A.publishDrop('a', 7);
  assert.ok(Object.values(r.results).every((q) => q.ok)); assert.match(r.results.x_vi.url, /status\/VI1$/); assert.match(r.results.tg_en.url, /^https:\/\/t\.me\/en\/\d+$/);
  assert.ok((await A.publishDrop('a', 7)).error); assert.equal(tweets.length, 2);
  assert.deepEqual(who('EN')[0].media, { media_ids: ['mEN'] }); assert.doesNotMatch(who('EN')[0].text, VN); assert.match(who('VI')[0].text, VN);
  await A.tick(t - 21 * MIN); assert.equal(tweets.length, 2);
  const ids = files['autopost.json'].done['drop:a'].ids; assert.notEqual(ids.tg_en, ids.tg_vi);
  await A.tick(t - 20 * MIN); await A.tick(t - 15 * MIN);
  assert.equal(who('EN')[1].reply.in_reply_to_tweet_id, 'EN1'); assert.equal(who('VI')[1].reply.in_reply_to_tweet_id, 'VI1'); assert.equal(tweets.length, 4);
  assert.match(who('EN')[1].text, /opens in 20 min/); assert.match(who('VI')[1].text, /Còn 20 phút/); for (const w of ['EN', 'VI']) for (const o of who(w)[1].poll.options) assert.ok([...o].length <= 25);
  for (const [c, k] of [['@en', 'tg_en'], ['@vi', 'tg_vi']]) { const [post, rem, poll] = by(c); assert.equal(post.reply_parameters, undefined); assert.equal(rem.reply_parameters.message_id, ids[k]); assert.equal(poll.m, 'sendPoll'); assert.equal(by(c).length, 3); }
});
test('airdrop: cancelled, switched off, opened', async () => {
  live(); files['subs.json'].drops = { a: drop(at(12), { status: 'cancelled' }), b: drop(at(7), { status: 'posted' }), c: drop(at(12)) };
  await A.tick(at(8)); assert.equal(tweets.length + sent.length, 0);
  await A.setOn('drop', false); assert.ok((await A.publishDrop('c')).error); assert.equal(files['subs.json'].drops.c.status, 'pending');
});
test('X refuses the reply: the reminder goes out as its own post', async () => {
  live(); reply.noReply = true; const t = Date.now() + 36e5; files['subs.json'].drops.a = drop(t);
  await A.publishDrop('a'); await A.tick(t - 20 * MIN);
  assert.equal(tweets.length, 4); assert.equal(tweets[3].reply, undefined);
});
test('airdrop texts: all four versions, X fits even with long values', () => {
  const d = drop(at(12), { sym: 'LONGSYMBOL', name: 'A <Very> Long Project Name Here', amt: 123456.5, slots: 1234567, price: 0.00001234, priceSrc: 'premarket', priceAt: at(1) });
  for (const k of ['drop', 'claim']) { const x = dropTexts(d, k); for (const q of ['x_en', 'x_vi']) { assert.ok(xLen(x[q]) <= 280, k + q + xLen(x[q])); assert.ok(x[q].endsWith('#BinanceAlpha · NFA')); assert.match(x[q], /<Very>/); } for (const q of ['tg_en', 'tg_vi']) assert.match(x[q], /&lt;Very&gt;/); assert.doesNotMatch(x.tg_en, VN); }
});
test('new token: first run only learns the list, then one post; an old token coming back is not new', async () => {
  await A.tick(at(1)); assert.equal(sent.length, 0);
  list = [...TOK, tok(20, { listingTime: at(2) }), tok(21, { listingTime: at(2, 0, 1) })];
  await A.tick(at(2)); await A.tick(at(2, 5));
  assert.equal(sent.length, 2); assert.match(by('@vi')[0].caption, /Token mới.*\n\n<b>\$C20/); assert.match(sent[0].reply_markup.inline_keyboard[0][0].url, /\/t\/C20$/);
});
test('failures: refused = 3 tries, no answer = never again', async () => {
  await A.tick(at(1)); reply.tg = 'Bad Request';
  for (const m of [0, 5, 10, 15, 20]) await A.tick(at(15, m));
  assert.equal(files['autopost.json'].done['top6:2026-12-25'].tg_en, 3);
  reply.tg = 'throw'; await A.tick(at(15, 0, 26)); reply.tg = null; await A.tick(at(15, 5, 26));
  assert.equal(sent.length, 0); assert.equal(files['autopost.json'].done['top6:2026-12-26'].tg_vi, 'unsure');
});
test('switches: kind, place and master; nothing turns X live', async () => {
  await A.setOn('up5', false, 1); await A.setOn('tg_en', false, 1);
  await A.tick(at(13, 5)); assert.equal(by('@en').length, 0); assert.equal(by('@vi').length, 1);
  assert.equal(await A.isOn('down5', 'tg_en'), false); assert.equal(await A.isOn('down5', 'x_en'), true);
  await A.setOn('tg_en', true); await A.setOn('all', false);
  const s = await A.status(); assert.equal(s.paused, true); assert.equal(s.kinds.up5.on, false); assert.equal(s.kinds.top6.on, true); assert.equal(s.targets.x_en.mode, 'dry');
  await A.setOn('x_en', true); assert.equal((await A.status()).targets.x_en.mode, 'dry');
  await assert.rejects(A.setOn('live', true));
});
test('postNow: runs while switched off, posts the previewed version, only where asked', async () => {
  await A.setOn('up5', false);
  const p = await A.preview('up5'); assert.deepEqual(JSON.parse(JSON.stringify(p)), p); assert.deepEqual(Object.keys(p.posts), A.SINKS.map((s) => s.key));
  const r = await A.postNow('up5', 7, p, ['tg_vi']);
  assert.deepEqual(Object.keys(r), ['tg_vi']); assert.equal(sent.length, 1); assert.equal(sent[0].caption, p.posts.tg_vi.text); assert.equal(sent[0].photo, p.posts.tg_vi.photo);
  assert.equal((await A.status()).recent[0].by, 7); assert.equal(await A.preview('drop'), null);
});
test('compose: own text and picture per place; one bad place stops all of them', async () => {
  live(); const png = 'data:image/png;base64,' + Buffer.from('x').toString('base64');
  let r = await A.compose({ posts: { tg_en: { text: 'ok' }, x_en: { text: '$AB $CD' } } }); assert.equal(r.tg_en.ok, false); assert.match(r.x_en.error, /2 mã/); assert.equal(sent.length, 0);
  r = await A.compose({ posts: { tg_en: { text: '<b>hi</b>', photo: png }, x_vi: { text: 'chào', photo: png } }, by: 1 });
  assert.ok(r.tg_en.ok && r.x_vi.ok); assert.equal(sent[0].caption, '<b>hi</b>'); assert.equal(sent[0].parse_mode, undefined); assert.ok(sent[0].photo instanceof Blob); assert.equal(tweets[0].who, 'VI'); assert.deepEqual(tweets[0].media, { media_ids: ['mVI'] });
  assert.equal(files['autopost.json'].recent.length, 1);
  reply.media = 400; r = await A.compose({ posts: { x_en: { text: 'a', photo: png } } }); assert.equal(r.x_en.ok, false); assert.equal(tweets.length, 1);
  for (const [k, b] of [['tg_en', {}], ['x_en', { text: 'a', photo: 'http://x' }], ['tg_vi', { text: 'a', photo: 'data:text/html;base64,AA' }], ['tg_en', { text: 'x'.repeat(1025), photo: png }]]) assert.equal((await A.compose({ posts: { [k]: b } }))[k].ok, false);
});
test('X budget covers both accounts and links cost more', async () => {
  live(); process.env.X_MONTHLY_BUDGET_USD = '0.03';
  const r = await A.compose({ posts: { x_en: { text: 'a' }, x_vi: { text: 'b' } } }); assert.ok(r.x_en.ok && r.x_vi.ok);
  assert.match((await A.compose({ posts: { x_en: { text: 'c' } } })).x_en.error, /hết ngân sách X/);
  process.env.X_MONTHLY_BUDGET_USD = '0.2'; assert.equal((await A.compose({ posts: { x_en: { text: 'https://a.b' } } })).x_en.ok, false);
  assert.equal(tweets.length, 2);
});
test('card links are signed', () => {
  const u = new URL(postCardUrl('https://a.b', { k: 'up5', r: [] })), d = u.searchParams.get('card'), s = u.searchParams.get('sig');
  assert.equal(readCard(d, s).k, 'up5'); assert.equal(readCard(d, 'x'.repeat(24)), null); assert.equal(readCard(Buffer.from('{"k":"top6"}').toString('base64url'), s), null);
});

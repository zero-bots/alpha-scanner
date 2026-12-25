import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { livePrices, setLang, tick } from './alerts.mjs';
import { T } from './tgtexts.mjs';
import { alertTimer, nextTick } from '../server.mjs';

// In-memory stand-in for the private GitHub store, Telegram and the site
Object.assign(process.env, { TG_BOT_TOKEN: 'x', TG_WEBHOOK_SECRET: 's', ALPHA_DATA_TOKEN: 'd' });
const snap = JSON.parse(await readFile(new URL('../data/snapshot.json', import.meta.url)));
let store = {}, list = [], refuse = () => false;
const sent = [], j = (o) => ({ ok: true, status: 200, json: async () => structuredClone(o), text: async () => '' });
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.includes('api.telegram.org')) { const m = url.split('/').pop(); if (refuse(m)) return j({ ok: false, description: 'no' }); sent.push({ m, ...JSON.parse(o.body) }); return j({ ok: true }); }
  if (url.includes('api.github.com')) {
    if (o.method === 'PUT') { store = JSON.parse(Buffer.from(JSON.parse(o.body).content, 'base64')); return j({}); }
    return j({ sha: 'a', content: Buffer.from(JSON.stringify(store)).toString('base64') });
  }
  if (url.includes('alpha/all/token/list')) return j({ data: list });
  if (url.includes('/api/airdrops')) return j({ upcoming: [] });
  if (url.includes('cexflow')) return j({ tokens: {} });
  return j(snap);
};
const load = async (n) => (await import('../api/tg.js?fresh=' + n)).default; // a new query = a restarted server
const call = (h, req) => new Promise((done) => {
  const res = { status(c) { this.code = c; return this; }, json() { done(this.code); }, end() { done(this.code); } };
  h({ method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 's', 'x-cron-secret': 's' }, ...req }, res);
});
const say = (h, text, id = 7) => call(h, { body: { message: { chat: { id }, text } } });
const pick = (h, l, id = 7) => call(h, { body: { callback_query: { id: 'q', data: `l:${l}:`, message: { chat: { id } } } } });

test('language survives a restart, and /stop forgets it', async () => {
  let h = await load(1);
  await pick(h, 'vi');
  assert.deepEqual(store.lang, { 7: 'vi' });
  h = await load(2);
  await say(h, '/top6'); assert.match(sent.at(-1).text, /Top 6 tiềm năng/);
  await say(h, '/top6', 8); assert.match(sent.at(-1).text, /Top 6 potential/); // other chats stay English
  await say(h, '/stop'); assert.deepEqual(store.lang, {});
  h = await load(3);
  await say(h, '/top6'); assert.match(sent.at(-1).text, /Top 6 potential/);
});

test('setLang: alerts of a subscriber follow, no write when nothing changes', () => {
  const s = { 7: { l: 'en' } };
  assert.equal(setLang(s, 7, 'vi'), true); assert.equal(s[7].l, 'vi');
  assert.equal(setLang(s, 7, 'vi'), false);
  assert.equal(setLang(s, 7, 'en'), true); assert.deepEqual(s, { 7: { l: 'en' }, lang: {} });
  tick(s, { tokens: [] }, []); assert.deepEqual(s.lang, {});
});

test('livePrices replaces only good values', () => {
  const d = { tokens: [{ alphaId: 'A', price: 1, ch24h: 2 }, { alphaId: 'B', price: 1, ch24h: 2 }, { alphaId: 'C', price: 1, ch24h: 2 }] };
  livePrices(d, [{ alphaId: 'A', price: '3', percentChange24h: '-4' }, { alphaId: 'B', price: '0', percentChange24h: null }]);
  assert.deepEqual(d.tokens.map((t) => [t.price, t.ch24h]), [[3, -4], [1, 2], [1, 2]]);
  livePrices(d, null);
});

test('alert tick uses the live price, not the cached scan, and fires once', async () => {
  const h = await load(4), t = snap.tokens[0];
  store = { 7: { l: 'vi', a: [{ s: t.symbol.toUpperCase(), op: '>', p: t.price * 2 }] } }; sent.length = 0;
  assert.equal(await call(h, { query: { alerts: '1' } }), 200); assert.equal(sent.length, 0);
  list = [{ alphaId: t.alphaId, price: String(t.price * 3), percentChange24h: '1' }];
  await call(h, { query: { alerts: '1' } });
  assert.equal(sent.length, 1); assert.match(sent[0].text, /đang ở/);
  await call(h, { query: { alerts: '1' } }); assert.equal(sent.length, 1);
});

test('server timer: off without keys, calls the tick with the secret, never overlaps', async () => {
  assert.equal(alertTimer({}), null);
  const env = { TG_BOT_TOKEN: 'x', TG_WEBHOOK_SECRET: 's', ALPHA_DATA_TOKEN: 'd' };
  assert.equal(alertTimer({ ...env, TG_ALERT_TIMER: 'off' }), null);
  const seen = []; let release;
  const t = alertTimer(env, (r) => { seen.push(r.url.split('tg-alerts')[1]); assert.equal(r.headers.get('x-cron-secret'), 's'); return new Promise((ok) => { release = () => ok({ status: 200 }); }); });
  t.stop();
  const a = t.run(); await t.run(); assert.deepEqual(seen, ['']); // second call skipped while busy
  release(); await a; const b = t.run(); release(); await b; assert.deepEqual(seen, ['', '']);
  const full = Date.UTC(2026, 0, 1, 12, 10), half = full + 3e5;
  assert.equal(nextTick(full), half); assert.equal(nextTick(half - 1), half); assert.equal(nextTick(full, 6e5), full + 6e5);
});

test('command menu: useful commands present, within Telegram limits', () => {
  for (const t of Object.values(T)) {
    const names = t.cmds.map(([c]) => c);
    for (const c of ['top6', 'token', 'watch', 'alert', 'sub', 'list', 'stop', 'lang', 'help']) assert.ok(names.includes(c), c);
    assert.ok(!names.includes('top5'));
    for (const [c, d] of t.cmds) { assert.match(c, /^[a-z0-9_]{1,32}$/); assert.ok(d.length <= 256); }
    assert.ok(t.short.length <= 120 && t.desc.length <= 512);
  }
});

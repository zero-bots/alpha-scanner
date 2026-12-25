import test from 'node:test';
import assert from 'node:assert/strict';
process.env.TG_BOT_TOKEN = 'test:token';
const { secp256k1 } = await import('@noble/curves/secp256k1');
const { keccak_256 } = await import('@noble/hashes/sha3');
const wallet = (n) => { const k = new Uint8Array(32).fill(n), hex = (b) => Buffer.from(b).toString('hex'), addr = '0x' + hex(keccak_256(secp256k1.getPublicKey(k, false).slice(1)).slice(-20));
  return { addr, sign: (m) => { const b = Buffer.from(m), s = secp256k1.sign(keccak_256(Buffer.concat([Buffer.from(`\x19Ethereum Signed Message:\n${b.length}`), b])), k); return '0x' + s.toCompactHex() + (27 + s.recovery).toString(16); } }; };
const ME = wallet(1), OTHER = wallet(2);
process.env.ADMIN_WALLETS = ` ${auth0(ME.addr)}, 0xbad`;
function auth0(a) { return a.toUpperCase().replace('0X', '0x'); } // any letter case works
const auth = await import('./adminauth.mjs');
const { makeLive, flows, toEvent, bigTransfers } = await import('./onchain.mjs');
const { default: admin, deps, goodPhoto } = await import('../api/admin.js');
const { clean, goodId } = await import('./library.mjs');
const { run } = await import('../netlify/functions/api.mjs');

const O = { origin: 'https://alpharadar.org', host: 'alpharadar.org', 'content-type': 'application/json' };
const post = async (body, h = {}) => { const r = await run(admin, new Request('https://alpharadar.org/api/admin', { method: 'POST', headers: { ...O, ...h }, body: JSON.stringify(body) }), {}); return { s: r.status, j: await r.json(), c: r.headers.get('set-cookie'), cc: r.headers.get('cache-control') }; };
const sess = (uid) => ({ cookie: `a=1; ar_admin=${auth.sign('sess', uid, 6e4)}` });
const sent = [];
const P = { KINDS: [{ key: 'up5', manual: true }, { key: 'drop' }], preview: async (k) => ({ kind: k, posts: { tg_en: { text: 'now ' + k, photo: 'https://alpharadar.org/c.png', html: true }, x_vi: { text: 'v' } } }), postNow: async (...a) => { sent.push(a); return { tg_en: { ok: true } }; }, checkX: (t) => (t.length > 280 ? 'too long' : null), status: async () => ({ paused: false, kinds: {}, targets: { tg_en: { connected: true }, x_en: { connected: true }, tg_vi: { connected: true }, x_vi: { connected: false } } }), setOn: async (...a) => { sent.push(a); }, compose: async (p) => { sent.push(p); return Object.fromEntries(Object.keys(p.posts).map((k) => [k, { ok: true }])); } };
deps.post = async () => P;

test('wallet login: right wallet, right text, once, 5 minutes, never usable as a session', () => {
  assert.equal(ME.addr, '0x1a642f0e3c3af545e7acbd38b07251b3990914f1'); // known address of this key
  const c = auth.challenge(ME.addr); assert.match(c.message, /^alpharadar\.org wants you/); assert.match(c.message, /no transaction/);
  assert.equal(auth.sessionOf('ar_admin=' + c.token), null);
  assert.equal(auth.useLogin(c.token, OTHER.sign(c.message)).error, 'signature');
  assert.equal(auth.useLogin(c.token, ME.sign(c.message + ' ')).error, 'signature');
  for (const bad of ['', null, '0x12', '0x' + '0'.repeat(130), '0x' + 'f'.repeat(130)]) assert.equal(auth.useLogin(c.token, bad).error, 'signature');
  assert.equal(auth.useLogin(c.token.replace(ME.addr, OTHER.addr), OTHER.sign(c.message)).error, 'expired'); // changed token
  assert.equal(auth.useLogin(c.token, ME.sign(c.message), Date.now() + 6 * 6e4).error, 'expired');
  const o = auth.challenge(OTHER.addr); assert.equal(auth.useLogin(o.token, OTHER.sign(o.message)).error, 'denied');
  const r = auth.useLogin(c.token, ME.sign(c.message));
  assert.equal(r.uid, ME.addr); assert.equal(auth.sessionOf('ar_admin=' + r.session).uid, ME.addr);
  assert.equal(auth.useLogin(c.token, ME.sign(c.message)).error, 'expired');
  assert.equal(auth.verify('login', r.session), null); assert.equal(auth.challenge('0x12'), null);
  assert.equal(auth.checksum('0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed'), '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed'); // EIP-55 example
});
test('admin API refuses other sites, visitors, other wallets, GET, and everyone when no owner is set', async () => {
  assert.equal((await post({ a: 'me' })).s, 401);
  assert.equal((await post({ a: 'me' }, { ...sess(ME.addr), origin: 'https://evil.example' })).s, 403);
  assert.equal((await post({ a: 'me' }, sess(OTHER.addr))).s, 403);
  const g = await run(admin, new Request('https://alpharadar.org/api/admin', { headers: { ...O, ...sess(ME.addr) } }), {}); assert.equal(g.status, 405);
  assert.equal((await post({ a: 'nonce', address: ME.addr }, { origin: 'https://old.example', host: 'old.example' })).s, 403);
  const c = (await post({ a: 'nonce', address: ME.addr })).j, ok = await post({ a: 'login', token: c.token, sig: ME.sign(c.message) });
  assert.equal(ok.s, 200); assert.match(ok.c, /HttpOnly; Secure; SameSite=Strict/); assert.match(ok.cc, /no-store/);
  const w = process.env.ADMIN_WALLETS; process.env.ADMIN_WALLETS = '';
  try { assert.equal((await post({ a: 'nonce', address: ME.addr })).s, 503); assert.equal((await post({ a: 'me' }, sess(ME.addr))).s, 403);
    sent.length = 0; assert.equal((await post({ a: 'post', rid: 'abcdefgh1', posts: { tg_en: 'x' } }, sess(ME.addr))).s, 403); assert.equal(sent.length, 0); } finally { process.env.ADMIN_WALLETS = w; }
});
test('library: only known fields are kept, bad records are refused', async () => {
  const it = { tpl: 'gm', v: { en: { big: 'GM', x: 5, __proto__: { a: 'b' } }, vi: { big: 'Chào' } }, t: { tg_en: 'hi', fb: 'no' }, s: { fmt: 'x', scale: 100, evil: 'x' } };
  assert.deepEqual(clean('gm', it), { tpl: 'gm', v: { en: { big: 'GM' }, vi: { big: 'Chào' } }, t: { tg_en: 'hi' }, s: { fmt: 'x', scale: 100 } });
  assert.equal(clean('my-abc123', it), null); assert.equal(clean('my-abc123', { ...it, name: ' Bài 1 ' }).name, 'Bài 1');
  for (const [id, x] of [['__proto__', it], ['top5', it], ['gm', null], ['gm', {}], ['gm', { ...it, tpl: '../x' }]]) assert.equal(clean(id, x), null);
  const kept = {}; deps.library = { goodId, all: async () => kept, save: async (id, x, by) => { const o = clean(id, x); if (o) kept[id] = { ...o, by }; return o && kept; }, remove: async (id) => { delete kept[id]; return kept; } };
  assert.equal((await post({ a: 'save', id: 'gm', item: it })).s, 401);
  assert.equal((await post({ a: 'save', id: 'gm', item: it }, sess(ME.addr))).j.items.gm.by, ME.addr);
  assert.equal((await post({ a: 'save', id: 'top5', item: it }, sess(ME.addr))).s, 400);
  assert.deepEqual((await post({ a: 'del', id: 'gm' }, sess(ME.addr))).j, { items: {} });
});
test('a post goes out once, each place with its own text and image', async () => {
  sent.length = 0; const en = 'data:image/png;base64,AAAA', vi = 'data:image/png;base64,BBBB', b = { a: 'post', rid: 'abcdefgh2', posts: { tg_en: 'en', x_en: 'en short', tg_vi: 'vi' }, photos: { en, vi } }, me = sess(ME.addr);
  const r = await post(b, me);
  assert.deepEqual(r.j, { tg_en: { ok: true }, x_en: { ok: true }, tg_vi: { ok: true } });
  assert.deepEqual(sent, [{ posts: { tg_en: { text: 'en', photo: en }, x_en: { text: 'en short', photo: en }, tg_vi: { text: 'vi', photo: vi } }, by: ME.addr }]);
  assert.equal((await post(b, me)).s, 409);
  for (const [i, posts] of [{ x_en: 'a'.repeat(281), tg_en: 'ok' }, { tg_vi: 'v'.repeat(1025) }, { x_vi: 'not connected' }, { fb: 'x' }, {}].entries()) assert.equal((await post({ ...b, rid: 'abcdefgh-' + i, posts }, me)).s, 400);
  assert.equal(sent.length, 1); // one bad place stops the whole post
  assert.ok(!goodPhoto('https://evil/x.png')); assert.ok(!goodPhoto('data:image/svg+xml;base64,AAAA'));
  assert.equal((await post({ a: 'set', key: 'xMode', on: true }, sess(ME.addr))).s, 400);
});

test('a ready-made post: exactly the previewed one goes out, once, to connected places only', async () => {
  sent.length = 0; const me = sess(ME.addr);
  assert.equal((await post({ a: 'preview', key: 'drop' }, me)).s, 400);
  const p = (await post({ a: 'preview', key: 'up5' }, me)).j; assert.equal(p.posts.tg_en.text, 'now up5');
  for (const to of [[], ['x_vi'], ['fb'], ['tg_vi']]) assert.equal((await post({ a: 'now', id: p.id, to }, me)).s, 400);
  assert.equal(sent.length, 0);
  assert.equal((await post({ a: 'now', id: p.id, to: ['tg_en'] }, me)).s, 200);
  assert.equal((await post({ a: 'now', id: p.id, to: ['tg_en'] }, me)).s, 410);
  assert.equal(sent.length, 1); assert.equal(sent[0][0], 'up5'); assert.equal(sent[0][1], ME.addr); assert.equal(sent[0][2].posts.tg_en.text, 'now up5'); assert.deepEqual(sent[0][3], ['tg_en']);
});

const CA = '0x' + 'a'.repeat(40), EX = '0x' + 'b'.repeat(40), EX2 = '0x' + 'c'.repeat(40), U = '0x' + 'd'.repeat(40), pad = (a) => '0x' + a.slice(2).padStart(64, '0');
const T = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const log = (from, to, v, block, i = 0) => ({ address: CA, topics: [T, pad(from), pad(to)], data: '0x' + BigInt(v).toString(16).padStart(64, '0'), blockNumber: '0x' + block.toString(16), transactionHash: '0x' + block + i, logIndex: '0x' + i });
const W = new Map([[EX, 'Binance'], [EX2, 'OKX']]), tok = { symbol: 'AAA', chainId: '56', contract: CA, dec: 18, price: 2 };
test('live flows: only moves between an exchange and an outside wallet, new blocks only, no hidden gaps', async () => {
  let head = 100000, now = 1e9, fail = false; const asked = [];
  const chain = [log(U, EX, 5n * 10n ** 18n, 99000), log(EX, U, 10n ** 18n, 99500, 1), log(EX, EX2, 9n * 10n ** 18n, 99600, 2), log(U, EX, 7n * 10n ** 18n, 100040, 3)];
  const rpc = async (m, [q]) => {
    if (m === 'eth_getBlockByNumber') { const n = q === 'latest' ? head : parseInt(q, 16); return { number: '0x' + n.toString(16), timestamp: '0x' + Math.round(1.7e9 + n * 0.5).toString(16) }; }
    if (fail) throw new Error('down');
    asked.push([parseInt(q.fromBlock, 16), parseInt(q.toBlock, 16)]);
    return chain.filter((l) => { const n = parseInt(l.blockNumber, 16), side = q.topics.length === 2 ? 1 : 2; return n >= parseInt(q.fromBlock, 16) && n <= parseInt(q.toBlock, 16) && q.topics[side].includes(l.topics[side]); });
  };
  const live = makeLive({ rpc, W, list: async () => [tok], now: () => now });
  const a = await live();
  assert.deepEqual(a.events.map((e) => [e.dir, e.ex, e.amount]), [['out', 'Binance', 1], ['in', 'Binance', 5]]);
  assert.equal(a.minutes, 30); assert.equal(asked[0][0], 100000 - 3600);
  const f = flows(a.events, () => 2)[0]; assert.deepEqual([f.in, f.out, f.net, f.top], [10, 2, 8, 'Binance']);
  head = 100050; now += 1000; asked.length = 0; await live(); assert.equal(asked.length, 0); // not more than one read per 20 s
  now += 20000; fail = true; await live(); await new Promise((r) => setTimeout(r, 5)); const e = await live(); assert.equal(e.head, 100000); assert.equal(e.error, 'down');
  now += 20000; fail = false; await live(); await new Promise((r) => setTimeout(r, 5)); const g = await live();
  assert.equal(asked[0][0], 100001); assert.equal(g.events.length, 3); assert.equal(g.error, null); // the failed span was read again
  head = 100200; now += 120000; assert.equal((await live()).head, 100200); // after a break the answer waits for fresh data
  assert.equal(toEvent(log(U, EX, 1n, 5), new Map([[CA, { symbol: 'X', dec: null }]]), W), null);
});
test('busy token: a refused span is cut until the node answers', async () => {
  const rpc = async (m, [q]) => { if (m === 'eth_getBlockByNumber') return { number: '0x' + (100000).toString(16), timestamp: '0x65000000' }; if (parseInt(q.toBlock, 16) - parseInt(q.fromBlock, 16) > 600) throw new Error('too many'); return [log(U, EX, 10n ** 18n, 99990), log(U, EX2, 3n * 10n ** 18n, 99991)]; };
  const r = await bigTransfers(tok, { rpc, W }); assert.deepEqual(r.rows.map((x) => [x.amount, x.toEx]), [[3, 'OKX'], [1, 'Binance']]);
});

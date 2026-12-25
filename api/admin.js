// POST /api/admin { a: action, ... }: the private /studio/admin page. POST only, on purpose: server.mjs shares one in-flight answer
// between equal GET requests, which must never happen with private data.
// Login and who may enter: lib/adminauth.mjs (wallet signature, ADMIN_WALLETS). Saved edits: lib/library.mjs. Posting: lib/autopost.mjs.
import { randomUUID } from 'node:crypto';
import * as auth from '../lib/adminauth.mjs';
import * as library from '../lib/library.mjs';
import { makeLive, flows, bigTransfers } from '../lib/onchain.mjs';

const SITE = process.env.SITE_URL || 'https://alpharadar.org';
const LISTMS = 10000; let L = { at: 0, tokens: [] };
export async function tokenList() {
  if (Date.now() - L.at < LISTMS) return L.tokens;
  const j = await fetch(SITE + '/api/list', { signal: AbortSignal.timeout(15000) }).then((r) => r.json());
  if (!j.tokens || !j.tokens.length) throw new Error('list unavailable');
  L = { at: Date.now(), srcAt: Date.parse(j.at), tokens: j.tokens };
  return L.tokens;
}
const live = makeLive({ list: tokenList });
const lib = (p) => import(p).catch((e) => { if (e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; });
export const deps = {
  post: () => lib('../lib/autopost.mjs'),
  list: tokenList, live, big: bigTransfers, library,
};

const done = new Map(); // request ids already posted: a double tap or a retry never posts twice
const manual = (P) => P.KINDS.filter((k) => k.manual).map(({ key, name, group }) => ({ key, name, group }));
const READY = 10 * 6e4, ready = new Map();
const DEST = ['tg_en', 'tg_vi', 'x_en', 'x_vi'], MAXIMG = 7e6; // 5 MB file as base64
export const goodPhoto = (p) => p == null || (typeof p === 'string' && p.length <= MAXIMG && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(p));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, private');
  const say = (s, o) => res.status(s).json(o), b = req.body && typeof req.body === 'object' ? req.body : {};
  if (req.method !== 'POST') return say(405, { error: 'POST only' });
  let host = null; try { host = new URL(req.headers.origin).host; } catch { /* no origin */ }
  if (!host || host !== req.headers.host) return say(403, { error: 'origin' });
  if (!process.env.TG_BOT_TOKEN) return say(503, { error: 'off' });

  if (b.a === 'nonce' || b.a === 'login') {
    if (host !== auth.siteHost()) return say(403, { error: 'host', url: auth.loginLink() }); // the text to sign names one site only
    if (!auth.wallets().length) return say(503, { error: 'nowallet' }); // no owner address set yet: closed to everyone
    if (b.a === 'nonce') { const c = auth.challenge(b.address); return c ? say(200, c) : say(400, { error: 'address' }); }
    const s = auth.useLogin(b.token, b.sig);
    if (s.error) return say(s.error === 'denied' ? 403 : 401, { error: s.error });
    res.setHeader('Set-Cookie', auth.cookie(s.session));
    return say(200, { ok: true, uid: s.uid });
  }
  if (b.a === 'logout') { res.setHeader('Set-Cookie', auth.cookie('', 0)); return say(200, { ok: true }); }

  const me = auth.sessionOf(req.headers.cookie);
  if (!me) return say(401, { error: 'login' });
  if (!auth.isAdmin(me.uid)) return say(403, { error: 'denied' }); // removed from ADMIN_WALLETS: out at once, even with a session
  try {
    if (b.a === 'me') return say(200, { ok: true, uid: me.uid });
    if (b.a === 'live') {
      const list = await deps.list(), P = new Map(list.filter((t) => t.contract).map((t) => [t.contract.toLowerCase(), t.price]));
      const c = await deps.live().catch((e) => ({ ok: false, error: e.message })), usd = (e) => { const p = P.get(e.ca); return p == null ? null : e.amount * p; };
      const pick = ({ alphaId, symbol, name, chain, chainId, contract, icon, price, mc, liquidity, volRaw, ch24h, holders, trades }) => ({ alphaId, symbol, name, chain, chainId, contract, icon, price, mc, liquidity, volRaw, ch24h, holders, trades });
      const chain = c.ok ? { ...c, flows: flows(c.events, (ca) => P.get(ca)), events: c.events.map((e) => ({ ...e, usd: usd(e) })).sort((x, y) => (y.usd || 0) - (x.usd || 0)).slice(0, 60), latest: c.events.slice(0, 40).map((e) => ({ ...e, usd: usd(e) })), count: c.events.length } : c;
      return say(200, { at: Date.now(), listAt: L.srcAt || null, list: list.map(pick), chain });
    }
    if (b.a === 'token') {
      const t = (await deps.list()).find((x) => x.alphaId === b.id);
      if (!t) return say(404, { error: 'token' });
      if (String(t.chainId) !== '56' || t.dec == null || !/^0x[0-9a-fA-F]{40}$/.test(t.contract || '')) return say(200, { supported: false });
      const r = await deps.big(t);
      return say(200, { supported: true, ...r, rows: r.rows.map((x) => ({ ...x, usd: t.price == null ? null : x.amount * t.price })) });
    }
    if (b.a === 'lib') return say(200, { items: await deps.library.all() });
    if (b.a === 'save') { const items = await deps.library.save(b.id, b.item, me.uid); return items ? say(200, { items }) : say(400, { error: 'chưa lưu được bài này' }); }
    if (b.a === 'del') return deps.library.goodId(b.id) ? say(200, { items: await deps.library.remove(b.id) }) : say(400, { error: 'id' });
    const P = await deps.post();
    if (b.a === 'status') return say(200, P ? { on: true, ready: manual(P), ...(await P.status()) } : { on: false });
    if (!P) return say(503, { error: 'posting is not installed yet' });
    if (b.a === 'set') {
      if (typeof b.on !== 'boolean' || !['all', ...DEST, ...P.KINDS.map((k) => k.key)].includes(b.key)) return say(400, { error: 'bad key' });
      await P.setOn(b.key, b.on, me.uid);
      return say(200, { on: true, ready: manual(P), ...(await P.status()) });
    }
    // a ready-made post: what was previewed is kept here, so exactly that goes out
    if (b.a === 'preview') {
      if (!P.KINDS.some((k) => k.key === b.key && k.manual)) return say(400, { error: 'bad key' });
      const pre = await P.preview(b.key); if (!pre) return say(200, { none: true });
      for (const [k, v] of ready) if (Date.now() - v.at > READY) ready.delete(k);
      const id = randomUUID(); ready.set(id, { at: Date.now(), key: b.key, pre });
      return say(200, { id, at: Date.now(), posts: Object.fromEntries(DEST.filter((k) => pre.posts[k]).map((k) => { const { text, photo, html } = pre.posts[k]; return [k, { text, photo, html: !!html }]; })) });
    }
    if (b.a === 'now') {
      const v = ready.get(b.id), to = Array.isArray(b.to) ? [...new Set(b.to)] : [];
      if (!v || Date.now() - v.at > READY) return say(410, { error: 'bản xem trước đã cũ hoặc đã đăng rồi, mở lại để lấy số mới' });
      const T = (await P.status()).targets || {};
      if (!to.length || to.some((k) => !DEST.includes(k) || !v.pre.posts[k] || !T[k] || !T[k].connected)) return say(400, { error: 'nơi đăng chưa kết nối' });
      if (!ready.delete(b.id)) return say(410, { error: 'đã đăng rồi' }); // two taps at once
      return say(200, await P.postNow(v.key, me.uid, v.pre, to));
    }
    if (b.a === 'post') {
      const { posts, photos = {}, rid } = b, keys = Object.keys(posts || {});
      if (!/^[\w-]{8,40}$/.test(rid || '')) return say(400, { error: 'rid' });
      if (!keys.length || keys.some((k) => !DEST.includes(k) || typeof posts[k] !== 'string' || !posts[k].trim() || posts[k].length > 4000)) return say(400, { error: 'post' });
      if (!photos || !goodPhoto(photos.en) || !goodPhoto(photos.vi)) return say(400, { error: 'photo' });
      const photoOf = (k) => photos[k.slice(-2)] || null, T = (await P.status()).targets || {};
      for (const k of keys) { // everything is checked before anything goes out
        if (!T[k] || !T[k].connected) return say(400, { error: k + ': chưa kết nối' });
        if (k[0] === 't' && photoOf(k) && posts[k].length > 1024) return say(400, { error: k + ': tối đa 1024 ký tự khi có ảnh' });
        const bad = k[0] === 'x' && P.checkX(posts[k]); if (bad) return say(400, { error: k + ': ' + bad });
      }
      for (const [k, at] of done) if (Date.now() - at > 36e5) done.delete(k);
      if (done.has(rid)) return say(409, { error: 'already sent' });
      done.set(rid, Date.now());
      return say(200, await P.compose({ posts: Object.fromEntries(keys.map((k) => [k, { text: posts[k], photo: photoOf(k) }])), by: me.uid }));
    }
    return say(400, { error: 'action' });
  } catch (e) { console.error('admin', b.a, e.message); return say(502, { error: 'source unavailable' }); }
}

// Everything that is posted to the Telegram channels and X accounts, in English and Vietnamese: the clock (tick, called every 5 minutes
// by server.mjs), the switches, the /drop airdrops, and the manual posts from the team group (lib/teampanel.mjs) and the admin page.
// Callers check who may press the button. A post is { [sink]: { text, photo?, button?, html? } }, see SINKS.
// State: autopost.json in the private data repo { off, done, known, recent, spend }. X sends only when X_POST_MODE=live; in dry mode
// an X post is recorded, never sent, and nothing in this file can change that.
import { load, mutate, storeOn } from './store.mjs';
import * as P from './xposts.mjs';
import { tweet, uploadImage } from './xpost.mjs';
import { postCardUrl, cardRow } from './postcard.mjs';
import { dropTexts, cardUrl, POLL } from './drop.mjs';
import * as D from './dataposts.mjs';

const FILE = 'autopost.json', MIN = 6e4, DAY = 864e5;
const SITE = () => process.env.SITE_URL || 'https://alpharadar.org';
const LIVE = () => process.env.X_POST_MODE === 'live';
const env = (...k) => k.map((x) => process.env[x]).find(Boolean) || null;

export const SINKS = [{ key: 'tg_en', net: 'tg', lang: 'en' }, { key: 'tg_vi', net: 'tg', lang: 'vi' }, { key: 'x_en', net: 'x', lang: 'en' }, { key: 'x_vi', net: 'x', lang: 'vi' }];
const ALL = SINKS.map((s) => s.key), sinkOf = (key) => SINKS.find((s) => s.key === key);
// One X app (X_API_KEY/SECRET) serves both accounts; each account has its own access token.
const xKeys = (lang) => (lang === 'en'
  ? { key: env('X_API_KEY'), secret: env('X_API_SECRET'), token: env('X_ACCESS_TOKEN'), tokenSecret: env('X_ACCESS_SECRET') }
  : { key: env('X_VI_API_KEY', 'X_API_KEY'), secret: env('X_VI_API_SECRET', 'X_API_SECRET'), token: env('X_VI_ACCESS_TOKEN'), tokenSecret: env('X_VI_ACCESS_SECRET') });
const channel = (lang) => (lang === 'en' ? env('TG_CHANNEL_EN', 'TG_CHANNEL') || '@BNBAlphaRadar' : env('TG_CHANNEL_VI'));
export const connected = (key) => { const { net, lang } = sinkOf(key); return net === 'tg' ? !!(process.env.TG_BOT_TOKEN && channel(lang)) : Object.values(xKeys(lang)).every(Boolean); };
const nameOf = ({ net, lang }) => (net === 'tg' ? channel(lang) || 'Kênh tiếng Việt' : lang === 'en' ? env('X_NAME') || '@BNBAlphaRadar' : env('X_VI_NAME') || 'X tiếng Việt');

// at: Vietnam time, utc: the same slot in minutes after 00:00 UTC. group 'data' = lib/dataposts.mjs: no time chosen yet (at null),
// so they are posted by hand only; giving one an at and a utc puts it on the clock.
export const KINDS = [
  { key: 'drop', name: 'Airdrop mới', at: 'khi có /drop', manual: false },
  { key: 'claim', name: 'Nhắc mở nhận', at: 'trước 20 phút', manual: false },
  { key: 'listing', name: 'Token mới lên Alpha', at: 'khi có token mới', manual: false },
  { key: 'up5', name: 'Top 5 tăng 24h', at: '20:00', utc: 13 * 60, manual: true },
  { key: 'down5', name: 'Top 5 giảm 24h', at: '20:05', utc: 13 * 60 + 5, manual: true },
  { key: 'top6', name: 'Top 6 tiềm năng', at: '22:00', utc: 15 * 60, manual: true },
].map((k) => ({ ...k, group: 'auto' })).concat(D.DATA.map(({ key, name }) => ({ key, name, at: null, manual: true, group: 'data' })));
const GRACE = 30 * MIN; // a restart at 20:00 still posts until 20:30, later than that the day is skipped
const NEAR = 3 * 36e5; // a manual post this close before its slot replaces the scheduled one
const RETRY = 3;
const slotOf = (k, now) => (k.utc == null ? NaN : Math.floor(now / DAY) * DAY + k.utc * MIN);
const slotKey = (k, slot) => `${k.key}:${new Date(slot).toISOString().slice(0, 10)}`;

// ---- switches ----
const kindOn = (s, key) => !(s.off || {}).all && !(s.off || {})[key];
const sinkOn = (s, key, sink) => kindOn(s, key) && !(s.off || {})[sink];
export async function isOn(key, sink) { return sinkOn((await load(FILE)).data, key, sink); }
export async function setOn(key, on, by) {
  if (!['all', ...ALL, ...KINDS.map((k) => k.key)].includes(key)) throw new Error('unknown switch ' + key);
  await mutate((s) => { s.off = s.off || {}; if (!!s.off[key] === !on) return false; if (on) delete s.off[key]; else s.off[key] = { at: Date.now(), by: by ?? null }; }, `switch ${key} ${on ? 'on' : 'off'}`, FILE);
  return status();
}
export async function status() {
  const s = (await load(FILE)).data, off = s.off || {}, recent = s.recent || [];
  return { paused: !!off.all, recent: recent.slice().reverse(),
    targets: Object.fromEntries(SINKS.map((k) => [k.key, { name: nameOf(k), connected: connected(k.key), mode: k.net === 'tg' || LIVE() ? 'live' : 'dry', on: !off[k.key] }])),
    kinds: Object.fromEntries(KINDS.map((k) => [k.key, { on: k.at != null && !off[k.key], name: k.name, at: k.at, group: k.group, last: recent.filter((r) => r.kind === k.key).at(-1)?.at ?? null }])) };
}

// ---- content ----
const getJ = (path) => fetch(SITE() + path, { signal: AbortSignal.timeout(45000) }).then((r) => { if (!r.ok) throw new Error(`${path} ${r.status}`); return r.json(); });
// Thinly traded coins print absurd moves (+149,251% on $3K of volume, 25/12/2026), so a coin needs real volume and liquidity.
// Volume is divided by the points multiplier, as in the scan: x2/x4 coins attract farmed volume.
export { FLOOR } from './dataposts.mjs';
export const movers = (tokens, dir) => tokens
  .filter((t) => t.ch24h != null && isFinite(t.ch24h) && D.real(t) && (dir === 'up' ? t.ch24h > 0 : t.ch24h < 0))
  .sort((a, b) => (dir === 'up' ? b.ch24h - a.ch24h : a.ch24h - b.ch24h)).slice(0, 5);
export function top6(scan, tokens) {
  const by = new Map(scan.tokens.map((t) => [t.alphaId, t])), live = new Map(tokens.map((t) => [t.alphaId, t]));
  return (scan.top5 || []).map((id) => by.get(id)).filter((t) => t && t.pot).slice(0, 6)
    .map((t) => { const l = live.get(t.alphaId); return { ...t, ch24h: l?.ch24h ?? t.ch24h, mc: l?.mc ?? t.mc, score: t.pot.s }; });
}
const assemble = (kind, texts, rows, now, url = SITE()) => ({ kind, posts: Object.fromEntries(SINKS.map(({ key, net, lang }) => [key, { text: texts[key],
  photo: postCardUrl(SITE(), { k: kind, l: lang, t: now, r: rows.map(cardRow) }), ...(net === 'tg' ? { html: true, button: { text: lang === 'vi' ? 'Xem trên Alpha Radar' : 'Open Alpha Radar', url } } : {}) }])) });
export async function preview(key, now = Date.now()) {
  if (!KINDS.find((k) => k.key === key)?.manual) return null;
  if (D.DATA.some((k) => k.key === key)) {
    const d = await D.collect(key, getJ, now); if (!d) return null;
    const p = assemble(key, D.texts(key, d), [], now);
    for (const { key: q, lang } of SINKS) p.posts[q].photo = postCardUrl(SITE(), { k: key, l: lang, t: d.at ?? now, ...D.card(key, lang, d) });
    return p;
  }
  const { tokens } = await getJ('/api/list');
  if (key === 'top6') { const rows = top6(await getJ('/api/scan'), tokens); return rows.length ? assemble(key, P.top6Post(rows), rows, now) : null; }
  const dir = key === 'up5' ? 'up' : 'down', rows = movers(tokens, dir);
  return rows.length ? assemble(key, P.moversPost(dir, rows), rows, now) : null;
}

// d = a /drop record. The reminder's poll is part of the X post itself; on Telegram it follows as its own message.
function dropPosts(d, kind, now) {
  const texts = dropTexts(d, kind, now), url = `${SITE()}/t/${encodeURIComponent(d.sym)}`;
  return Object.fromEntries(SINKS.map(({ key, net, lang }) => [key, { text: texts[key], photo: cardUrl(SITE(), d, kind === 'claim' ? 'claim' : 'new', lang),
    ...(net === 'tg' ? { html: true, button: { text: lang === 'vi' ? 'Xem trên Alpha Radar' : 'Open Alpha Radar', url } } : {}), ...(kind === 'claim' ? { poll: POLL[lang] } : {}) }]));
}
export const previewDrop = (d) => ({ drop: dropPosts(d, 'drop'), claim: dropPosts(d, 'claim') });

// ---- sending ----
export const checkX = P.xProblem;
const dataUri = (u) => /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(u || '');
const MB5 = 5 * 1024 * 1024;
async function photoBytes(u) {
  const m = dataUri(u); if (m) return Buffer.from(m[2], 'base64');
  const r = await fetch(u, { signal: AbortSignal.timeout(30000) });
  if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) throw new Error('photo ' + r.status);
  const b = Buffer.from(await r.arrayBuffer()); if (b.length > MB5) throw new Error('photo over 5 MB');
  return b;
}
// Results: ok, or error. unsure = no answer from the other side: it may be out already, so it is never retried. final = trying again cannot help.
async function sendTg(post, lang, replyTo) {
  const chat = channel(lang);
  const call = async (m, body) => { const form = body instanceof FormData; const r = await fetch(`https://api.telegram.org/bot${process.env.TG_BOT_TOKEN}/${m}`, { method: 'POST', signal: AbortSignal.timeout(60000), ...(form ? {} : { headers: { 'content-type': 'application/json' } }), body: form ? body : JSON.stringify(body) }); return r.json(); };
  const base = { chat_id: chat, ...(post.html ? { parse_mode: 'HTML' } : {}), ...(post.button ? { reply_markup: { inline_keyboard: [[post.button]] } } : {}), ...(replyTo ? { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } } : {}) };
  let r;
  try {
    const m = dataUri(post.photo);
    if (m) {
      const f = new FormData();
      for (const [k, v] of Object.entries({ ...base, caption: post.text || '' })) f.set(k, typeof v === 'string' ? v : JSON.stringify(v));
      f.set('photo', new Blob([Buffer.from(m[2], 'base64')], { type: 'image/' + m[1] }), 'photo.' + m[1]);
      r = await call('sendPhoto', f);
    } else if (post.photo) {
      r = await call('sendPhoto', { ...base, photo: post.photo, caption: post.text || '' });
      if (!r.ok && post.html) r = await call('sendMessage', { ...base, text: post.text, link_preview_options: { is_disabled: true } }); // card refused: a scheduled post still goes out as text
    } else r = await call('sendMessage', { ...base, text: post.text, link_preview_options: { is_disabled: true } });
  } catch (e) { return { ok: false, unsure: true, error: 'Telegram không trả lời: ' + e.message }; }
  if (!r.ok) return { ok: false, error: r.description || 'Telegram từ chối' };
  const id = r.result?.message_id;
  if (post.poll) await call('sendPoll', { chat_id: chat, question: post.poll.q, options: post.poll.o.map((text) => ({ text })), is_anonymous: true, ...(id ? { reply_parameters: { message_id: id, allow_sending_without_reply: true } } : {}) }).catch((e) => console.error('poll', e.message));
  return { ok: true, id, ...(id && /^@/.test(chat) ? { url: `https://t.me/${chat.slice(1)}/${id}` } : {}) };
}
// X charges per post (docs.x.com pricing, 12/2026). The budget covers both accounts and is counted before sending,
// so it holds even if the process dies. Kevin approved $10 a month.
const BUDGET = () => +process.env.X_MONTHLY_BUDGET_USD || 10;
const costOf = (text) => (/https?:\/\//.test(text) ? 0.2 : 0.015);
async function spend(usd) {
  let ok = false;
  await mutate((s) => { const m = new Date().toISOString().slice(0, 7); if (s.spend?.m !== m) s.spend = { m, usd: 0 }; ok = s.spend.usd + usd <= BUDGET() + 1e-9; if (!ok) return false; s.spend.usd = +(s.spend.usd + usd).toFixed(4); }, 'x spend', FILE);
  return ok;
}
async function sendX(post, lang, replyTo) {
  const bad = checkX(post.text || ''); if (bad) return { ok: false, final: true, error: bad };
  if (!LIVE()) return { ok: true, dry: true };
  if (!(await spend(costOf(post.text)))) return { ok: false, final: true, error: `đã hết ngân sách X $${BUDGET()} của tháng` };
  const k = xKeys(lang); let media = null, note;
  if (post.photo && !post.poll) { // X takes a poll or a picture, not both
    media = await photoBytes(post.photo).then((b) => uploadImage(b, k)).catch((e) => { console.error('x photo', e.message); return null; });
    if (!media) { if (post.needPhoto) return { ok: false, error: 'X không nhận ảnh, chưa đăng' }; note = 'đăng không kèm ảnh'; }
  }
  try {
    const o = { poll: post.poll && { options: post.poll.o, minutes: 60 }, media: media && [media] };
    let r = await tweet(post.text, k, fetch, { ...o, replyTo });
    if (replyTo && [400, 403, 404].includes(r.status)) r = await tweet(post.text, k, fetch, o); // original deleted or reply refused: post on its own
    return r.ok ? { ok: true, id: r.id, ...(r.id ? { url: `https://x.com/i/status/${r.id}` } : {}), ...(note ? { note } : {}) } : { ok: false, error: `X ${r.status}: ${r.body}` };
  } catch (e) { return { ok: false, unsure: true, error: 'X không trả lời: ' + e.message }; }
}
const PUBLIC = ['ok', 'dry', 'error', 'note', 'url'];
const out = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).filter(([q]) => PUBLIC.includes(q)))]));
const log = (s, kind, r, posts, by) => { s.recent = [...(s.recent || []), { at: Date.now(), kind, by: by ?? null, text: String(Object.values(posts).find((p) => p?.text)?.text || '').replace(/<[^>]+>/g, '').slice(0, 120), results: out(r) }].slice(-30); };
async function deliver(posts, to, replies = {}) {
  return Object.fromEntries(await Promise.all(to.map(async (key) => { const { net, lang } = sinkOf(key);
    return [key, !connected(key) ? { ok: false, final: true, error: 'chưa kết nối' } : !posts[key] ? { ok: false, final: true, error: 'không có nội dung' } : await (net === 'tg' ? sendTg : sendX)(posts[key], lang, replies[key])]; })));
}

// Manual: someone pressed the button, so it runs even while that kind or place is switched off.
export async function postNow(key, by, pre, to) {
  const k = KINDS.find((q) => q.key === key); to = (to || ALL.filter(connected)).filter((q) => ALL.includes(q));
  pre = pre || (k?.manual && await preview(key));
  if (!pre || !k?.manual) return Object.fromEntries(to.map((q) => [q, { ok: false, error: 'chưa có dữ liệu để đăng' }]));
  const r = await deliver(pre.posts, to), now = Date.now(), slot = slotOf(k, now);
  await mutate((s) => {
    log(s, key, r, pre.posts, by);
    if (now < slot && slot - now <= NEAR) { const d = ((s.done ||= {})[slotKey(k, slot)] ||= { at: now }); for (const q of to) if (r[q].ok) d[q] = 'manual'; }
  }, 'manual ' + key, FILE).catch((e) => console.error('autopost log', e.message)); // already out: a log failure is not a posting failure
  return out(r);
}
// Free posts { posts: { [sink]: { text, photo } }, by }: plain text, photo = https link or data URI (PNG, JPG, WEBP).
// Every place is checked before anything goes out, so a post never lands in half of them over a text that is too long.
export async function compose({ posts, by } = {}) {
  const to = Object.keys(posts || {}).filter((k) => ALL.includes(k) && posts[k]), clean = {}, bad = {};
  for (const key of to) {
    const { net } = sinkOf(key), text = String(posts[key].text || '').trim(), photo = posts[key].photo || null, m = dataUri(photo), max = photo ? 1024 : 4096;
    bad[key] = !connected(key) ? 'chưa kết nối' : !text && !photo ? 'bài trống' : photo && !m && !/^https:\/\//.test(photo) ? 'ảnh phải là link https hoặc PNG, JPG, WEBP'
      : m && m[2].length * 0.75 > MB5 ? 'ảnh quá 5 MB' : net === 'tg' && text.length > max ? `Telegram cho tối đa ${max} ký tự` : net === 'x' ? checkX(text) : null;
    clean[key] = { text, photo, needPhoto: !!photo };
  }
  if (Object.values(bad).some(Boolean)) return Object.fromEntries(to.map((k) => [k, { ok: false, error: bad[k] || 'chưa gửi vì nơi khác bị lỗi' }]));
  const r = await deliver(clean, to);
  if (to.length) await mutate((s) => log(s, 'manual', r, clean, by), 'manual post', FILE).catch((e) => console.error('autopost log', e.message));
  return out(r);
}

// ---- the clock ----
const dropJob = (id, d) => ({ key: 'drop:' + id, kind: 'drop', build: () => ({ posts: dropPosts(d, 'drop') }) });
export function jobs(now, s, drops, tokens) {
  const list = [], price = (d) => { const t = d.priceSrc !== 'owner' && tokens?.find((x) => x.symbol === d.sym); return t && t.price > 0 ? t.price : d.price; };
  for (const [id, d] of Object.entries(drops || {})) {
    if (d.status !== 'posted' || !(d.t > now)) continue;
    if (now >= d.t - 20 * MIN) list.push({ key: 'claim:' + id, kind: 'claim', replies: s.done?.['drop:' + id]?.ids, build: () => ({ posts: dropPosts({ ...d, price: price(d) }, 'claim', now) }) });
    else list.push(dropJob(id, d)); // publishDrop has posted it already; this catches a place that failed
  }
  if (s.known && tokens) { // a token that only comes back after a pause is not new: it must also have listed within 3 days
    const known = new Set(s.known);
    for (const t of tokens) if (t.alphaId && !known.has(t.alphaId) && t.listingTime > now - 3 * DAY) list.push({ key: 'listing:' + t.alphaId, kind: 'listing', build: () => assemble('listing', P.listing(t, now), [t], now, `${SITE()}/t/${encodeURIComponent(t.symbol)}`) });
  }
  for (const k of KINDS) if (k.utc != null) { const slot = slotOf(k, now); if (now >= slot && now < slot + GRACE) list.push({ key: slotKey(k, slot), kind: k.key, build: () => preview(k.key, now) }); }
  return list;
}
const open = (d, q) => d?.[q] == null || (typeof d[q] === 'number' && d[q] < RETRY); // a number counts failed tries
async function runJob(j, s, now, by) {
  const want = ALL.filter((q) => connected(q) && sinkOn(s, j.kind, q) && open(s.done?.[j.key], q));
  if (!want.length) return null;
  const post = await j.build(); if (!post) return null;
  // reserve first: a crash or a second process can then only lose a post, never double it
  let mine = [], tries = {};
  await mutate((d) => {
    mine = []; tries = {}; // mutate may run this again after a write clash
    const e = ((d.done ||= {})[j.key] ||= { at: now });
    for (const q of want) if (sinkOn(d, j.kind, q) && open(e, q)) { mine.push(q); tries[q] = e[q] || 0; e[q] = 'sending'; }
    if (!mine.length) return false;
  }, 'post ' + j.key, FILE);
  if (!mine.length) return null;
  const r = await deliver(post.posts, mine, j.replies);
  await mutate((d) => {
    const e = d.done[j.key];
    for (const q of mine) { e[q] = r[q].dry ? 'dry' : r[q].ok ? 'ok' : r[q].unsure ? 'unsure' : r[q].final ? 'failed' : tries[q] + 1; if (r[q].id) (e.ids ||= {})[q] = r[q].id; }
    log(d, j.kind, r, post.posts, by);
  }, 'posted ' + j.key, FILE);
  return out(r);
}
// The ✅ under a /drop preview: marks the record as posted and sends it everywhere that is connected and switched on.
export async function publishDrop(id, by) {
  const s = (await load(FILE)).data, to = ALL.filter((q) => connected(q) && sinkOn(s, 'drop', q));
  if (!to.length) return { error: 'Bài airdrop đang tắt hoặc chưa nơi nào được kết nối.' };
  let d = null;
  await mutate((x) => { d = null; const r = x.drops?.[id]; if (!r || r.status !== 'pending') return false; r.status = 'posted'; r.postedAt = Date.now(); d = r; }, 'drop posted ' + id);
  if (!d) return { error: 'Đợt này đã xử lý rồi.' };
  return { results: await runJob(dropJob(id, d), s, Date.now(), by) || {} };
}

export async function tick(now = Date.now()) {
  if (!storeOn()) return [];
  const [{ data: s }, { data: subs }] = await Promise.all([load(FILE), load()]);
  const tokens = await getJ('/api/list').then((j) => (j.tokens?.length ? j.tokens : null)).catch(() => null);
  const results = [];
  for (const j of jobs(now, s, subs.drops, tokens)) {
    try { const r = await runJob(j, s, now); if (r) results.push({ key: j.key, results: r }); } catch (e) { console.error('autopost', j.key, e.message); }
  }
  if (tokens) await mutate((d) => { // remember every token seen; one whose post is still being retried stays unknown for now
    const ids = tokens.filter((t) => { const e = d.done?.['listing:' + t.alphaId]; return t.alphaId && !(d.known && e && ALL.some((q) => typeof e[q] === 'number' && e[q] < RETRY)); }).map((t) => t.alphaId);
    const all = new Set([...(d.known || []), ...ids]), old = Object.entries(d.done || {}).filter(([, e]) => now - e.at > 60 * DAY);
    if (d.known && all.size === d.known.length && !old.length) return false;
    d.known = [...all]; for (const [k] of old) delete d.done[k];
  }, 'known tokens', FILE);
  return results;
}

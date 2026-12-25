// 1600x900 post cards for the channel and X (brand kit: dark, faint grid, lime glow, one lime word, NFA footer).
// The rows travel in the URL and are signed, so nobody else can render their own numbers under our name.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dropFonts } from './dropcard.mjs';
import { usd, pct } from './xposts.mjs';
import { iconSrc } from './icon.mjs';
import { DATA } from './dataposts.mjs';

const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.flat().filter((c) => c != null && c !== false) } });
const img = (src, style) => ({ type: 'img', props: { src, style } });
const LIME = '#C6FF3D', RED = '#FF6B6B', INK = '#F2F4F7', DIM = '#8A93A0';
const mac = (d) => createHmac('sha256', process.env.TG_WEBHOOK_SECRET || '').update('postcard:' + d).digest('base64url').slice(0, 24);

// c: { k: 'up5'|'down5'|'top6'|'listing', l: 'vi'|'en', t: ms, r: [{ s, n, i, m, c, p, q, h, o }] }; a kind of lib/dataposts.mjs carries its own { r } or { cells }
export function postCardUrl(site, c) {
  const d = Buffer.from(JSON.stringify(c)).toString('base64url');
  return `${site}/api/og?card=${d}&sig=${mac(d)}`;
}
export function readCard(d, sig) {
  if (!process.env.TG_WEBHOOK_SECRET || !d || !sig) return null;
  const a = Buffer.from(mac(d)), b = Buffer.from(String(sig));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { return JSON.parse(Buffer.from(d, 'base64url').toString('utf8')); } catch { return null; }
}
export const cardRow = (t) => ({ s: t.symbol, n: t.name && t.name !== t.symbol ? t.name : null, i: t.icon || null, m: t.mc ?? null, c: t.ch24h ?? null, p: t.score ?? null, q: t.liquidity ?? null, h: t.holders ?? null, o: t.listingTime ?? null });

const T = {
  en: { up5: ['TOP GAINERS · 24H', 'Top 5', 'gainers', 'on Binance Alpha'], down5: ['TOP LOSERS · 24H', 'Top 5', 'losers', 'on Binance Alpha'], top6: ['ALPHA RADAR SCORE', 'Top 6', 'setups', 'by public score'], listing: ['NEW LISTING', 'New on', 'Binance Alpha', ''], mc: 'Market cap', ch: '24h', score: 'Score', liq: 'Liquidity', hold: 'Holders', open: 'Opens', since: 'Listed', nfa: 'Reference only · NFA · DYOR' },
  vi: { up5: ['TĂNG MẠNH · 24H', 'Top 5', 'tăng mạnh', 'trên Binance Alpha'], down5: ['GIẢM MẠNH · 24H', 'Top 5', 'giảm mạnh', 'trên Binance Alpha'], top6: ['CHỈ SỐ ALPHA RADAR', 'Top 6', 'tiềm năng', 'theo điểm công khai'], listing: ['TOKEN MỚI', 'Mới trên', 'Binance Alpha', ''], mc: 'Vốn hoá', ch: '24h', score: 'Điểm', liq: 'Thanh khoản', hold: 'Số ví giữ', open: 'Mở lúc', since: 'Lên sàn', nfa: 'Chỉ để tham khảo · Không phải lời khuyên đầu tư' },
};
const stamp = (t, l) => { const d = new Date(t + (l === 'vi' ? 7 * 36e5 : 0)).toISOString(); return l === 'vi' ? `${d.slice(11, 16)} · ${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)} (giờ VN)` : `${d.slice(0, 10)} · ${d.slice(11, 16)} UTC`; };
let LOGO; // official tile logo, read once; a missing file falls back to text
const logo = () => { if (LOGO === undefined) { try { LOGO = 'data:image/png;base64,' + readFileSync(new URL('../brand/official/AlphaRadar/nen-toi/alpha-radar-logo-vuong-toi-2dong_nen-toi.png', import.meta.url)).toString('base64'); } catch { LOGO = null; } } return LOGO; };

const coin = (r, z) => (r.img ? img(r.img, { width: z, height: z, borderRadius: z / 2 })
  : h('div', { width: z, height: z, borderRadius: z / 2, background: '#1A1F25', color: LIME, alignItems: 'center', justifyContent: 'center', fontSize: z * 0.38, fontFamily: 'Grotesk' }, [...r.s.replace(/^\$/, '')].slice(0, 2).join('')));
const cut = (s, k) => ([...s].length > k ? [...s].slice(0, k - 1).join('') + '…' : s);

export function postCard(c) {
  const l = c.l === 'vi' ? 'vi' : 'en', L = T[l], D = DATA.find((x) => x.key === c.k), [pill, a, hot, z] = D ? D[l].title : L[c.k], red = c.k === 'down5' || D?.accent === 'red', accent = red ? RED : LIME;
  const pc = (v, size) => h('div', { fontSize: size, fontFamily: 'Grotesk', color: v == null ? DIM : v < 0 ? RED : LIME }, pct(v) ?? '—');
  const head = h('div', { justifyContent: 'space-between', alignItems: 'center' },
    logo() ? img(logo(), { height: 64 }) : h('div', { fontSize: 30, fontFamily: 'Grotesk' }, 'ALPHA RADAR'),
    h('div', { fontSize: 24, letterSpacing: 3, color: accent, border: `2px solid ${accent}66`, borderRadius: 999, padding: '10px 24px', fontFamily: 'Mono' }, pill));
  const foot = h('div', { marginTop: 'auto', justifyContent: 'space-between', fontSize: 22, color: DIM, fontFamily: 'Mono' }, h('div', {}, L.nfa), h('div', {}, 'alpharadar.org'));
  const frame = (...body) => h('div', { width: '100%', height: '100%', background: '#0B0D10', color: INK, flexDirection: 'column', padding: '56px 72px 48px', fontFamily: 'Inter', position: 'relative',
    backgroundImage: `radial-gradient(circle at 100% 0%, ${red ? '#2A1114' : '#1E2D07'} 0%, rgba(11,13,16,0) 55%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)`, backgroundSize: '100% 100%, 64px 64px, 64px 64px' }, head, ...body, foot);
  if (c.k === 'listing') {
    const r = c.r[0], cell = (k, v) => h('div', { flexDirection: 'column', flexGrow: 1, flexBasis: 0, padding: '26px 30px', background: '#12151A', border: '1px solid #22262C', borderRadius: 20 }, h('div', { fontSize: 26, color: DIM }, k), h('div', { fontSize: 50, fontFamily: 'Grotesk', marginTop: 10 }, v));
    return frame(
      h('div', { marginTop: 56, fontSize: 60, fontFamily: 'Grotesk' }, h('div', {}, a), h('div', { color: LIME, marginLeft: 16 }, hot)),
      h('div', { marginTop: 52, alignItems: 'center' }, coin(r, 168), h('div', { flexDirection: 'column', marginLeft: 40 }, h('div', { fontSize: 116, fontFamily: 'Grotesk', lineHeight: 1.05 }, cut(r.s, 14)), h('div', { fontSize: 32, color: DIM }, `${r.n ? cut(r.n, 30) : ''}${r.o ? `${r.n ? ' · ' : ''}${r.o > c.t ? L.open : L.since} ${stamp(r.o, l)}` : ''}`))),
      h('div', { marginTop: 52, gap: 24 }, r.m != null ? cell(L.mc, usd(r.m)) : null, r.q != null ? cell(L.liq, usd(r.q)) : null, r.h ? cell(L.hold, Number(r.h).toLocaleString(l === 'vi' ? 'de-DE' : 'en-US')) : null));
  }
  if (D) {
    const tone = (o) => (o === 'up' ? LIME : o === 'down' ? RED : INK), n = c.r?.length, H = n > 5 ? 74 : 90;
    return frame(
      h('div', { marginTop: 30, alignItems: 'flex-end', justifyContent: 'space-between' },
        h('div', { fontSize: 56, fontFamily: 'Grotesk', lineHeight: 1 }, a ? h('div', { marginRight: 16 }, a) : null, h('div', { color: accent, marginRight: 16 }, hot), h('div', {}, z)),
        h('div', { fontSize: 22, color: DIM, fontFamily: 'Mono' }, stamp(c.t, l))),
      h('div', { marginTop: 14, fontSize: 24, color: DIM }, `${D[l].sub}${D[l].note ? '. ' + D[l].note : ''}`),
      c.cells ? h('div', { marginTop: 90, gap: 24 }, c.cells.map((x) => h('div', { flexDirection: 'column', flexGrow: 1, flexBasis: 0, height: 320, justifyContent: 'center', padding: '26px 34px', background: '#12151A', border: '1px solid #22262C', borderRadius: 20 },
        h('div', { fontSize: 28, color: DIM }, x.k), h('div', { fontSize: 88, fontFamily: 'Grotesk', color: tone(x.o), marginTop: 14 }, x.v), x.u ? h('div', { fontSize: 26, color: DIM, marginTop: 14 }, x.u) : null)))
      : h('div', { flexDirection: 'column', marginTop: 24 }, c.r.map((r, i) => h('div', { height: H, alignItems: 'center', padding: '0 28px', marginBottom: 10, background: i ? '#101318' : '#161B16', border: `1px solid ${i ? '#1D2127' : accent + '55'}`, borderRadius: 18 },
        h('div', { width: 48, fontSize: 28, color: i ? DIM : accent, fontFamily: 'Mono' }, String(i + 1)),
        r.x ? null : coin(r, n > 5 ? 48 : 58),
        h('div', { marginLeft: r.x ? 0 : 24, alignItems: 'center' }, h('div', { fontSize: 38, fontFamily: 'Grotesk' }, cut(r.s, 18)), r.n ? h('div', { fontSize: 24, color: DIM, marginLeft: 18 }, cut(r.n, r.w ? 60 : 24)) : null),
        h('div', { marginLeft: 'auto', alignItems: 'baseline', fontSize: 28 }, r.mk ? h('div', { fontSize: 20, color: DIM, marginRight: 10 }, r.mk) : null, r.m || ''),
        h('div', { width: 280, justifyContent: 'flex-end', fontSize: 44, fontFamily: 'Grotesk', color: tone(r.o) }, r.v)))));
  }
  const n = c.r.length, H = n > 5 ? 82 : 98, score = c.k === 'top6';
  return frame(
    h('div', { marginTop: 34, alignItems: 'flex-end', justifyContent: 'space-between' },
      h('div', { fontSize: 60, fontFamily: 'Grotesk', lineHeight: 1 }, h('div', {}, a), h('div', { color: accent, margin: '0 16px' }, hot), h('div', {}, z)),
      h('div', { fontSize: 22, color: DIM, fontFamily: 'Mono' }, stamp(c.t, l))),
    h('div', { flexDirection: 'column', marginTop: 30 }, c.r.map((r, i) => h('div', { height: H, alignItems: 'center', padding: '0 28px', marginBottom: 10, background: i ? '#101318' : '#161B16', border: `1px solid ${i ? '#1D2127' : accent + '55'}`, borderRadius: 18 },
      h('div', { width: 48, fontSize: 28, color: i ? DIM : accent, fontFamily: 'Mono' }, String(i + 1)),
      coin(r, n > 5 ? 52 : 60),
      h('div', { marginLeft: 24, alignItems: 'center', width: 720 }, h('div', { fontSize: 40, fontFamily: 'Grotesk' }, cut(r.s, 14)), r.n ? h('div', { fontSize: 24, color: DIM, marginLeft: 18 }, cut(r.n, 24)) : null),
      h('div', { marginLeft: 'auto', width: 260, justifyContent: 'flex-end', alignItems: 'baseline', fontSize: 28 }, h('div', { fontSize: 20, color: DIM, marginRight: 10 }, 'MC'), usd(r.m) ?? '—'),
      score ? h('div', { width: 170, justifyContent: 'flex-end', alignItems: 'baseline' }, pc(r.c, 28)) : null,
      score ? h('div', { width: 170, justifyContent: 'flex-end', alignItems: 'baseline', fontSize: 44, fontFamily: 'Grotesk', color: LIME }, String(r.p), h('div', { fontSize: 22, color: DIM, marginLeft: 4 }, '/100'))
        : h('div', { width: 270, justifyContent: 'flex-end' }, pc(r.c, 46))))));
}

// coin logos go through our own /api/icon (Binance's logo host only); a logo that fails to load becomes initials instead of breaking the card
const LOGOS = new Map(); // the same coins come back in the other language and in the next post
async function loadLogo(u, f) {
  if (!iconSrc(u)) return null;
  if (LOGOS.has(u)) return LOGOS.get(u);
  try {
    const r = await f(`${process.env.SITE_URL || 'https://alpharadar.org'}/api/icon?u=${encodeURIComponent(u)}`, { signal: AbortSignal.timeout(6000) }), b = Buffer.from(await r.arrayBuffer());
    const type = b[0] === 0x89 && b[1] === 0x50 ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpeg' : null; // the renderer takes PNG and JPEG
    if (!r.ok || !type) return null;
    if (LOGOS.size >= 200) LOGOS.clear();
    LOGOS.set(u, `data:image/${type};base64,${b.toString('base64')}`);
    return LOGOS.get(u);
  } catch { return null; }
}
let FONTS;
async function fonts() {
  const get = async () => {
    const css = await fetch('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500', { headers: { 'user-agent': 'curl/8' }, signal: AbortSignal.timeout(8000) }).then((r) => r.text());
    return [...await dropFonts(), { name: 'Mono', data: await fetch([...css.matchAll(/url\((https:[^)]+)\)/g)].pop()[1], { signal: AbortSignal.timeout(8000) }).then((r) => r.arrayBuffer()), weight: 500 }];
  };
  FONTS = FONTS || get().catch((e) => { FONTS = null; throw e; });
  return FONTS;
}
export async function renderCard(c, ImageResponse, f = fetch) {
  const r = await Promise.all((c.r || []).map(async (x) => ({ ...x, img: await loadLogo(x.i, f) })));
  return new ImageResponse(postCard({ ...c, r: c.r && r }), { width: 1600, height: 900, fonts: await fonts(), headers: { 'Cache-Control': 'public, s-maxage=3600' } });
}

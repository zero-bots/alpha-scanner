// Per-coin share image (1200x630) for links like alpharadar.org/c/MYX. Numbers come from /api/scan.
import { ImageResponse } from '@vercel/og';
import { dropCard, dropFonts } from '../lib/dropcard.mjs';
import { readCard, renderCard } from '../lib/postcard.mjs';

const SITE = process.env.SITE_URL || 'https://alpharadar.org';
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children } });
const usd = (v) => (v == null ? '—' : v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${Math.round(v / 1e3)}K`);
const pct = (v) => (v == null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`);

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  if (q.get('card')) { // scheduled post card: signed rows, see lib/postcard.mjs
    const c = readCard(q.get('card'), q.get('sig'));
    return c ? renderCard(c, ImageResponse) : new Response('bad card', { status: 400 });
  }
  if (q.get('drop')) { // airdrop card for /drop posts: /api/og?drop=1&k=new|claim&l=en|vi&s=SYM&t=ms&ty=fcfs|fixed[&n&p&a&sl&pr&lg]
    const num = (k) => (q.get(k) == null || !isFinite(+q.get(k)) ? null : +q.get(k));
    const lg = q.get('lg'), d = { kind: q.get('k') === 'claim' ? 'claim' : 'new', lang: q.get('l') === 'vi' ? 'vi' : 'en', sym: String(q.get('s') || '').slice(0, 20), name: (q.get('n') || '').slice(0, 40) || null,
      t: num('t'), type: q.get('ty'), pts: num('p'), amt: num('a'), slots: num('sl'), price: num('pr'), priceSrc: q.get('ps') === 'owner' ? 'owner' : null, logo: lg && /^https:\/\/[\w.-]+\.(bnbstatic|binance)\.com\//.test(lg) ? lg : null };
    if (!d.sym || !d.t) return new Response('bad drop', { status: 400 });
    return new ImageResponse(dropCard(d), { width: 1200, height: 675, fonts: await dropFonts(), headers: { 'Cache-Control': 'public, s-maxage=300' } });
  }
  const sym = String(new URL(request.url).searchParams.get('t') || '').toUpperCase().slice(0, 20);
  let t = null;
  try { const d = await fetch(SITE + '/api/scan').then((r) => r.json()); t = d.tokens.find((x) => x.symbol.toUpperCase() === sym); } catch (e) { /* fall through to the generic card */ }
  if (!t) return Response.redirect(SITE + '/brand/cover-alpha-radar/og-image_1200x630.png?v=5', 302);
  const stat = (k, v, c = '#F2F4F7') => h('div', { flexDirection: 'column', marginRight: 56 }, h('div', { fontSize: 24, color: '#9AA3B0' }, k), h('div', { fontSize: 44, color: c, fontWeight: 700 }, v));
  const ch = t.ch24h;
  return new ImageResponse(
    h('div', { width: '100%', height: '100%', background: '#000', color: '#F2F4F7', flexDirection: 'column', padding: '64px 72px', fontFamily: 'Geist' },
      h('div', { fontSize: 26, color: '#C6FF3D', letterSpacing: 4 }, 'ZEROBOTS · ALPHA RADAR'),
      h('div', { fontSize: 104, fontWeight: 700, marginTop: 24 }, t.symbol),
      h('div', { fontSize: 30, color: '#9AA3B0', marginTop: 4 }, `${t.name} · ${t.chain}`),
      h('div', { marginTop: 56 },
        stat('Score', `${t.total}/20`, '#C6FF3D'), stat('Potential', `${t.pot ? t.pot.s : '—'}/100`), stat('Market cap', usd(t.mc)), stat('24h', pct(ch), ch >= 0 ? '#C6FF3D' : '#FF6B6B')),
      h('div', { marginTop: 'auto', fontSize: 24, color: '#7C8592' }, 'alpharadar.org · Research only, not financial advice.')),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' } });
}

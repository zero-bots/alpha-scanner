// Per-coin share image (1200x630) for links like alpha.zerobots.network/c/MYX. Numbers come from /api/scan.
import { ImageResponse } from '@vercel/og';

const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network';
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children } });
const usd = (v) => (v == null ? '—' : v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${Math.round(v / 1e3)}K`);
const pct = (v) => (v == null ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`);

export async function GET(request) {
  const sym = String(new URL(request.url).searchParams.get('t') || '').toUpperCase().slice(0, 20);
  let t = null;
  try { const d = await fetch(SITE + '/api/scan').then((r) => r.json()); t = d.tokens.find((x) => x.symbol.toUpperCase() === sym); } catch (e) { /* fall through to the generic card */ }
  if (!t) return Response.redirect(SITE + '/brand/og-alpha-logo-1200x630.png', 302);
  const stat = (k, v, c = '#F2F4F7') => h('div', { flexDirection: 'column', marginRight: 56 }, h('div', { fontSize: 24, color: '#9AA3B0' }, k), h('div', { fontSize: 44, color: c, fontWeight: 700 }, v));
  const ch = t.ch24h;
  return new ImageResponse(
    h('div', { width: '100%', height: '100%', background: '#000', color: '#F2F4F7', flexDirection: 'column', padding: '64px 72px', fontFamily: 'Geist' },
      h('div', { fontSize: 26, color: '#C6FF3D', letterSpacing: 4 }, 'ZEROBOTS · ALPHA RADAR'),
      h('div', { fontSize: 104, fontWeight: 700, marginTop: 24 }, t.symbol),
      h('div', { fontSize: 30, color: '#9AA3B0', marginTop: 4 }, `${t.name} · ${t.chain}`),
      h('div', { marginTop: 56 },
        stat('Score', `${t.total}/20`, '#C6FF3D'), stat('Potential', `${t.pot ? t.pot.s : '—'}/100`), stat('Market cap', usd(t.mc)), stat('24h', pct(ch), ch >= 0 ? '#C6FF3D' : '#FF6B6B')),
      h('div', { marginTop: 'auto', fontSize: 24, color: '#7C8592' }, 'alpha.zerobots.network · Research only, not financial advice.')),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' } });
}

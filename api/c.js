// Share page for one coin: crawlers read the per-coin card, people are sent on to the screener with the coin open.
const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default function handler(req, res) {
  const sym = String((req.query && req.query.t) || '').toUpperCase().replace(/[^A-Z0-9$_\-.\u0080-\uFFFF]/g, '').slice(0, 20);
  const lang = req.query && req.query.lang === 'vi' ? 'vi' : 'en';
  const to = `${SITE}/?t=${encodeURIComponent(sym)}&lang=${lang}`;
  const title = `${sym} on ZeroBots Alpha Radar`;
  const img = `${SITE}/api/og?t=${encodeURIComponent(sym)}`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=900');
  res.status(200).send(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="20-criteria check, live price and pump history. Research only, not financial advice.">
<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(img)}">
<meta http-equiv="refresh" content="0;url=${esc(to)}"></head><body><a href="${esc(to)}">${esc(title)}</a></body></html>`);
}

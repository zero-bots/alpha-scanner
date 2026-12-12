// Post texts for the @BNBAlphaRadar X feed. Pure functions: every number comes from the
// scan / Alpha list passed in; a missing value is left out, never guessed. No URLs (X charges more for links).
const TAG = '#BinanceAlpha · NFA';
const n = (v) => (v == null || !isFinite(+v) ? null : +v);
export const usd = (v) => { v = n(v); if (v == null) return null; return v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${v.toFixed(0)}`; };
const pct = (v) => { v = n(v); if (v == null) return null; const s = v.toFixed(1); return s === '0.0' || s === '-0.0' ? '0.0%' : `${v > 0 ? '+' : ''}${s}%`; };
const line = (icon, label, v) => (v == null ? null : `${icon} ${label}: ${v}`);
// shortcut: counts UTF-16 units, X weighs emoji/CJK as 2; posts stay ~240, use twitter-text if they grow.
const fit = (s) => (s.length <= 280 ? s : s.slice(0, 277) + '…');
const join = (head, rows) => fit([head, '', ...rows.filter(Boolean), '', TAG].join('\n'));

// t: raw Alpha list token; s: matching scan token (may be undefined for a brand-new listing)
export function newListing(t, s) {
  return join(`🆕 New on Binance Alpha: $${t.symbol}${t.chainName ? ` (${t.chainName})` : ''}`, [
    line('💰', 'MC', usd(t.marketCap)),
    line('💧', 'Liquidity', usd(t.liquidity)),
    line('👥', 'Holders', n(t.holders) != null ? (+t.holders).toLocaleString('en-US') : null),
    s ? `📈 Futures: ${s.futSyms && s.futSyms.length ? 'yes' : 'no'}` : null,
    s ? `🎯 Score: ${s.total}/20` : null,
  ]);
}

export function newListingBatch(list) {
  return join(`🆕 ${list.length} new tokens on Binance Alpha`, list.slice(0, 6).map((t) => `• $${t.symbol}${usd(t.marketCap) ? ` · MC ${usd(t.marketCap)}` : ''}`));
}

// kind: 'daily' | 'weekly' | 'monthly'
export function top5(kind, tokens) {
  const head = { daily: '📡 Today\'s Top 5 Binance Alpha setups', weekly: '📡 Weekly Top 5 · Binance Alpha', monthly: '📡 Monthly Top 5 · Binance Alpha' }[kind];
  return join(head, tokens.slice(0, 5).map((t, i) => `${i + 1}. $${t.symbol} · ${t.total}/20 · MC ${usd(t.mc) ?? '—'}${pct(t.ch24h) ? ` · ${pct(t.ch24h)}` : ''}`));
}

export function movers(tokens) {
  const up = tokens.filter((t) => n(t.ch24h) != null).sort((a, b) => b.ch24h - a.ch24h).slice(0, 3);
  if (!up.length || up[0].ch24h < 20) return null; // nothing worth a post
  return join('🚀 Biggest Binance Alpha movers (24h)', up.map((t) => `• $${t.symbol} ${pct(t.ch24h)} · MC ${usd(t.mc) ?? '—'}`));
}

export function upcoming(rows) {
  if (!rows.length) return null;
  return join('🪂 Coming to Binance Alpha', rows.slice(0, 5).map((r) => `• $${r.sym} · ${new Date(r.t).toISOString().slice(0, 16).replace('T', ' ')} UTC${r.points != null ? ` · ${r.points} pts` : ''}`));
}

// Post texts for the @BNBAlphaRadar X feed. Pure functions: every number comes from the
// scan / Alpha list passed in; a missing value is left out, never guessed. No URLs (X charges more for links).
import { xLen } from './drop.mjs';

const TAG = '#BinanceAlpha · NFA';
const n = (v) => (v == null || !isFinite(+v) ? null : +v);
export const usd = (v) => { v = n(v); if (v == null) return null; return v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${v.toFixed(0)}`; };
const pct = (v) => { v = n(v); if (v == null) return null; const s = v.toFixed(1); return s === '0.0' || s === '-0.0' ? '0.0%' : `${v > 0 ? '+' : ''}${s}%`; };
const line = (icon, label, v) => (v == null ? null : `${icon} ${label}: ${v}`);
const join = (head, rows) => [head, '', ...rows.filter(Boolean), '', TAG].join('\n');

// Every builder takes { x: true } for the X version. X rejects API posts with more than one cashtag on pay-per-use
// (docs.x.com/x-api/posts/manage-tweets/integrate), so lists of coins use plain symbols there; Telegram keeps the $.
// A name with no letters ("4") keeps the $: it is not a cashtag, and a bare 4 in a list is unreadable.
const sym = (s, x) => (x && /\p{L}/u.test(s) ? String(s).replace(/^\$+/, '') : `$${s}`);
// X version over 280: take the first shorter layout that fits, then drop rows from the end. The NFA line is never cut.
const list = (head, layouts, x) => {
  if (!x) return join(head, layouts[0]);
  for (const rows of layouts) if (xLen(join(head, rows)) <= 280) return join(head, rows);
  const rows = layouts.at(-1).slice();
  while (rows.length > 1 && xLen(join(head, rows)) > 280) rows.pop();
  return join(head, rows);
};
export const cashtags = (s) => (s.match(/\$(?=\p{L})/gu) || []).length;
// why X would refuse this text, or null when it is fine
export const xProblem = (s) => (cashtags(s) > 1 ? `${cashtags(s)} cashtags (X allows 1)` : xLen(s) > 280 ? `${xLen(s)}/280 chars` : null);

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

export function newListingBatch(tokens, { x } = {}) {
  return list(`🆕 ${tokens.length} new tokens on Binance Alpha`, [tokens.slice(0, 6).map((t) => `• ${sym(t.symbol, x)}${usd(t.marketCap) ? ` · MC ${usd(t.marketCap)}` : ''}`)], x);
}

// kind: 'daily' | 'weekly' | 'monthly'
export function top5(kind, tokens, { x } = {}) {
  const head = { daily: '📡 Today\'s Top 6 Binance Alpha setups', weekly: '📡 Weekly Top 6 · Binance Alpha', monthly: '📡 Monthly Top 6 · Binance Alpha' }[kind];
  const rows = (mc, ch) => tokens.slice(0, 6).map((t, i) => `${i + 1}. ${sym(t.symbol, x)} · ${t.total}/20 · ${mc}${usd(t.mc) ?? '—'}${ch && pct(t.ch24h) ? ` · ${pct(t.ch24h)}` : ''}`);
  return list(head, [rows('MC ', true), rows('MC ', false), rows('', false)], x);
}

export function movers(tokens, { x } = {}) {
  const up = tokens.filter((t) => n(t.ch24h) != null).sort((a, b) => b.ch24h - a.ch24h).slice(0, 3);
  if (!up.length || up[0].ch24h < 20) return null; // nothing worth a post
  return list('🚀 Biggest Binance Alpha movers (24h)', [up.map((t) => `• ${sym(t.symbol, x)} ${pct(t.ch24h)} · MC ${usd(t.mc) ?? '—'}`)], x);
}

export function upcoming(rows, { x } = {}) {
  if (!rows.length) return null;
  return list('🪂 Coming to Binance Alpha', [rows.slice(0, 5).map((r) => `• ${sym(r.sym, x)} · ${new Date(r.t).toISOString().slice(0, 16).replace('T', ' ')} UTC${r.points != null ? ` · ${r.points} pts` : ''}`)], x);
}

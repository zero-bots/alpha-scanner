// Post texts for the @BNBAlphaRadar X feed. Pure functions: every number comes from the
// scan / Alpha list passed in; a missing value is left out, never guessed. No URLs (X charges more for links).
import { xLen } from './drop.mjs';

const TAG = '#BinanceAlpha · NFA';
const n = (v) => (v == null || !isFinite(+v) ? null : +v);
export const usd = (v) => { v = n(v); if (v == null) return null; return v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${v.toFixed(0)}`; };
export const pct = (v) => { v = n(v); if (v == null) return null; const s = v.toFixed(1); return s === '0.0' || s === '-0.0' ? '0.0%' : `${v > 0 ? '+' : ''}${s}%`; };
const line = (icon, label, v) => (v == null ? null : `${icon} ${label}: ${v}`);
const join = (head, rows) => [head, '', ...rows.filter(Boolean), '', TAG].join('\n');

// Every builder takes { x: true } for the X version. X rejects API posts with more than one cashtag on pay-per-use
// (docs.x.com/x-api/posts/manage-tweets/integrate), so lists of coins use plain symbols there; Telegram keeps the $.
// A name with no letters ("4") keeps the $: it is not a cashtag, and a bare 4 in a list is unreadable.
const sym = (s, x) => (x && /\p{L}/u.test(s) ? '' : '$') + String(s).replace(/^\$+/, '');
// X version over 280: take the first shorter layout that fits, then drop rows from the end. The NFA line is never cut.
export const list = (head, layouts, x) => {
  if (!x) return join(head, layouts[0]);
  for (const rows of layouts) if (xLen(join(head, rows)) <= 280) return join(head, rows);
  const rows = layouts.at(-1).slice();
  while (rows.length > 1 && xLen(join(head, rows)) > 280) rows.pop();
  return join(head, rows);
};
export const cashtags = (s) => (s.match(/\$(?=\p{L})/gu) || []).length;
// why X would refuse this text, or null when it is fine
export const xProblem = (s) => { const c = cashtags(s), k = xLen(s.replace(/https?:\/\/\S+/g, 'x'.repeat(23))); return c > 1 ? `${c} mã $ (X cho tối đa 1)` : k > 280 ? `${k}/280 ký tự` : null; };

export const esc = (v) => String(v).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
const b = (s) => `<b>${esc(sym(s))}</b>`;
export { b as bold };
export const plain = (s) => sym(s, true);
const NFA = { vi: '<i>Chỉ để tham khảo · Không phải lời khuyên đầu tư</i>', en: '<i>For reference only · Not financial advice</i>' };
export const tg = (l, head, rows) => [`<b>${head}</b>`, '', ...rows.filter(Boolean), '', NFA[l]].join('\n');

// Every builder returns the four versions { tg_en, tg_vi, x_en, x_vi }: Telegram is HTML, X is plain text of 280 at most.
// Tokens carry { symbol, name, chain, mc, liquidity, holders, ch24h, listingTime } (the /api/list shape).
export const both = (f) => Object.fromEntries(['en', 'vi'].flatMap((l) => Object.entries(f(l)).map(([net, text]) => [`${net}_${l}`, text])));
export const listing = (t, now) => both((l) => {
  const v = l === 'vi', soon = t.listingTime > now, d = new Date(t.listingTime + (v ? 7 * 36e5 : 0)).toISOString(), holders = n(t.holders) ? Number(t.holders) : null;
  const head = v ? '🆕 Token mới trên Binance Alpha' : '🆕 New on Binance Alpha';
  const rows = [soon ? (v ? `📅 Mở lúc ${d.slice(11, 16)} ngày ${d.slice(8, 10)}/${d.slice(5, 7)} (giờ VN)` : `📅 Opens ${d.slice(0, 10)} ${d.slice(11, 16)} UTC`) : null,
    line('💰', v ? 'Vốn hoá' : 'MC', usd(t.mc)), line('💧', v ? 'Thanh khoản' : 'Liquidity', usd(t.liquidity)), line('👥', v ? 'Số ví giữ' : 'Holders', holders && holders.toLocaleString(v ? 'de-DE' : 'en-US'))];
  const tail = (e) => `${t.name ? ' · ' + e(t.name) : ''}${t.chain ? ` (${e(t.chain)})` : ''}`;
  return { tg: tg(l, head, [b(t.symbol) + tail(esc), ...rows]), x: join(head, [sym(t.symbol) + tail(String), ...rows]) };
});

export const moversPost = (dir, rows) => both((l) => {
  const up = dir === 'up', icon = up ? '🚀' : '📉', row = (s, t, i) => `${i + 1}. ${s} ${pct(t.ch24h)} · MC ${usd(t.mc) ?? '—'}`;
  const head = l === 'vi' ? `${icon} Top ${rows.length} ${up ? 'tăng' : 'giảm'} mạnh nhất 24h · Binance Alpha` : `${icon} Top ${rows.length} Binance Alpha ${up ? 'gainers' : 'losers'} (24h)`;
  return { tg: tg(l, head, rows.map((t, i) => row(b(t.symbol), t, i))), x: list(head, [rows.map((t, i) => row(sym(t.symbol, true), t, i))], true) };
});

// score = the 0-100 score the Top 6 is ranked by (/formula)
export const top6Post = (rows) => both((l) => {
  const ch = (t) => (pct(t.ch24h) ? ` · ${pct(t.ch24h)}` : ''), row = (s, mc, c) => (t, i) => `${i + 1}. ${s(t.symbol)} · ${t.score}/100 · ${mc}${usd(t.mc) ?? '—'}${c ? ch(t) : ''}`;
  const xs = (mc, c) => rows.map(row((s) => sym(s, true), mc, c));
  const head = l === 'vi' ? `📡 Top ${rows.length} Binance Alpha theo chỉ số Alpha Radar` : `📡 Top ${rows.length} Binance Alpha setups by score`;
  const note = l === 'vi' ? 'Điểm chấm theo công thức công khai, không phải dự báo giá.' : 'Scored by a public formula, not a price forecast.';
  return { tg: tg(l, head, [...rows.map(row(b, 'MC ', true)), '\n' + note]), x: list(head, [xs('MC ', true), xs('MC ', false), xs('', false)], true) };
});

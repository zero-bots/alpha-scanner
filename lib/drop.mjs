// /drop: the owner types an airdrop from the Binance Wallet announcement, the bot previews it,
// and after the owner's ✅ posts it to the Telegram channel (VI) and queues the X posts (EN, dry until the X API is on).
// Captions follow the approved templates exactly; a line whose value is missing is left out.

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n) => String(n).padStart(2, '0');
export const nf = (v) => (v == null ? null : Number(v).toLocaleString('en-US'));
export const money = (v) => (v == null || !isFinite(v) ? null : v >= 1 ? (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2)) : String(Number(v.toPrecision(3))));
const TYPE = { fcfs: 'FCFS', fixed: 'Fixed' }, TYPE_VI = { fcfs: 'FCFS (ai nhanh được trước)', fixed: 'Cố định' };

// "/drop STRN 230 1500 fcfs 2026-12-13 12:00 [slots] [VN]" → time is UTC unless the last word is VN (UTC+7)
export function parseDrop(args) {
  const a = args.slice();
  let vn = false, own = null;
  const pi = a.findIndex((x) => /^price=/i.test(x)); // optional owner price: price=0.004
  if (pi >= 0) { own = Number(a[pi].slice(6).replace(/,/g, '')); a.splice(pi, 1); if (!(own > 0)) return { error: 'number' }; }
  if (a.length && /^(vn|\+7)$/i.test(a[a.length - 1])) { vn = true; a.pop(); }
  const [sym, pts, amt, type, date, time, slots] = a;
  if (!sym || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{1,2}:\d{2}$/.test(time || '')) return { error: 'format' };
  const n = (v) => (v == null || v === '-' ? null : Number(String(v).replace(/,/g, '')));
  const t = Date.parse(`${date}T${time.padStart(5, '0')}:00Z`) - (vn ? 7 * 36e5 : 0);
  const d = { sym: sym.replace(/^\$/, ''), pts: n(pts), amt: n(amt), type: String(type || '').toLowerCase(), t, slots: n(slots) };
  if (!isFinite(t) || [d.pts, d.amt].some((x) => x != null && !isFinite(x)) || (d.slots != null && !isFinite(d.slots))) return { error: 'number' };
  if (!['fcfs', 'fixed'].includes(d.type)) return { error: 'type' };
  if (own) Object.assign(d, { price: own, priceSrc: 'owner' });
  return { d };
}

const utcLine = (t) => { const x = new Date(t); return `${MON[x.getUTCMonth()]} ${x.getUTCDate()} · ${p2(x.getUTCHours())}:${p2(x.getUTCMinutes())} UTC`; };
const vnLine = (t) => { const x = new Date(t + 7 * 36e5); return `${p2(x.getUTCDate())}/${p2(x.getUTCMonth() + 1)} · ${p2(x.getUTCHours())}:${p2(x.getUTCMinutes())} (giờ VN)`; };
const lines = (a) => a.filter((x) => x !== null).join('\n');
const hm = (t, vn) => { const x = new Date(t + (vn ? 7 * 36e5 : 0)); return `${p2(x.getUTCHours())}:${p2(x.getUTCMinutes())}${vn ? ' giờ VN' : ' UTC'}`; };
// estimated value = real price × amount; the source and time are always shown, the owner's price is marked as his estimate
const SRC = { alpha: ['Alpha price', 'giá Alpha'], futures: ['Futures mark', 'giá Futures'], premarket: ['pre-market mark', 'giá pre-market'], owner: ['owner est.', 'chủ kênh ước tính'] };
export function estLine(d, vi) {
  if (d.price == null || !(d.price > 0)) return vi ? '💲 Giá: chưa niêm yết' : '💲 Price: not listed yet';
  const s = SRC[d.priceSrc] || SRC.alpha, v = d.amt != null ? money(d.amt * d.price) : null, at = d.priceSrc === 'owner' ? '' : `, ${hm(d.priceAt || Date.now(), vi)}`;
  return vi ? `💰 ${v ? `≈ $${v} ước tính ` : ''}(${s[1]} $${money(d.price)}${at})` : `💰 ${v ? `≈ $${v} est. ` : ''}(${s[0]} $${money(d.price)}${at})`;
}
const has = (...v) => v.every((x) => x != null && x !== '');
const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

export function xNew(d) {
  return lines(['🆕 New Binance Alpha Airdrop', '', `$${d.sym}${d.name ? ' · ' + d.name : ''}`, `📅 ${utcLine(d.t)}`,
    has(d.pts) ? `🎯 Points: ${d.pts}` : null, has(d.amt) ? `🎁 Amount: ${nf(d.amt)} ${d.sym}` : null,
    estLine(d, false), `👥 ${has(d.slots) ? `Slots: ${nf(d.slots)} · ` : ''}${TYPE[d.type]}`, '', '⏰ Reminder 20 min before opening', '#BinanceAlpha · NFA']);
}
export function xClaim(d, now = d.t - 20 * 6e4) {
  const v = has(d.amt, d.price) ? money(d.amt * d.price) : null;
  return lines([`⏰ Claim opens in ${minsLeft(d.t, now)} min`, '', `$${d.sym}${d.name ? ' · ' + d.name : ''}`, has(d.pts) ? `🎯 Points: ${d.pts}` : null,
    has(d.amt) ? `🎁 ${nf(d.amt)} ${d.sym}${v ? ` ≈ $${v} (ref)` : ''}` : null, has(d.price) ? `💲 DEX price: $${money(d.price)}` : null,
    `👥 ${has(d.slots) ? `${nf(d.slots)} slots · ` : ''}${TYPE[d.type]}`, '', 'Did you claim? Vote below 👇', '#BinanceAlpha · NFA']);
}
export function tgNew(d) {
  return lines(['🆕 <b>Airdrop Binance Alpha mới</b>', '', `<b>$${esc(d.sym)}</b>${d.name ? ' · ' + esc(d.name) : ''}`, `📅 ${vnLine(d.t)}`,
    has(d.pts) ? `🎯 Điểm cần: <b>${d.pts}</b>` : null, has(d.amt) ? `🎁 Số lượng: ${nf(d.amt)} ${esc(d.sym)}` : null,
    estLine(d, true), `👥 ${has(d.slots) ? `Số suất: ${nf(d.slots)} · ` : 'Kiểu nhận: '}${TYPE_VI[d.type]}`, '', '⏰ Nhắc trước 20 phút', '<i>Chỉ để tham khảo · Không phải lời khuyên đầu tư</i>']);
}
// real minutes left (20 when the claim time is not 1-25 minutes away, e.g. a preview)
export const minsLeft = (t, now) => { const m = Math.round((t - now) / 6e4); return m >= 1 && m <= 25 ? m : 20; };
export function tgClaim(d, now = d.t - 20 * 6e4) {
  const v = has(d.amt, d.price) ? money(d.amt * d.price) : null;
  return lines([`⏰ <b>Còn ${minsLeft(d.t, now)} phút mở nhận</b>`, '', `<b>$${esc(d.sym)}</b>${d.name ? ' · ' + esc(d.name) : ''}`, has(d.pts) ? `🎯 Điểm cần: <b>${d.pts}</b>` : null,
    has(d.amt) ? `🎁 ${nf(d.amt)} ${esc(d.sym)}${v ? ` ≈ <b>$${v}</b> (tham khảo)` : ''}` : null, has(d.price) ? `💲 Giá DEX: $${money(d.price)}` : null,
    `👥 ${has(d.slots) ? `${nf(d.slots)} suất · ` : ''}${TYPE_VI[d.type]}`, '', 'Nhận được chưa? Bình chọn bên dưới 👇']);
}
export const POLL = {
  en: { q: 'Did you get this airdrop?', o: ['✅ Claimed', '❌ Missed', '🚫 Not eligible', '⏭ Skipped'] },
  vi: { q: 'Bạn nhận được airdrop chưa?', o: ['✅ Đã nhận', '❌ Lỡ mất', '🚫 Không đủ điểm', '⏭ Bỏ qua'] },
};

// X counts most characters as 1 and emoji / CJK as 2 (twitter-text weighting, simplified: code point > U+10FF = 2)
export const xLen = (s) => [...s].reduce((n, c) => n + (c.codePointAt(0) > 0x10ff ? 2 : 1), 0);

// the reminder goes out on the first 5-minute tick inside (opening − 21 min, opening]: 20 minutes before a round opening time
export const claimDue = (d, now) => d.status === 'posted' && !d.claimAt && now > d.t - 21 * 6e4 && now <= d.t;

// image URL for the card (rendered by /api/og?drop=1); every value comes from the drop itself
export function cardUrl(site, d, kind, lang) {
  const q = new URLSearchParams({ drop: '1', k: kind, l: lang, s: d.sym, t: String(d.t), ty: d.type });
  for (const [k, v] of [['n', d.name], ['p', d.pts], ['a', d.amt], ['sl', d.slots], ['pr', d.price], ['ps', d.priceSrc === 'owner' ? 'owner' : null], ['lg', d.logo]]) if (v != null && v !== '') q.set(k, String(v));
  return `${site}/api/og?${q}`;
}

// The four versions of an airdrop post: English and Vietnamese, Telegram (HTML) and X (plain, 280 at most).
const TAG = '#BinanceAlpha · NFA';
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export function dropTexts(d, kind, now) {
  const en = kind === 'claim' ? xClaim(d, now) : xNew(d), vi = kind === 'claim' ? tgClaim(d, now) : tgNew(d);
  const [head, ...rest] = en.split('\n'), body = rest.filter((l) => l !== TAG).join('\n');
  // too long for X: leave out the least important lines, never the tag
  const fit = (ls) => { for (const skip of [/^⏰ (Nhắc|Reminder)/, /^💰|^💲/, /^👥/]) if (xLen(ls.join('\n')) > 280) ls = ls.filter((l) => !skip.test(l)); return ls.join('\n').replace(/\n{3,}/g, '\n\n'); };
  return { tg_en: `<b>${esc(head)}</b>\n${esc(body)}\n<i>For reference only · Not financial advice</i>`, tg_vi: vi, x_en: fit(en.split('\n')), x_vi: fit([...plain(vi).split('\n').filter((l) => !/^Chỉ để tham khảo/.test(l)), TAG]) };
}

// Airdrop alert card (1200x675) for the Telegram channel and X: "new airdrop" and "claim opens in 20 min".
import { minsLeft } from './drop.mjs';
// Every number comes from the caller (manual /drop entry + live DEX price); nothing is estimated here.
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.flat().filter((c) => c != null && c !== false) } });
const img = (src, style) => ({ type: 'img', props: { src, style } });

const L = {
  en: { neu: 'NEW AIRDROP', claim: (m) => `CLAIM IN ${m} MIN`, pts: 'Points needed', amt: 'Amount', slots: 'Slots', type: 'Type', val: 'Value ≈', price: 'DEX price', when: 'Claim opens', nfa: 'Reference only · Not financial advice', remind: 'Reminder 20 min before on Telegram @BNBAlphaRadar', vote: 'Claimed it? Vote in @BNBAlphaRadar', opens: 'Opens in', now: 'Opening now', fcfs: 'first come first served', fixed: 'guaranteed for eligible users', tbd: 'TBA' },
  vi: { neu: 'AIRDROP MỚI', claim: (m) => `MỞ NHẬN SAU ${m} PHÚT`, pts: 'Điểm cần', amt: 'Số lượng', slots: 'Số suất', type: 'Kiểu nhận', val: 'Giá trị ≈', price: 'Giá DEX', when: 'Mở nhận', nfa: 'Chỉ để tham khảo · Không phải lời khuyên đầu tư', remind: 'Nhắc trước 20 phút trên Telegram @BNBAlphaRadar', vote: 'Nhận được chưa? Bình chọn ở @BNBAlphaRadar', opens: 'Mở sau', now: 'Đang mở', fcfs: 'ai nhanh được trước', fixed: 'đủ điểm là nhận', tbd: 'Chưa công bố' },
};
export const nf = (v) => (v == null ? null : Number(v).toLocaleString('en-US'));
export const usd = (v) => (v == null ? null : v >= 1 ? `$${v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2)}` : `$${Number(v.toPrecision(3))}`);
export const utc = (t) => { const d = new Date(t); return `${d.toISOString().slice(0, 10)} · ${d.toISOString().slice(11, 16)} UTC`; };
// VI card shows Vietnam time (UTC+7) like the VI caption; EN stays in UTC
export const vnt = (t) => { const d = new Date(t + 7 * 36e5).toISOString(); return `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)} · ${d.slice(11, 16)} (giờ VN)`; };

// faint "≈ value" line under the price box: amount × the same live price the caption uses; VI swaps . and , like 1.500 / $0,09
export const estLine = (d) => {
  if (d.amt == null || d.price == null || !(d.price > 0)) return null;
  const vi = d.lang === 'vi', loc = (x) => (vi ? x.replace(/[.,]/g, (c) => (c === ',' ? '.' : ',')) : x), own = d.priceSrc === 'owner';
  const lab = vi ? (own ? 'chủ kênh ước tính' : 'ước tính') : own ? 'owner est.' : 'est.';
  return `≈ ${loc(usd(d.amt * d.price))} ${lab} (${loc(nf(d.amt))} × ${loc(usd(d.price))})`;
};
// d: {kind:'new'|'claim', sym, name, logo, pts, amt, slots, type:'fcfs'|'fixed', t (ms), price, lang}
const left = (ms, T) => { if (ms <= 0) return T.now; const m = Math.round(ms / 6e4), dd = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60; return `${T.opens} ${dd ? dd + 'd ' : ''}${dd || hh ? hh + 'h ' : ''}${mm}m`; };
export function dropCard(d) {
  const T = L[d.lang === 'vi' ? 'vi' : 'en'], LIME = '#C6FF3D', DIM = '#8A93A0', LINE = '#22262C';
  const val = d.amt != null && d.price != null ? usd(d.amt * d.price) : null;
  const typ = d.type === 'fcfs' ? ['FCFS', T.fcfs] : d.type === 'fixed' ? [d.lang === 'vi' ? 'Cố định' : 'Fixed', T.fixed] : [null, null];
  const cell = (k, v, sub, accent) => h('div', { flexDirection: 'column', width: 252, height: 150, padding: '18px 22px', border: `1px solid ${LINE}`, borderRadius: 16, background: '#0B0D10' },
    h('div', { fontSize: 22, color: DIM, fontFamily: 'Inter' }, k),
    h('div', { fontSize: 40, color: accent || '#F2F4F7', fontFamily: 'Grotesk', marginTop: 6 }, v ?? T.tbd),
    sub ? h('div', { fontSize: 18, color: DIM, marginTop: 'auto' }, sub) : null);
  return h('div', { width: '100%', height: '100%', background: '#000', color: '#F2F4F7', flexDirection: 'column', padding: '52px 64px', fontFamily: 'Inter', backgroundImage: 'radial-gradient(circle at 100% 0%, #1c2a05 0%, #000 55%)' },
    h('div', { justifyContent: 'space-between', alignItems: 'center' },
      h('div', { fontSize: 24, color: LIME, letterSpacing: 4, fontFamily: 'Grotesk' }, 'ZEROBOTS · ALPHA RADAR'),
      h('div', { fontSize: 22, color: '#000', background: d.kind === 'claim' ? '#FFB020' : LIME, padding: '10px 20px', borderRadius: 999, fontFamily: 'Grotesk' }, d.kind === 'claim' ? `⏰ ${T.claim(minsLeft(d.t, d.now ?? Date.now()))}` : `🆕 ${T.neu}`)),
    h('div', { marginTop: 44, alignItems: 'center' },
      d.logo ? img(d.logo, { width: 112, height: 112, borderRadius: 28 }) : h('div', { width: 112, height: 112, borderRadius: 28, background: '#1A1F25', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontFamily: 'Grotesk', color: LIME }, d.sym.slice(0, 2)),
      h('div', { flexDirection: 'column', marginLeft: 28 },
        h('div', { fontSize: 76, fontFamily: 'Grotesk', lineHeight: 1 }, d.sym),
        h('div', { fontSize: 26, color: DIM, marginTop: 8 }, `${d.name ? d.name + ' · ' : ''}${T.when}: ${d.lang === 'vi' ? vnt(d.t) : utc(d.t)}`)),
      h('div', { flexDirection: 'column', alignItems: 'flex-end', marginLeft: 'auto' },
        h('div', { fontSize: 22, color: DIM }, T.pts),
        h('div', { fontSize: 112, color: LIME, fontFamily: 'Grotesk', lineHeight: 1 }, d.pts != null ? String(d.pts) : '—'))),
    h('div', { marginTop: 44, justifyContent: 'space-between' },
      cell(T.amt, nf(d.amt), d.amt != null ? d.sym : null),
      cell(T.slots, nf(d.slots)),
      cell(T.type, typ[0], typ[1]),
      cell(d.kind === 'claim' ? T.val : T.price, d.kind === 'claim' ? val : usd(d.price), d.kind === 'claim' && d.price != null ? `${T.price} ${usd(d.price)}` : null, LIME)),
    estLine(d) ? h('div', { justifyContent: 'flex-end', marginTop: 10, fontSize: 19, color: '#6B7480' }, estLine(d)) : null,
    h('div', { marginTop: estLine(d) ? 16 : 28, alignItems: 'center', padding: '16px 22px', borderRadius: 16, border: `1px solid ${d.kind === 'claim' ? '#FFB02066' : '#C6FF3D55'}`, fontSize: 24 },
      h('div', { color: d.kind === 'claim' ? '#FFB020' : LIME, fontFamily: 'Grotesk' }, left(d.t - (d.now ?? Date.now()), T)),
      h('div', { color: DIM, marginLeft: 'auto' }, d.kind === 'claim' ? T.vote : T.remind)),
    h('div', { marginTop: 'auto', justifyContent: 'space-between', fontSize: 21, color: '#6B7480' },
      h('div', {}, T.nfa),
      h('div', {}, 'alpharadar.org')));
}

// Google Fonts serves TTF to a plain user agent; both families cover Vietnamese.
export async function dropFonts() {
  const get = async (fam, w) => {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${fam}:wght@${w}`, { headers: { 'user-agent': 'curl/8' }, signal: AbortSignal.timeout(8000) }).then((r) => r.text());
    const url = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]).pop(); // last block = latin incl. Vietnamese subset order varies; take full file below
    return fetch(url, { signal: AbortSignal.timeout(8000) }).then((r) => r.arrayBuffer());
  };
  const [g, i] = await Promise.all([get('Space+Grotesk', 700), get('Inter', 500)]);
  return [{ name: 'Grotesk', data: g, weight: 700 }, { name: 'Inter', data: i, weight: 500 }];
}

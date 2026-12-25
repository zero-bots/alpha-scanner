// Data posts beyond the daily three: exchange flows, odd moves, Binance users' net buying, open interest, funding and so on.
// Each kind says which sources it needs and turns them into rows; it returns null when a source is stale or has too little to show.
// Facts only: "moved to exchanges" is not "sold", and nobody is accused of wash trading. Spec: idea-labs, 25/12/2026.
import { usd, pct, both, tg, list, bold, plain, esc } from './xposts.mjs';
import { usable } from './cexflow.mjs';

export const FLOOR = 50000; // liquidity and real 24h volume a coin needs to be ranked (see movers in lib/autopost.mjs)
const MIN_ROWS = 3, HOUR = 36e5, DAY = 864e5;
export const real = (t) => t.liquidity >= FLOOR && t.volRaw / (t.mul || t.mulPoint || 1) >= FLOOR;
const num = (v) => (v == null || v === '' || !isFinite(v) ? null : +v);
const same = (s) => ({ en: s, vi: s });
const signed = (v, d = 2) => `${v > 0 ? '+' : ''}${v.toFixed(d)}%`;
const money = (v) => `${v > 0 ? '+' : '-'}${usd(Math.abs(v))}`;
const mc = (t) => ({ k: same('MC'), v: same(usd(t.mc) ?? '—') });
const int = (n) => ({ en: n.toLocaleString('en-US'), vi: n.toLocaleString('de-DE') });
const tone = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : null);
// rows of the n best by f (desc), only finite values passing ok
const rank = (T, f, n = 5, ok = () => true) => T.map((t) => [t, num(f(t))]).filter(([t, v]) => v != null && ok(v, t)).sort((a, b) => b[1] - a[1]).slice(0, n);
const rows = (list, f) => (list.length >= MIN_ROWS ? { rows: list.map(([t, v]) => ({ t, ...f(v, t) })) } : null);
const scanned = (s) => s.scan.tokens.filter((t) => real(t));
const FUT = { en: 'Alpha coins that also trade on Binance Futures', vi: 'Coin Alpha có Futures trên Binance' };

function cex(s, now, dir) {
  const j = dir === 'in' ? s.cex : s.cex?.out && { at: s.cex.at, ...s.cex.out };
  if (!usable(j, now)) return null;
  const by = new Map(s.list.filter((t) => t.contract).map((t) => [t.contract.toLowerCase(), t]));
  return rows(rank(Object.entries(j.tokens).filter(([ca]) => by.has(ca)), ([, x]) => x.pct, 5, (v) => v >= 0.01).map(([[ca, x], v]) => [{ ...by.get(ca), flow: x }, v]), (v, t) => {
    const top = Object.entries(t.flow.ex).sort((a, b) => b[1] - a[1])[0]?.[0], val = t.fdv > 0 ? usd((t.fdv * v) / 100) : null; // fdv = total supply × price, pct is of total supply
    return { v: same(`${v.toFixed(2)}%`), m: { k: same(top || ''), v: same(val ? `≈ ${val}` : '—') } };
  });
}
function odd(s) {
  const T = scanned(s), used = new Set(), out = [];
  const add = (f, ok, row) => { const [hit] = rank(T.filter((t) => !used.has(t.symbol)), f, 1, ok); if (hit) { used.add(hit[0].symbol); out.push({ t: hit[0], ...row(hit[1], hit[0]) }); } };
  add((t) => t.early?.x24, (v) => v >= 3, (v) => ({ v: same(`x${v.toFixed(1)}`), why: { en: 'volume this hour vs 24h average', vi: 'volume giờ này so với trung bình 24h' } }));
  add((t) => t.oiCh1d, (v, t) => v >= 20 && t.oiUsd >= 5e5, (v) => ({ v: same(signed(v, 1)), tone: 'up', why: { en: 'Futures open interest in 24h', vi: 'open interest Futures trong 24h' } }));
  add((t) => Math.abs(t.funding * 100), (v) => v >= 0.05, (v, t) => ({ v: same(signed(t.funding * 100, 3)), tone: tone(t.funding), why: { en: `funding${t.fundingHours ? ` every ${t.fundingHours}h` : ''}, ${t.funding < 0 ? 'shorts pay longs' : 'longs pay shorts'}`, vi: `funding${t.fundingHours ? ` mỗi ${t.fundingHours}h` : ''}, ${t.funding < 0 ? 'short trả long' : 'long trả short'}` } }));
  add((t) => (t.gap == null ? null : Math.abs(t.gap)), (v) => v >= 1, (v, t) => ({ v: same(signed(t.gap)), tone: tone(t.gap), why: { en: 'Futures price vs Alpha price', vi: 'giá Futures so với giá Alpha' } }));
  add((t) => t.wash?.turn, (v) => v >= 5, (v) => ({ v: same(`x${v.toFixed(1)}`), why: { en: '24h volume vs liquidity, buys ≈ sells', vi: 'volume 24h so với thanh khoản, mua ≈ bán' } }));
  return out.length >= MIN_ROWS ? { rows: out } : null;
}
// lowest and highest three together, sorted from the top
const ends = (T, f, ok) => { const all = rank(T, f, 1e9, ok); return all.length < 6 ? [] : [...all.slice(0, 3), ...all.slice(-3)]; };
function holders(s) {
  const by = new Map(s.list.map((t) => [t.alphaId, t])), old = new Map((s.histOld?.rows || []).map((r) => [r.id, r.h]));
  return rows(rank((s.histNew?.rows || []).filter((r) => by.has(r.id) && real(by.get(r.id)) && old.get(r.id) >= 1000).map((r) => ({ ...by.get(r.id), add: r.h - old.get(r.id), base: old.get(r.id) })), (t) => (t.add / t.base) * 100, 5, (v) => v > 0),
    (v, t) => ({ v: same(signed(v, 1)), tone: 'up', m: { k: { en: 'new holders', vi: 'ví mới' }, v: { en: '+' + int(t.add).en, vi: '+' + int(t.add).vi } } }));
}
function market(s, now) {
  const days = Object.keys(s.hist?.mkt || {}).sort(), a = s.hist?.mkt[days.at(-1)], b = s.hist?.mkt[days.at(-2)];
  if (!a || !b || now - a.at > 30 * HOUR || a.at - b.at > 30 * HOUR || !(b.vol > 0)) return null;
  const ch = (a.vol / b.vol - 1) * 100;
  return { at: a.at, cells: [{ k: { en: '24h volume', vi: 'Volume 24h' }, v: same(usd(a.vol)), sub: { en: `${pct(ch)} vs the day before`, vi: `${pct(ch)} so với hôm trước` }, tone: tone(ch) },
    { k: { en: 'Coins up', vi: 'Coin tăng' }, v: same(String(a.up)), sub: { en: `${b.up} the day before`, vi: `hôm trước ${b.up}` }, tone: 'up' },
    { k: { en: 'Coins down', vi: 'Coin giảm' }, v: same(String(a.dn)), sub: { en: `${b.dn} the day before`, vi: `hôm trước ${b.dn}` }, tone: 'down' }] };
}
function airdrops(s) {
  const t = s.air && !s.air.stale && s.air.totals; if (!t || !(t.priced >= 20)) return null;
  return { cells: [{ k: { en: 'Coins measured', vi: 'Số coin đo được' }, v: same(String(t.priced)) },
    { k: { en: 'Now below first hour', vi: 'Đang dưới giá giờ đầu' }, v: same(`${t.below}%`), tone: 'down' },
    { k: { en: 'Median change', vi: 'Thay đổi trung vị' }, v: same(signed(t.medChg, 1)), tone: tone(t.medChg) }] };
}
function hours(s, now) {
  const p = s.hours; if (!p?.up || now - p.at > 2 * DAY) return null;
  const list = p.up.map((u, h) => ({ h, u, r: p.n[h] ? u / p.n[h] : 0 })).sort((a, b) => b.r - a.r).slice(0, 5), hh = (h) => `${String(h % 24).padStart(2, '0')}:00`;
  return { rows: list.map(({ h, u }) => ({ label: { en: `${hh(h)}–${hh(h + 1)} UTC`, vi: `${hh(h + 7)}–${hh(h + 8)}` }, v: { en: `${u} times`, vi: `${u} lần` }, tone: 'up' })) };
}
const wallets = (f) => (s) => rows(rank(scanned(s), f, 5, (v) => v > 0), (v, t) => ({ v: { en: `${v} wallets`, vi: `${v} ví` }, m: mc(t) }));

// title: [pill, white, accent, white]; head = first line of the text; sub = what is covered; note = how to read it
const K = (key, name, need, build, en, vi, o = {}) => ({ key, name, need, build, en, vi, ...o });
export const DATA = [
  K('cexin', 'Nạp lên sàn 24h', ['list', 'cex'], (s, now) => cex(s, now, 'in'),
    { title: ['TO EXCHANGES · 24H', 'Top 5', 'moved to exchanges', ''], head: '📥 Top 5 Alpha coins moved to exchanges (24h, % of supply)', sub: 'Share of total supply · known exchange wallets on BNB Chain · estimate', note: 'Moved to an exchange does not mean sold.' },
    { title: ['NẠP LÊN SÀN · 24H', 'Top 5', 'nạp lên sàn', 'nhiều nhất'], head: '📥 Top 5 coin Alpha nạp lên sàn nhiều nhất 24h (% tổng cung)', sub: '% tổng cung · ví sàn đã biết trên BNB Chain · ước tính', note: 'Nạp lên sàn không có nghĩa là đã bán.' }, { accent: 'red' }),
  K('cexout', 'Rút khỏi sàn 24h', ['list', 'cex'], (s, now) => cex(s, now, 'out'),
    { title: ['FROM EXCHANGES · 24H', 'Top 5', 'withdrawn', 'from exchanges'], head: '📤 Top 5 Alpha coins withdrawn from exchanges (24h, % of supply)', sub: 'Share of total supply · known exchange wallets on BNB Chain · estimate', note: 'Withdrawn does not mean bought.' },
    { title: ['RÚT KHỎI SÀN · 24H', 'Top 5', 'rút khỏi sàn', 'nhiều nhất'], head: '📤 Top 5 coin Alpha rút khỏi sàn nhiều nhất 24h (% tổng cung)', sub: '% tổng cung · ví sàn đã biết trên BNB Chain · ước tính', note: 'Rút khỏi sàn không có nghĩa là mua gom.' }),
  K('odd', 'Bất thường hôm nay', ['scan'], odd,
    { title: ['UNUSUAL TODAY', '', 'Unusual', 'on Binance Alpha today'], head: '⚠️ Unusual on Binance Alpha today', sub: FUT.en },
    { title: ['BẤT THƯỜNG HÔM NAY', 'Coin', 'bất thường', 'trên Binance Alpha'], head: '⚠️ Bất thường trên Binance Alpha hôm nay', sub: FUT.vi }),
  K('bnbuy', 'Người dùng Binance mua ròng', ['scan'], (s) => rows(rank(scanned(s), (t) => t.flow?.['24h']?.bnNet, 5, (v) => v >= 1000), (v, t) => ({ v: same(money(v)), tone: 'up', m: { k: same('24h'), v: same(pct(t.ch24h) ?? '—') } })),
    { title: ['NET BUYING · 24H', 'Most', 'bought', 'by Binance users'], head: '🟢 Most net bought by Binance users (24h)', sub: 'Buys minus sells on Binance Alpha · ' + FUT.en },
    { title: ['MUA RÒNG · 24H', 'Người dùng Binance', 'mua ròng', ''], head: '🟢 Người dùng Binance mua ròng nhiều nhất 24h', sub: 'Mua trừ bán trên Binance Alpha · ' + FUT.vi }),
  K('bnsell', 'Người dùng Binance bán ròng', ['scan'], (s) => rows(rank(scanned(s), (t) => (t.flow?.['24h']?.bnNet == null ? null : -t.flow['24h'].bnNet), 5, (v) => v >= 1000), (v, t) => ({ v: same(money(-v)), tone: 'down', m: { k: same('24h'), v: same(pct(t.ch24h) ?? '—') } })),
    { title: ['NET SELLING · 24H', 'Most', 'sold', 'by Binance users'], head: '🔴 Most net sold by Binance users (24h)', sub: 'Buys minus sells on Binance Alpha · ' + FUT.en },
    { title: ['BÁN RÒNG · 24H', 'Người dùng Binance', 'bán ròng', ''], head: '🔴 Người dùng Binance bán ròng nhiều nhất 24h', sub: 'Mua trừ bán trên Binance Alpha · ' + FUT.vi }, { accent: 'red' }),
  K('oi', 'Open interest tăng mạnh', ['scan'], (s) => rows(rank(scanned(s), (t) => t.oiCh1d, 5, (v, t) => v > 0 && t.oiUsd >= 5e5), (v, t) => ({ v: same(signed(v, 1)), tone: 'up', m: { k: same('OI'), v: same(usd(t.oiUsd)) } })),
    { title: ['OPEN INTEREST · 24H', 'Open interest', 'rising', 'fastest'], head: '📊 Open interest rising fastest (24h)', sub: FUT.en, note: 'More open positions, long or short.' },
    { title: ['OPEN INTEREST · 24H', 'Open interest', 'tăng', 'mạnh nhất'], head: '📊 Open interest tăng mạnh nhất 24h', sub: FUT.vi, note: 'Nhiều vị thế mở hơn, có thể long hoặc short.' }),
  K('fund', 'Funding cao và thấp nhất', ['scan'], (s) => rows(ends(scanned(s), (t) => t.funding * 100, () => true), (v, t) => ({ v: same(signed(v, 3)), tone: tone(v), m: { k: { en: 'every', vi: 'mỗi' }, v: same(t.fundingHours ? `${t.fundingHours}h` : '—') } })),
    { title: ['FUNDING RATES', 'Funding', 'extremes', 'on Binance Futures'], head: '⚖️ Highest and lowest funding now', sub: FUT.en, note: 'Plus: longs pay shorts. Minus: shorts pay longs.' },
    { title: ['FUNDING', 'Funding', 'cao và thấp', 'nhất'], head: '⚖️ Funding cao nhất và thấp nhất lúc này', sub: FUT.vi, note: 'Dương: long trả short. Âm: short trả long.' }),
  K('vol', 'Volume lớn nhất 24h', ['list'], (s) => rows(rank(s.list.filter(real), (t) => t.volRaw), (v, t) => ({ v: same(usd(v)), m: t.mul > 1 ? { k: { en: 'points', vi: 'điểm' }, v: same(`x${t.mul}`) } : { k: same('24h'), v: same(pct(t.ch24h) ?? '—') } })),
    { title: ['VOLUME · 24H', 'Most', 'traded', 'on Binance Alpha'], head: '💧 Most traded on Binance Alpha (24h)', sub: 'x2 / x4 points coins attract extra volume' },
    { title: ['VOLUME · 24H', 'Volume', 'lớn nhất', 'trên Binance Alpha'], head: '💧 Volume lớn nhất trên Binance Alpha 24h', sub: 'Coin nhân điểm x2 / x4 thường có volume cao hơn' }),
  K('week', 'Tăng mạnh nhất 7 ngày', ['scan'], (s) => rows(rank(scanned(s), (t) => t.hist?.ch7, 5, (v) => v > 0), (v, t) => ({ v: same(pct(v)), tone: 'up', m: mc(t) })),
    { title: ['7 DAYS', 'Top', 'gainers', 'this week'], head: '🗓 Top gainers in 7 days', sub: FUT.en }, { title: ['7 NGÀY', 'Tăng mạnh nhất', '7 ngày', ''], head: '🗓 Tăng mạnh nhất 7 ngày', sub: FUT.vi }),
  K('mkt', 'Thị trường Alpha hôm nay', ['hist'], market,
    { title: ['MARKET', 'Binance Alpha', 'today', ''], head: '🌐 Binance Alpha market today', sub: 'Daily snapshot of all Alpha coins' }, { title: ['THỊ TRƯỜNG', 'Binance Alpha', 'hôm nay', ''], head: '🌐 Thị trường Binance Alpha hôm nay', sub: 'Số liệu chụp mỗi ngày, mọi coin Alpha' }),
  K('hold', 'Số ví giữ tăng nhanh 7 ngày', ['list', 'days'], holders,
    { title: ['HOLDERS · 7 DAYS', 'Holders', 'growing', 'fastest'], head: '👥 Holders growing fastest (7 days)', sub: '1,000 holders or more · ' + FUT.en }, { title: ['SỐ VÍ GIỮ · 7 NGÀY', 'Số ví giữ', 'tăng', 'nhanh nhất'], head: '👥 Số ví giữ tăng nhanh nhất 7 ngày', sub: 'Từ 1.000 ví giữ · ' + FUT.vi }),
  K('ath', 'Cách đỉnh xa nhất', ['scan'], (s) => rows(rank(scanned(s), (t) => (t.hist?.fromAth == null ? null : -t.hist.fromAth), 5), (v, t) => ({ v: same(pct(-v)), tone: 'down', m: mc(t) })),
    { title: ['ALL-TIME HIGH', 'Furthest', 'below', 'all-time high'], head: '🏔 Furthest below all-time high', sub: FUT.en, note: 'Far below the high does not mean cheap.' }, { title: ['ĐỈNH LỊCH SỬ', 'Cách đỉnh', 'xa nhất', ''], head: '🏔 Cách đỉnh lịch sử xa nhất', sub: FUT.vi, note: 'Cách đỉnh xa không có nghĩa là rẻ.' }, { accent: 'red' }),
  K('roi', 'Lời lỗ từ lúc lên Alpha', ['scan'], (s) => rows(ends(scanned(s), (t) => t.hist?.fromListOpen, () => true), (v, t) => ({ v: same(pct(v)), tone: tone(v), m: mc(t) })),
    { title: ['SINCE LISTING', 'Best and worst', 'since listing', ''], head: '🏁 Best and worst since Alpha listing', sub: 'From the first daily open · ' + FUT.en }, { title: ['TỪ LÚC LÊN ALPHA', 'Tốt và tệ nhất', 'từ lúc lên Alpha', ''], head: '🏁 Tốt nhất và tệ nhất từ lúc lên Alpha', sub: 'Tính từ giá mở cửa ngày đầu · ' + FUT.vi }),
  K('drops', 'Coin airdrop giờ ra sao', ['air'], airdrops,
    { title: ['AIRDROPS', 'Airdropped coins', 'vs their first hour', ''], head: '🪂 Airdropped coins vs their first hour on Alpha', sub: 'Price now vs the close of the first hour after listing' }, { title: ['AIRDROP', 'Coin airdrop', 'so với giờ đầu', ''], head: '🪂 Coin airdrop so với giờ đầu lên Alpha', sub: 'Giá hiện tại so với giá cuối giờ đầu sau khi lên Alpha' }),
  K('smart', 'Nhiều ví smart money', ['scan'], wallets((t) => t.hold?.smartMoneyHolders),
    { title: ['SMART MONEY', 'Most', 'smart money', 'wallets'], head: '🧠 Most smart money wallets', sub: 'Wallet tags by Binance · ' + FUT.en }, { title: ['SMART MONEY', 'Nhiều ví', 'smart money', 'nhất'], head: '🧠 Nhiều ví smart money nhất', sub: 'Nhãn ví của Binance · ' + FUT.vi }),
  K('kol', 'Nhiều ví KOL', ['scan'], wallets((t) => t.hold?.kolHolders),
    { title: ['KOL WALLETS', 'Most', 'KOL', 'wallets'], head: '📣 Held by the most KOL wallets', sub: 'Wallet tags by Binance · ' + FUT.en }, { title: ['VÍ KOL', 'Nhiều ví', 'KOL', 'nhất'], head: '📣 Nhiều ví KOL giữ nhất', sub: 'Nhãn ví của Binance · ' + FUT.vi }),
  K('top10', 'Tập trung ở 10 ví lớn', ['scan'], (s) => rows(rank(scanned(s), (t) => t.top10, 5, (v) => v <= 100), (v, t) => ({ v: same(`${v.toFixed(1)}%`), m: mc(t) })),
    { title: ['TOP 10 WALLETS', 'Most', 'concentrated', 'supply'], head: '🐳 Supply held by the top 10 wallets', sub: 'May include exchange, locked and contract wallets · ' + FUT.en }, { title: ['10 VÍ LỚN NHẤT', 'Nguồn cung', 'tập trung', 'nhất'], head: '🐳 Nguồn cung nằm ở 10 ví lớn nhất', sub: 'Có thể gồm ví sàn, ví khoá, hợp đồng · ' + FUT.vi }, { accent: 'red' }),
  K('hours', 'Giờ hay pump', ['hours'], hours,
    { title: ['PUMP HOURS · 30 DAYS', 'When Alpha', 'pumps', 'most'], head: '⏱ Hours with the most Alpha pumps (30 days)', sub: 'A pump = a 1h candle of +10% or more', note: 'The past does not repeat on schedule.' }, { title: ['GIỜ PUMP · 30 NGÀY', 'Giờ Alpha', 'hay pump', 'nhất'], head: '⏱ Giờ Alpha hay pump nhất 30 ngày (giờ VN)', sub: 'Pump = nến 1 giờ tăng từ 10% · giờ Việt Nam', note: 'Quá khứ không lặp lại đúng giờ.' }),
];

// the holder count file 7 days before the newest one, only when that exact day exists (22/12/2026 is missing)
export function holderDays(index, now) {
  const last = index?.days?.at(-1); if (!last || now - Date.parse(last) > 2 * DAY) return null;
  const old = new Date(Date.parse(last) - 7 * DAY).toISOString().slice(0, 10);
  return index.days.includes(old) ? [last, old] : null;
}

// where each source is read from; 'days' needs the index first
const PATHS = { list: '/api/list', scan: '/api/scan', cex: '/data/cexflow.json', hist: '/data/hist/index.json', hours: '/data/pumphours.json', air: '/api/airdrops' };
async function sources(need, get, now) {
  const s = {};
  await Promise.all(need.map(async (k) => {
    if (k !== 'days') { s[k] = await get(PATHS[k]); return; }
    const days = holderDays(await get(PATHS.hist), now);
    if (days) [s.histNew, s.histOld] = await Promise.all(days.map((d) => get(`/data/hist/${d}.json`)));
  }));
  if (s.list) s.list = s.list.tokens || [];
  return s;
}
// { rows } or { cells }, null when the numbers are not good enough to post today
export async function collect(key, get, now = Date.now()) {
  const k = DATA.find((x) => x.key === key), s = await sources(k.need, get, now);
  if (s.scan && !(now - Date.parse(s.scan.updatedAt) < 2 * HOUR)) return null;
  return k.build(s, now);
}
export const texts = (key, d) => both((l) => {
  const w = DATA.find((x) => x.key === key)[l];
  const line = (name) => (r, i) => (r.label ? `${i + 1}. ${r.label[l]}: ${r.v[l]}` : `${i + 1}. ${name(r.t.symbol)} ${r.v[l]}${r.why ? ' ' + r.why[l] : r.m && r.m.v[l] !== '—' ? ` · ${r.m.k[l]} ${r.m.v[l]}` : ''}`);
  const cell = (c) => `${c.k[l]}: ${c.v[l]}${c.sub ? ` (${c.sub[l]})` : ''}`, sub = `${w.sub}.${w.note ? ' ' + w.note : ''}`;
  const lines = (name) => (d.cells ? d.cells.map(cell) : d.rows.map(line(name))), x = lines(plain), short = d.rows?.map((r, i) => (r.t && !r.why ? `${i + 1}. ${plain(r.t.symbol)} ${r.v[l]}` : x[i]));
  const say = (rows) => (w.note ? [[...rows, '\n' + w.note]] : []); // the caution stays in the text for as long as it fits
  return { tg: tg(l, w.head, [...(d.cells ? x.map(esc) : lines(bold)), '\n' + esc(sub)]), x: list(w.head, [...say(x), ...(short ? say(short) : []), x, ...(short ? [short] : [])], true) };
});
// what the picture needs, short enough to travel in its link
export const card = (key, l, d) => (d.cells ? { cells: d.cells.map((c) => ({ k: c.k[l], v: c.v[l], u: c.sub?.[l], o: c.tone })) }
  : { r: d.rows.map((r) => (r.label ? { s: r.label[l], v: r.v[l], o: r.tone, x: 1 } : { s: r.t.symbol, n: r.why ? r.why[l] : r.t.name && r.t.name !== r.t.symbol ? r.t.name : null, i: r.t.icon || null, v: r.v[l], o: r.tone, ...(r.why ? { w: 1 } : { mk: r.m?.k[l], m: r.m?.v[l] }) })) });

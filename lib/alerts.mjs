// Telegram alerts: bot commands that change a subscriber, and the 10-minute tick that decides what to send.
// Pure functions over the stored object: { [chatId]: { l, w:[SYM], a:[{s,op,p}], f:{wk,dr}, sc:[screen], sent:{key:day} }, _: { scr:{screen:[ids]}, wk, drop:{key:1} } }
// Only chat id, language, symbols, thresholds and flags are kept. /stop deletes the chat's entry.
import { decode as fDecode, pass as fPass, label as fLabel } from './filters.mjs';
export const LIM = { chats: 1000, langs: 5000, watch: 30, alerts: 10, perTick: 80, filters: 5 };
export const SCREENS = {
  brk: { en: '7-day breakout with 2× volume', vi: 'Phá đỉnh 7 ngày kèm volume gấp đôi', f: (t) => !!t.hist && t.hist.hi7 > 0 && t.price > t.hist.hi7 && t.volRaw >= 2 * t.hist.qv7avg },
  fund: { en: 'Funding far from normal (≥ 0.05%)', vi: 'Funding lệch mạnh (≥ 0,05%)', f: (t) => t.funding != null && Math.abs(t.funding) >= 0.0005 },
  kol: { en: 'Held by Binance-tagged KOLs', vi: 'KOL được Binance gắn nhãn đang giữ', f: (t) => (t.kolHolders || 0) > 0 },
  early: { en: 'Early money: 1h volume ≥ 3× normal, price flat', vi: 'Tiền vào sớm: volume 1 giờ ≥ 3 lần bình thường, giá đi ngang', f: (t) => !!t.early },
  mul: { en: 'Alpha points ×2 / ×4', vi: 'Điểm Alpha ×2 / ×4', f: (t) => t.mulPoint > 1 },
  // t.cexPct is set by api/tg from data/cexflow.json (BSC, known exchange wallets, last 24 h)
  cex: { en: '≥ 1% of supply moved to exchanges in 24h (BSC, estimate)', vi: '≥ 1% nguồn cung chuyển lên sàn trong 24h (BSC, ước tính)', f: (t) => t.cexPct >= 1 },
};
const FLAGS = { weekly: 'wk', airdrop: 'dr', moves: 'mv', top6: 't6' };
// big moves: |1h| ≥ 10% with ≥ $100k 24h volume; one alert per coin per 6 h; each chat gets at most 3 move messages an hour,
// and several coins in one tick come as one digest
export const MOVE = { pct: 10, vol: 1e5, coolMs: 6 * 36e5, perHour: 3 };
const SITE = 'https://alpharadar.org';
const fmtP = (p) => '$' + (+p).toLocaleString('en-US', { maximumSignificantDigits: 4 });
const pc = (v) => (v >= 0 ? '+' : '') + (+v).toFixed(1) + '%';
const V = (l, en, vi) => (l === 'vi' ? vi : en);
const symOk = (s) => /^[A-Z0-9]{1,15}$/.test(s);

// Returns { text, change } where change(u) mutates the subscriber (or null when nothing is stored).
export function command(cmd, args, l, syms) {
  const S = args.map((a) => a.replace(/^\$/, '').toUpperCase()).filter(symOk);
  const known = (s) => syms.has(s);
  if (cmd === '/watch') {
    const add = S.filter(known), bad = S.filter((s) => !known(s));
    if (!S.length) return { text: V(l, 'Usage: /watch STAR H', 'Cách dùng: /watch STAR H') };
    return { change: (u) => { u.w = [...new Set([...(u.w || []), ...add])].slice(0, LIM.watch); },
      text: (add.length ? V(l, `Watching: ${add.join(', ')}. You get a message when one moves ±20% in 24h.`, `Đã theo dõi: ${add.join(', ')}. Bot nhắn khi coin chạy ±20% trong 24h.`) : '') + (bad.length ? `\n${V(l, 'Not found', 'Không tìm thấy')}: ${bad.join(', ')}` : '') };
  }
  if (cmd === '/unwatch') return { change: (u) => { u.w = (u.w || []).filter((s) => !S.includes(s)); }, text: V(l, `Removed: ${S.join(', ')}`, `Đã bỏ: ${S.join(', ')}`) };
  if (cmd === '/alert') {
    const m = /^([<>])\s*\$?([\d.,]+)$/.exec(args.slice(1).join('').replace(',', '.'));
    if (!S[0] || !m) return { text: V(l, 'Usage: /alert STAR >0.05 or /alert STAR <0.03', 'Cách dùng: /alert STAR >0.05 hoặc /alert STAR <0.03') };
    if (!known(S[0])) return { text: V(l, `No coin "${S[0]}".`, `Không tìm thấy "${S[0]}".`) };
    const a = { s: S[0], op: m[1], p: +m[2] };
    if (!(a.p > 0)) return { text: V(l, 'Price must be above 0.', 'Giá phải lớn hơn 0.') };
    return { change: (u) => { u.a = [...(u.a || []), a].slice(-LIM.alerts); },
      text: V(l, `OK: message when ${a.s} ${a.op === '>' ? 'reaches' : 'falls to'} ${fmtP(a.p)} (checked every 10 min, one time).`, `OK: báo khi ${a.s} ${a.op === '>' ? 'lên tới' : 'xuống tới'} ${fmtP(a.p)} (kiểm tra mỗi 10 phút, báo 1 lần).`) };
  }
  if (cmd === '/filter') {
    const c = (args[0] || '').toLowerCase(), F = fDecode(c);
    if (!F) return { text: V(l, 'Save a filter from the website: Filters → Save → Alert on Telegram.', 'Lưu bộ lọc trên web: Bộ lọc → Lưu → Báo qua Telegram.') };
    return { change: (u) => { u.fl = [...new Set([...(u.fl || []), c])].slice(-LIM.filters); },
      text: V(l, `🧲 Filter saved: ${fLabel(F)}
I message you when a new coin matches (checked every 10 min). /list shows your filters, /unfilter 1 removes the first.`, `🧲 Đã lưu bộ lọc: ${fLabel(F)}
Bot nhắn khi có coin mới khớp (kiểm tra mỗi 10 phút). /list xem các bộ lọc, /unfilter 1 bỏ bộ lọc đầu tiên.`) };
  }
  if (cmd === '/unfilter') {
    const i = parseInt(args[0], 10) - 1;
    return { change: (u) => { u.fl = (u.fl || []).filter((_, k) => (isNaN(i) ? false : k !== i)); }, text: V(l, isNaN(i) ? 'All filters removed.' : `Filter ${i + 1} removed.`, isNaN(i) ? 'Đã bỏ tất cả bộ lọc.' : `Đã bỏ bộ lọc ${i + 1}.`) };
  }
  if (cmd === '/sub' || cmd === '/unsub') {
    const k = (args[0] || '').toLowerCase(), on = cmd === '/sub';
    if (!FLAGS[k] && !SCREENS[k]) return { text: V(l, `Options: weekly, airdrop, moves, top6, ${Object.keys(SCREENS).join(', ')}`, `Chọn: weekly (báo cáo tuần), airdrop, moves (biến động lớn), top6 (Top 6 mỗi tuần), ${Object.keys(SCREENS).join(', ')}`) };
    return { change: (u) => {
      if (FLAGS[k]) { u.f = u.f || {}; if (on) u.f[FLAGS[k]] = 1; else delete u.f[FLAGS[k]]; }
      else u.sc = on ? [...new Set([...(u.sc || []), k])] : (u.sc || []).filter((x) => x !== k);
    }, text: (on ? '✅ ' : '⏹ ') + (SCREENS[k] ? SCREENS[k][l === 'vi' ? 'vi' : 'en'] : k) };
  }
  return null;
}

// Deep link from the web: /start w-STAR-H (watch) or /start a-STAR-u-0_05 (alert above; d = below)
export function startPayload(p) {
  let m = /^w-([A-Z0-9-]{1,60})$/i.exec(p || '');
  if (m) return ['/watch', m[1].split('-')];
  m = /^f-([a-z0-9_]{1,62})$/.exec(p || '');
  if (m) return ['/filter', [m[1]]];
  m = /^a-([A-Z0-9]{1,15})-([ud])-([\d_]{1,20})$/i.exec(p || '');
  if (m) return ['/alert', [m[1], (m[2] === 'u' ? '>' : '<') + m[3].replace('_', '.')]];
  return null;
}

export function listText(u, l) {
  if (!u) return V(l, 'Nothing saved for this chat.', 'Chat này chưa lưu gì.');
  const sc = (u.sc || []).map((k) => SCREENS[k][l === 'vi' ? 'vi' : 'en']);
  return [
    `<b>${V(l, 'Watchlist', 'Đang theo dõi')}</b>: ${(u.w || []).join(', ') || '—'}`,
    `<b>${V(l, 'Price alerts', 'Báo giá')}</b>: ${(u.a || []).map((a) => `${a.s} ${a.op} ${fmtP(a.p)}`).join(', ') || '—'}`,
    `<b>${V(l, 'Weekly report', 'Báo cáo tuần')}</b>: ${u.f && u.f.wk ? '✅' : '—'} · <b>Airdrop</b>: ${u.f && u.f.dr ? '✅' : '—'} · <b>${V(l, 'Big moves', 'Biến động lớn')}</b>: ${u.f && u.f.mv ? '✅' : '—'} · <b>${V(l, 'Weekly Top 6', 'Top 6 tuần')}</b>: ${u.f && u.f.t6 ? '✅' : '—'}`,
    `<b>${V(l, 'Signal channels', 'Kênh tín hiệu')}</b>: ${sc.join(', ') || '—'}`,
    `<b>${V(l, 'Filters', 'Bộ lọc')}</b>: ${(u.fl || []).map((c, i) => `${i + 1}. ${fLabel(fDecode(c) || { must: [], smust: [] })}`).join(' | ') || '—'}`,
    V(l, '/stop deletes everything.', '/stop để xoá toàn bộ.'),
  ].join('\n');
}

// Chat language in the store: only non-default choices are kept, and an existing subscriber's alerts follow the new language.
export function setLang(s, chat, l) {
  const key = String(chat), before = JSON.stringify([s.lang && s.lang[key], s[key] && s[key].l]);
  if (l === 'en') { if (s.lang) delete s.lang[key]; }
  else { s.lang = s.lang || {}; if (s.lang[key] || Object.keys(s.lang).length < LIM.langs) s.lang[key] = l; }
  if (s[key]) s[key].l = l;
  return JSON.stringify([s.lang && s.lang[key], s[key] && s[key].l]) !== before; // false = nothing to write
}

// Overlay current price and 24h change from Binance's Alpha token list on a cached scan; missing or bad rows keep the scan value.
export function livePrices(scan, rows) {
  const by = new Map((Array.isArray(rows) ? rows : []).map((x) => [x.alphaId, x]));
  for (const t of scan.tokens) {
    const x = by.get(t.alphaId); if (!x) continue;
    if (+x.price > 0) t.price = +x.price;
    if (x.percentChange24h != null && x.percentChange24h !== '' && isFinite(x.percentChange24h)) t.ch24h = +x.percentChange24h;
  }
}

const isoWeek = (d) => { const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return t.getUTCFullYear() + '-' + Math.ceil(((t - y) / 864e5 + 1) / 7); };

// One tick. Mutates subs (alerts fired, dedupe keys) and returns the messages to send.
export function tick(subs, scan, drops, now = new Date()) {
  const out = [], day = now.toISOString().slice(0, 10), G = (subs._ = subs._ || { scr: {}, drop: {} });
  const bySym = new Map(scan.tokens.map((t) => [t.symbol.toUpperCase(), t]));
  const url = (t) => `${SITE}/t/${encodeURIComponent(t.symbol)}`;
  // new entrants per screen (first run only seeds)
  const fresh = {};
  for (const [k, s] of Object.entries(SCREENS)) {
    if (k === 'cex' && scan.noCex) { fresh[k] = []; continue; } // no usable data: an empty list here would re-announce every coin later
    const ids = scan.tokens.filter(s.f).map((t) => t.alphaId), prev = G.scr[k];
    fresh[k] = prev ? scan.tokens.filter((t) => ids.includes(t.alphaId) && !prev.includes(t.alphaId)) : [];
    G.scr[k] = ids;
  }
  // saved filters: new matches per filter code, shared by every chat that saved it (first sighting only seeds)
  const ffresh = {}, codes = new Set(Object.entries(subs).filter(([c]) => /^-?\d+$/.test(c)).flatMap(([, u]) => u.fl || []));
  G.fl = Object.fromEntries(Object.entries(G.fl || {}).filter(([c]) => codes.has(c)));
  for (const c of codes) {
    const F = fDecode(c); if (!F) continue;
    const ids = scan.tokens.filter((t) => fPass(t, F)).map((t) => t.alphaId), prev = G.fl[c];
    ffresh[c] = prev ? scan.tokens.filter((t) => ids.includes(t.alphaId) && !prev.includes(t.alphaId)) : [];
    G.fl[c] = ids;
  }
  const soon = (drops || []).filter((r) => r.t > +now && r.t - now <= 864e5 && !G.drop[r.sym + r.t]);
  for (const r of soon) G.drop[r.sym + r.t] = 1;
  // claim reminder: about 20 minutes before an airdrop's claim time (the tick runs every 10 min)
  G.cl = G.cl || {};
  const claimNow = (drops || []).filter((r) => r.t > +now && r.t - now <= 21 * 6e4 && !G.cl[r.sym + r.t]);
  for (const r of claimNow) G.cl[r.sym + r.t] = 1;
  // big moves on Binance Alpha (scanned coins), per-coin cooldown shared by all chats
  G.mv = Object.fromEntries(Object.entries(G.mv || {}).filter(([, t]) => now - t < MOVE.coolMs));
  const moves = scan.tokens.filter((t) => t.ch1h != null && Math.abs(t.ch1h) >= MOVE.pct && (t.volRaw || 0) >= MOVE.vol && !G.mv[t.alphaId]);
  for (const t of moves) G.mv[t.alphaId] = +now;
  const weekly = now.getUTCDay() === 1 && now.getUTCHours() >= 2 && G.wk !== isoWeek(now);
  if (weekly) G.wk = isoWeek(now);
  for (const [chat, u] of Object.entries(subs)) {
    if (!/^-?\d+$/.test(chat)) continue; // only Telegram chat ids; the store also holds drops, xOutbox, …
    const l = u.l, send = (text) => out.push({ chat, text: text + `\n\n<i>${V(l, 'Research only, not financial advice.', 'Chỉ để nghiên cứu, không phải lời khuyên đầu tư.')}</i>` });
    u.sent = Object.fromEntries(Object.entries(u.sent || {}).filter(([, d]) => d === day));
    // w4 price alerts, one time each
    u.a = (u.a || []).filter((a) => {
      const t = bySym.get(a.s); if (!t || !(t.price > 0)) return true;
      if (a.op === '>' ? t.price >= a.p : t.price <= a.p) { send(`🔔 <b>${a.s}</b> ${V(l, 'is at', 'đang ở')} ${fmtP(t.price)} (${V(l, 'alert', 'mốc')} ${a.op} ${fmtP(a.p)})\n${url(t)}`); return false; }
      return true;
    });
    // a2 watchlist moves, once a day per coin
    for (const s of u.w || []) {
      const t = bySym.get(s), k = 'm:' + s;
      if (t && Math.abs(t.ch24h) >= 20 && !u.sent[k]) { u.sent[k] = day; send(`${t.ch24h > 0 ? '📈' : '📉'} <b>${s}</b> ${pc(t.ch24h)} 24h · ${fmtP(t.price)}\n${url(t)}`); }
    }
    // n20 signal channels
    for (const k of u.sc || []) if (fresh[k] && fresh[k].length) send(`📡 <b>${SCREENS[k][l === 'vi' ? 'vi' : 'en']}</b>\n${fresh[k].slice(0, 10).map((t) => `• ${t.symbol} ${fmtP(t.price)} ${pc(t.ch24h)}`).join('\n')}\n${SITE}/?lang=${l}`);
    for (const c of u.fl || []) if (ffresh[c] && ffresh[c].length) send(`🧲 <b>${V(l, 'New match', 'Coin mới khớp')}</b> · ${fLabel(fDecode(c))}\n${ffresh[c].slice(0, 10).map((t) => `• <a href="${url(t)}">${t.symbol}</a> ${fmtP(t.price)} ${pc(t.ch24h)}`).join('\n')}`);
    // n14 airdrop within 24h
    if (u.f && u.f.dr) for (const r of soon) send(`🎁 Airdrop <b>${r.sym}</b> ${V(l, 'in under 24h', 'trong vòng 24 giờ')}: ${new Date(r.t).toISOString().slice(0, 16).replace('T', ' ')} UTC${r.points != null ? ` · ${r.points} ${V(l, 'points', 'điểm')}` : ''}`);
    if (u.f && u.f.dr) for (const r of claimNow) send(`⏰ <b>${r.sym}</b> ${V(l, `airdrop claim opens in about ${Math.max(1, Math.round((r.t - now) / 6e4))} minutes`, `mở claim airdrop sau khoảng ${Math.max(1, Math.round((r.t - now) / 6e4))} phút`)}: ${new Date(r.t).toISOString().slice(11, 16)} UTC${r.points != null ? ` · ${r.points} ${V(l, 'points', 'điểm')}` : ''}`);
    if (u.f && u.f.mv && moves.length) {
      u.mh = (u.mh || []).filter((x) => now - x < 36e5);
      if (u.mh.length < MOVE.perHour) {
        u.mh.push(+now);
        const line = (t) => `${t.ch1h > 0 ? '📈' : '📉'} <a href="${url(t)}">${t.symbol}</a> ${pc(t.ch1h)} 1h · ${fmtP(t.price)}`;
        send(moves.length === 1 ? `${V(l, 'Big move', 'Biến động lớn')}: ${line(moves[0])}` : `⚡ <b>${V(l, `${moves.length} big moves in the last hour`, `${moves.length} coin biến động lớn trong 1 giờ`)}</b>\n${moves.slice(0, 10).map(line).join('\n')}`);
      }
    }
    if (weekly && u.f && u.f.t6 && (scan.top5 || []).length) {
      const byId = new Map(scan.tokens.map((t) => [t.alphaId, t]));
      const rows = scan.top5.map((x) => byId.get(x.alphaId || x)).filter(Boolean).map((t, i) => `${i + 1}. <a href="${url(t)}">${t.symbol}</a> ${fmtP(t.price)} · 7d ${t.hist && t.hist.ch7 != null ? pc(t.hist.ch7) : '—'} · ${t.pot ? t.pot.s + '/100' : ''}`);
      if (rows.length) send(`🏆 <b>${V(l, 'This week\'s Top 6', 'Top 6 tuần này')}</b>\n${rows.join('\n')}\n${SITE}/?lang=${l}`);
    }
    // a20 weekly report
    if (weekly && u.f && u.f.wk && (u.w || []).length) {
      const rows = u.w.map((s) => bySym.get(s)).filter(Boolean).map((t) => `• <b>${t.symbol}</b> ${fmtP(t.price)} · 7d ${t.hist && t.hist.ch7 != null ? pc(t.hist.ch7) : '—'} · ${t.total}/20`);
      if (rows.length) send(`🗓 <b>${V(l, 'Your week', 'Tuần của bạn')}</b>\n${rows.join('\n')}`);
    }
  }
  return out.slice(0, LIM.perTick);
}

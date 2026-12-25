// Telegram webhook for the ZeroBots Alpha Radar bot.
// Env: TG_BOT_TOKEN (BotFather token), TG_WEBHOOK_SECRET (same value passed to setWebhook as secret_token).
// Optional: SITE_URL (default https://alpharadar.org).
const SITE = process.env.SITE_URL || 'https://alpharadar.org';
// Chat language: a memory cache over the private store (store.lang = { chatId: 'vi' }; English is the default and is not stored).
const LANGS = new Map();
const BOT = (process.env.TG_BOT_NAME || 'ZeroBotsAlphaBot').toLowerCase();

const T = {
  en: {
    pick: 'Choose your language:',
    welcome: '👋 <b>ZeroBots Alpha Radar</b>\nBinance Alpha screener\n\nI score every coin on Binance Alpha + Futures against <b>20 criteria</b> (10 core + 10 strict, learned from past Alpha pumps).\n\n📢 Auto news: @BNBAlphaRadar',
    help: '🔎 <b>Look up</b>\n/token STAR – quick look-up (or just type STAR)\n/coin MYX – full 20-criteria score\n/top6 – today\'s Top 6 potential coins\n/criteria – how the 20 criteria work\n\n🚀 <b>Market</b>\n/airdrops – upcoming and past Alpha airdrops\n/alerts – coins pumping now + new Futures listings\n\n🔔 <b>Your alerts</b>\n/watch STAR – ping me when it moves ±20%\n/alert STAR &gt;0.05 – one-time price alert\n/sub weekly · airdrop · moves · top6 · early · brk · fund · kol · mul · cex – reports and signal channels\n/list – what I saved\n/stop – delete it all\n\n⚙ /lang – change language · /help – this list',
    notFound: (s) => `No coin "${s}" found among coins on both Binance Alpha and Futures.`,
    usage: 'Send a symbol, e.g. /token MYX or just MYX',
    suggest: (l) => `Did you mean: ${l}?`, fdv: 'FDV', liq: 'Liquidity', oi: 'OI', fund: 'Funding', fromAth: 'from ATH', web: '🔎 View on web',
    down: 'Data is not available right now. Try again in a few minutes.',
    top5: 'Top 6 potential (scoring formula, not a price forecast):',
    pot: 'potential', total: 'total', core: 'Core 10', strict: 'Strict 10', price: 'Price', mc: 'Market cap',
    pumps: (p, d) => `Pumps (+100% ≤ 7 days): ${p} · Dumps (−50% ≤ 7 days): ${d}`,
    more: 'Details & live chart', site: 'Open the screener', live: 'live', holders: 'Holders', top10: 'top 10 hold',
    pumping: 'Pumping now (24h ≥ +30% or 7d ≥ +80%):', newFut: 'Listed on Binance Futures in the last 7 days:', nothing: 'none right now',
    alertNote: 'Live check when you ask. For push alerts: /watch, /alert, /sub.',
    critCore: 'Core 10', critStrict: 'Strict 10 (today\'s values, a pattern, not proof)',
    disclaimer: 'Information only · Not financial advice · DYOR · No token issued.',
    CN: ['On Binance Alpha', 'On Binance Futures', 'Not on Binance Spot', 'Not on a Korean exchange', 'No pump-and-crash', 'Market cap $10M–$100M', 'Futures volume (7d avg) ≥ 50% of MC', '≥ 30% above 30d low, above 7d avg', 'Most supply circulating (unlock estimate)', 'Top 10 wallets ≥ 50%'],
    SN: ['Futures listed ≤ 365 days ago', 'Within 50% of ATH', 'Top 10 holders ≥ 80%', 'Liquidity ≤ 5% of MC', 'Open interest ≥ 20% of MC', 'Funding ≤ 0.005%', 'Futures volume ≥ 100% of MC', 'Long/short accounts ≤ 1.2', '30-day return > +50%', 'Holders ≥ 10,000'],
  },
  vi: {
    pick: 'Chọn ngôn ngữ:',
    welcome: '👋 <b>ZeroBots Alpha Radar</b>\nCông cụ lọc coin Binance Alpha\n\nMình chấm mọi coin có cả Binance Alpha và Futures theo <b>20 tiêu chí</b> (10 tiêu chí gốc + 10 tiêu chí khắt khe, học từ các đợt pump Alpha trước đây).\n\n📢 Tin tự động: @BNBAlphaRadar',
    help: '🔎 <b>Tra cứu</b>\n/token STAR – tra nhanh (hoặc gõ luôn STAR)\n/coin MYX – điểm đủ 20 tiêu chí\n/top6 – Top 6 coin tiềm năng hôm nay\n/criteria – 20 tiêu chí hoạt động thế nào\n\n🚀 <b>Thị trường</b>\n/airdrops – airdrop Alpha sắp tới và đã qua\n/alerts – coin đang pump + coin mới lên Futures\n\n🔔 <b>Báo động của bạn</b>\n/watch STAR – nhắn khi coin chạy ±20%\n/alert STAR &gt;0.05 – báo giá một lần\n/sub weekly · airdrop · moves · top6 · early · brk · fund · kol · mul · cex – báo cáo và kênh tín hiệu\n/list – xem mình đã lưu gì\n/stop – xoá hết\n\n⚙ /lang – đổi ngôn ngữ · /help – danh sách này',
    notFound: (s) => `Không tìm thấy "${s}" trong các coin có cả Binance Alpha và Futures.`,
    usage: 'Gửi mã coin, ví dụ /token MYX hoặc gõ luôn MYX',
    suggest: (l) => `Có phải bạn tìm: ${l}?`, fdv: 'FDV', liq: 'Thanh khoản', oi: 'OI', fund: 'Funding', fromAth: 'so với ATH', web: '🔎 Xem trên web',
    down: 'Chưa lấy được dữ liệu. Thử lại sau ít phút.',
    top5: 'Top 6 tiềm năng (công thức chấm điểm, không phải dự báo giá):',
    pot: 'tiềm năng', total: 'tổng', core: 'Gốc 10', strict: 'Khắt khe 10', price: 'Giá', mc: 'Vốn hoá',
    pumps: (p, d) => `Pump (+100% ≤ 7 ngày): ${p} · Dump (−50% ≤ 7 ngày): ${d}`,
    more: 'Chi tiết & biểu đồ realtime', site: 'Mở bảng giá', live: 'realtime', holders: 'Holder', top10: 'top 10 giữ',
    pumping: 'Đang pump (24h ≥ +30% hoặc 7 ngày ≥ +80%):', newFut: 'Mới lên Binance Futures trong 7 ngày:', nothing: 'hiện chưa có',
    alertNote: 'Kiểm tra realtime khi bạn hỏi. Muốn được báo tự động: /watch, /alert, /sub.',
    critCore: '10 tiêu chí gốc', critStrict: '10 tiêu chí khắt khe (số liệu hôm nay, là khuôn mẫu, không phải bằng chứng)',
    disclaimer: 'Chỉ để tham khảo · Không phải lời khuyên đầu tư · Tự nghiên cứu · Không phát hành token.',
    CN: ['Có trên Binance Alpha', 'Có trên Binance Futures', 'Chưa có Binance Spot', 'Chưa có sàn Hàn Quốc', 'Chưa pump rồi sập', 'Vốn hoá $10M–$100M', 'Volume Futures (TB 7 ngày) ≥ 50% vốn hoá', 'Cao hơn đáy 30 ngày ≥ 30%, trên TB 7 ngày', 'Phần lớn nguồn cung đã lưu hành (ước tính mở khoá)', 'Top 10 ví ≥ 50%'],
    SN: ['Lên Futures ≤ 365 ngày', 'Cách đỉnh không quá 50%', 'Top 10 holder ≥ 80%', 'Thanh khoản ≤ 5% vốn hoá', 'Open interest ≥ 20% vốn hoá', 'Funding ≤ 0,005%', 'Volume Futures ≥ 100% vốn hoá', 'Tỉ lệ long/short ≤ 1,2', 'Tăng > 50% trong 30 ngày', 'Holder ≥ 10.000'],
  },
};
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const loc = (l) => (l === 'vi' ? 'vi-VN' : 'en-US');
const nf = (l, v, d = 0) => (+v).toLocaleString(loc(l), { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (l, v) => (v == null ? '—' : v >= 1e9 ? '$' + nf(l, v / 1e9, 2) + 'B' : v >= 1e6 ? '$' + nf(l, v / 1e6, 1) + 'M' : '$' + nf(l, v / 1e3) + 'K');
const price = (l, v) => (v == null ? '—' : '$' + (+v).toLocaleString(loc(l), { maximumSignificantDigits: 4 }));
const futMult = (s) => (/^1000000/.test(s) ? 1e6 : /^(1000|1M)/.test(s) ? 1e3 : 1);
async function langOf(chat) {
  if (LANGS.has(chat)) return LANGS.get(chat);
  if (!storeOn()) return 'en';
  try {
    const { data: s } = await load(), key = String(chat);
    const l = (s.lang && s.lang[key]) || (s[key] && s[key].l) || 'en';
    LANGS.set(chat, l); return l;
  } catch (e) { console.error('lang read', e.message); return 'en'; } // not cached: the next message tries again
}
async function saveLang(chat, l) {
  LANGS.set(chat, l);
  if (!storeOn()) return;
  try { await mutate((s) => setLang(s, chat, l), 'lang'); } catch (e) { console.error('lang save', e.message); }
}
const mark = (s) => (s === 'pass' ? '✅' : s === 'fail' ? '❌' : '❔');

async function tg(method, body) {
  const r = await fetch(`https://api.telegram.org/bot${process.env.TG_BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!r.ok) console.error('telegram', method, r.status, await r.text());
}
const send = (chat, l, text, extra = {}) => tg('sendMessage', {
  chat_id: chat, text: `${text}\n\n<i>${T[l].disclaimer}</i>`, parse_mode: 'HTML', disable_web_page_preview: true, ...extra,
});
const askLang = (chat, cmd = '') => tg('sendMessage', {
  chat_id: chat, parse_mode: 'HTML',
  text: `${T.en.pick} / ${T.vi.pick}\n\n<i>${T.en.disclaimer}\n${T.vi.disclaimer}</i>`,
  reply_markup: { inline_keyboard: [[
    // callback_data max 64 bytes: carry the pending command so nothing is lost when the cache is cold
    { text: 'English', callback_data: ('l:en:' + cmd).slice(0, 64) },
    { text: 'Tiếng Việt', callback_data: ('l:vi:' + cmd).slice(0, 64) },
  ]] },
});

async function data() {
  for (const p of ['/api/scan', '/data/snapshot.json']) {
    try {
      const r = await fetch(SITE + p, { signal: AbortSignal.timeout(25000) });
      if (r.ok) { const j = await r.json(); if (j.tokens && j.tokens[0] && j.tokens[0].strict) return j; }
    } catch (e) { console.error('data', p, e.message); }
  }
  return null;
}

const pc = (l, v) => (v == null || !isFinite(v) ? '—' : `${v >= 0 ? '+' : ''}${nf(l, v, 1)}%`);
const lev = (a, b) => { const m = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } } return m[b.length]; };
const siteLink = (l, q = '') => `${SITE}/?lang=${l}${q}`;

async function run(chat, l, text) {
  const [cmd0, ...args] = text.trim().split(/\s+/);
  let cmd = cmd0.toLowerCase().replace(/@.*$/, '');
  // shortcuts: "STAR", "$STAR" or "/star" all mean /coin STAR
  const KNOWN = ['/start', '/lang', '/criteria', '/airdrops', '/top5', '/top6', '/coin', '/token', '/alerts', '/help', '/watch', '/unwatch', '/alert', '/sub', '/unsub', '/filter', '/unfilter', '/list', '/stop'];
  if (cmd === '/token') cmd = '/coin';
  if (!args.length && /^(\/|\$)?[a-z0-9]{1,15}$/.test(cmd) && !KNOWN.includes(cmd) && (cmd[0] !== '/' || cmd.length > 1)) { args.push(cmd.replace(/^[/$]/, '')); cmd = '/coin'; }
  const L = T[l];
  if (cmd === '/start' && args[0]) { const p = startPayload(args[0]); if (p) { cmd = p[0]; args.splice(0, args.length, ...p[1]); } }
  if (cmd === '/start') cmd = '/help'; // English by default; /lang switches to Vietnamese
  if (['/watch', '/unwatch', '/alert', '/sub', '/unsub', '/filter', '/unfilter', '/list', '/stop'].includes(cmd)) return subs(chat, l, cmd, args);
  if (cmd === '/lang') return askLang(chat);
  if (cmd === '/criteria') {
    return send(chat, l, `<b>${L.critCore}</b>\n${L.CN.map((n, i) => `${i + 1}. ${n}`).join('\n')}\n\n<b>${L.critStrict}</b>\n${L.SN.map((n, i) => `S${i + 1}. ${n}`).join('\n')}`);
  }
  if (cmd === '/airdrops') {
    let j = null;
    try { const r = await fetch(SITE + '/api/airdrops', { signal: AbortSignal.timeout(25000) }); if (r.ok) j = await r.json(); } catch (e) { console.error('airdrops', e.message); }
    if (!j || !j.rows) return send(chat, l, L.down);
    const vi = l === 'vi', up = (j.upcoming || []).slice(0, 5), t = j.totals || {};
    const fmt = (x) => new Date(x).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    const head = up.length
      ? (vi ? '<b>Sắp lên Binance Alpha</b>\n' : '<b>Coming to Binance Alpha</b>\n') + up.map((r) => `• <b>${r.sym}</b> – ${fmt(r.t)}${r.points != null ? ` · ${r.points} pts` : ''}`).join('\n')
      : (vi ? 'Danh sách Binance hiện chưa có airdrop Alpha nào sắp diễn ra.' : 'No upcoming Alpha airdrop in Binance\'s list right now.');
    const last = j.rows.filter((r) => r.chg != null).slice(0, 5).map((r) => `• ${r.sym}: ${r.chg > 0 ? '+' : ''}${r.chg}%${vi ? ' từ lúc claim' : ' since claim'}`).join('\n');
    const stat = t.priced ? (vi ? `\n\n${t.below}% trong ${t.priced} airdrop đang dưới giá claim.` : `\n\n${t.below}% of ${t.priced} airdrops trade below the claim price.`) : '';
    return send(chat, l, `${head}\n\n<b>${vi ? '5 airdrop gần nhất' : 'Last 5 airdrops'}</b>\n${last}${stat}\n\n${siteLink(l, '&v=tge')}`);
  }
  if (cmd === '/top6') cmd = '/top5'; // Top 6 since 13/12; /top5 kept for old links
  if (cmd === '/top5' || cmd === '/coin' || cmd === '/alerts') {
    const d = await data();
    if (!d) return send(chat, l, L.down);
    const tick = await fetch('https://fapi.binance.com/fapi/v1/ticker/24hr', { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).catch(() => null);
    const liveOf = (t) => { const x = Array.isArray(tick) && t.futSyms[0] && tick.find((k) => k.symbol === t.futSyms[0]); return x ? { p: x.lastPrice / futMult(x.symbol), ch: +x.priceChangePercent } : null; };
    if (cmd === '/alerts') {
      const pumping = d.tokens.map((t) => ({ t, lv: liveOf(t) })).filter(({ t, lv }) => {
        const ch = lv ? lv.ch : t.ch24h, c7 = t.hist && t.hist.close7ago && lv ? (lv.p / t.hist.close7ago - 1) * 100 : t.hist && t.hist.ch7;
        return ch >= 30 || c7 >= 80;
      }).map(({ t, lv }) => `• <b>${esc(t.symbol)}</b> ${lv ? (lv.ch >= 0 ? '+' : '') + nf(l, lv.ch, 1) + '% 24h' : ''}`);
      const fresh = d.tokens.filter((t) => t.futOnboard && Date.now() - t.futOnboard <= 7 * 864e5).map((t) => `• <b>${esc(t.symbol)}</b> (${new Date(t.futOnboard).toISOString().slice(0, 10)})`);
      return send(chat, l, `<b>${L.pumping}</b>\n${pumping.join('\n') || L.nothing}\n\n<b>${L.newFut}</b>\n${fresh.join('\n') || L.nothing}\n\n${L.alertNote}\n<a href="${siteLink(l)}#pumps">${L.site}</a>`);
    }
    if (cmd === '/top5') {
      const rows = (d.top5 || []).map((id) => d.tokens.find((t) => t.alphaId === id)).filter(Boolean)
        .map((t, i) => `${i + 1}. <b>${esc(t.symbol)}</b> · ${t.total}/20 · ${L.pot} ${t.pot.s}/100\n   ${price(l, t.price)} · ${L.mc} ${usd(l, t.mc)}`);
      return send(chat, l, `<b>${L.top5}</b>\n\n${rows.join('\n')}\n\n<a href="${siteLink(l)}#top5">${L.site}</a>`);
    }
    const q = (args[0] || '').replace(/^\$/, '').toUpperCase();
    if (!q) return send(chat, l, L.usage);
    const t = d.tokens.find((x) => x.symbol.toUpperCase() === q || x.ticker === q);
    if (!t) { // closest symbols: same prefix first, then edit distance <= 2
      const near = d.tokens.map((x) => x.symbol).map((sym) => ({ sym, d: sym.toUpperCase().startsWith(q.slice(0, 2)) ? 0 : lev(sym.toUpperCase(), q) })).filter((x) => x.d <= 2).sort((a, b) => a.d - b.d).slice(0, 4).map((x) => '/token ' + esc(x.sym));
      return send(chat, l, esc(L.notFound(q)) + (near.length ? '\n' + L.suggest(near.join(', ')) : ''));
    }
    const h = t.hist;
    const core = L.CN.map((n, i) => `${mark(t.checks['c' + (i + 1)].s)} ${n}`).join('\n');
    const strict = L.SN.map((n, i) => `${mark(t.strict[i].s)} ${n}`).join('\n');
    return send(chat, l, [
      `<b>${esc(t.symbol)}</b> · ${esc(t.name)} (${esc(t.chain)})`,
      (() => { const lv = liveOf(t); return `${L.price} ${price(l, lv ? lv.p : t.price)}${lv ? ` (${L.live}, ${lv.ch >= 0 ? '+' : ''}${nf(l, lv.ch, 1)}% 24h)` : ''} · ${L.mc} ${usd(l, t.mc)}`; })(),
      `${L.fdv} ${usd(l, t.fdv)} · ${L.liq} ${usd(l, t.liquidity)}`,
      `24h ${pc(l, t.ch24h)} · 7d ${pc(l, h && h.ch7)}${h && h.fromAth != null ? ` · ${pc(l, h.fromAth)} ${L.fromAth}` : ''}`,
      `Futures ✅${t.oiUsd ? ` · ${L.oi} ${usd(l, t.oiUsd)}` : ''}${t.funding != null ? ` · ${L.fund} ${nf(l, t.funding * 100, 4)}%` : ''}`,
      `${L.holders} ${t.holders != null ? nf(l, t.holders) : '—'}${t.top10 != null ? ` · ${L.top10} ${nf(l, t.top10, 1)}%` : ''}`,
      `<b>${t.total}/20</b> ${L.total} · ${L.pot} <b>${t.pot.s}/100</b>`,
      h ? L.pumps(h.pumps.length, h.dumps.length) : '',
      `\n<b>${L.core} · ${t.score}/10</b>\n${core}`,
      `\n<b>${L.strict} · ${t.strictScore}/10</b>\n${strict}`,
    ].filter(Boolean).join('\n'), { reply_markup: { inline_keyboard: [[{ text: L.web, url: `${SITE}/t/${encodeURIComponent(t.symbol)}?lang=${l}` }]] } });
  }
  return send(chat, l, `${L.welcome}\n\n${L.help}`, { reply_markup: { inline_keyboard: [[{ text: L.site, url: siteLink(l) }]] } }); // send() adds the disclaimer once
}

async function subs(chat, l, cmd, args) {
  const vi = l === 'vi';
  if (!storeOn()) return send(chat, l, vi ? 'Tính năng báo tự động chưa bật.' : 'Push alerts are not switched on yet.');
  try {
    const key = String(chat);
    if (cmd === '/list') { const { data } = await load(); return send(chat, l, listText(data[key], l)); }
    if (cmd === '/stop') { await mutate((d) => { const had = d[key] || (d.lang && d.lang[key]); if (!had) return false; delete d[key]; if (d.lang) delete d.lang[key]; }, 'stop'); return send(chat, l, vi ? 'Đã xoá toàn bộ dữ liệu của chat này.' : 'Deleted everything saved for this chat.'); }
    let syms = new Set();
    if (cmd === '/watch' || cmd === '/alert') { const d = await data(); if (!d) return send(chat, l, T[l].down); syms = new Set(d.tokens.map((t) => t.symbol.toUpperCase())); }
    const r = command(cmd, args, l, syms);
    if (r.change) {
      let full = false;
      await mutate((d) => { if (!d[key] && Object.keys(d).length > LIM.chats) { full = true; return false; } const u = (d[key] = d[key] || {}); u.l = l; r.change(u); }, cmd.slice(1));
      if (full) return send(chat, l, vi ? 'Bot đang đầy, thử lại sau.' : 'The bot is full right now, try later.');
    }
    return send(chat, l, r.text);
  } catch (e) { console.error('subs', e.message); return send(chat, l, T[l].down); }
}

// POST /api/tg-alerts (rewrite to /api/tg?alerts=1), called every 10 minutes by server.mjs (the GitHub x-tick job also calls it, as a late backup). Auth: x-cron-secret = TG_WEBHOOK_SECRET.
async function alertsTick(req, res) {
  const secret = process.env.TG_WEBHOOK_SECRET;
  if (req.method !== 'POST' || !secret || req.headers['x-cron-secret'] !== secret) return res.status(401).end();
  if (!storeOn()) return res.status(200).json({ ok: true, off: true });
  const d = await data();
  if (!d) return res.status(502).json({ ok: false });
  // /api/scan may be up to an hour old (edge-style cache): price alerts and moves need the price of right now
  const list = await fetch(SOURCES.alphaList, { signal: AbortSignal.timeout(15000) }).then((r) => r.json()).catch(() => null);
  livePrices(d, list && list.data);
  const cf = await fetch('https://raw.githubusercontent.com/zero-bots/alpha-scanner/main/data/cexflow.json', { signal: AbortSignal.timeout(15000) }).then((r) => r.json()).catch(() => null);
  d.noCex = !usable(cf); // stale or partial: keep the last list, send nothing
  if (!d.noCex) for (const t of d.tokens) { const c = String(t.chainId) === '56' && t.contract && cf.tokens[t.contract.toLowerCase()]; t.cexPct = c ? c.pct : 0; }
  const drops = await fetch(SITE + '/api/airdrops', { signal: AbortSignal.timeout(15000) }).then((r) => r.json()).then((j) => j.upcoming || []).catch(() => []);
  let msgs = [];
  await mutate((s) => { const before = JSON.stringify(s); msgs = tick(s, d, drops); if (JSON.stringify(s) === before) return false; }, 'tick');
  for (const m of msgs) await tg('sendMessage', { chat_id: m.chat, text: m.text, parse_mode: 'HTML', disable_web_page_preview: true });
  res.status(200).json({ ok: true, sent: msgs.length });
}

import { load, mutate, storeOn } from '../lib/store.mjs';
import { command, startPayload, listText, tick, livePrices, setLang, LIM } from '../lib/alerts.mjs';
import { SOURCES } from '../lib/scan.mjs';
import { usable } from '../lib/cexflow.mjs';
import setup from '../lib/tgsetup.mjs';
import { canControl } from '../lib/cancontrol.mjs';
import { isTeam, teamCmd, teamButton, draft, isDraftReply, showPosts, resultLines, place } from '../lib/teampanel.mjs';
import channel from '../lib/tgchannel.mjs';
import { parseDrop } from '../lib/drop.mjs';

// ---- /drop (owner or the team group): preview → ✅ → every connected place, through lib/autopost.mjs, which also sends the claim reminder ----
const ADMINS = () => String(process.env.TG_ADMINS || '').split(',').map((x) => x.trim()).filter(Boolean);
async function lookup(sym) {
  try { const j = await fetch(SITE + '/api/list', { signal: AbortSignal.timeout(15000) }).then((r) => r.json()); const T = j.tokens || j;
    const k = sym.normalize('NFC').toUpperCase(), t = T.find((x) => String(x.symbol).normalize('NFC').toUpperCase() === k);
    const o = t ? { name: t.name || null, price: t.price != null && +t.price > 0 ? +t.price : null, logo: t.icon ? (/^https?:/.test(t.icon) ? t.icon : 'https://bin.bnbstatic.com' + t.icon) : null, sym: t.symbol, priceSrc: 'alpha', priceAt: Date.now() } : null;
    if (o && o.price != null) return o;
    const m = await futMark(t ? t.symbol : sym); // not on Alpha yet: Binance Futures (or pre-market) mark price
    return m ? { ...(o || { sym: t ? t.symbol : sym.toUpperCase(), name: null, logo: null }), price: m.price, priceSrc: m.src, priceAt: Date.now() } : o;
  } catch (e) { return null; }
}
async function futMark(sym) {
  try { const j = await fetch(`https://fapi.binance.com/fapi/v1/premiumIndex?symbol=${encodeURIComponent(String(sym).toUpperCase())}USDT`, { signal: AbortSignal.timeout(8000) }).then((r) => r.json());
    const p = +j.markPrice; if (!(p > 0)) return null;
    const pre = await fetch(`https://fapi.binance.com/fapi/v1/exchangeInfo?symbol=${encodeURIComponent(String(sym).toUpperCase())}USDT`, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).then((x) => (x.symbols || []).some((s) => /PRE/i.test(s.contractType || '') || /pre/i.test(s.underlyingSubType || ''))).catch(() => false);
    return { price: p, src: pre ? 'premarket' : 'futures' };
  } catch (e) { return null; }
}
const tgJ = (m, b) => fetch(`https://api.telegram.org/bot${process.env.TG_BOT_TOKEN}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json());
// lib/autopost.mjs owns what is posted and the switches; loaded on use so the rest of the bot works without it
let AP;
const autopost = async () => (AP ??= await import('../lib/autopost.mjs').catch((e) => { console.error('autopost', e.message); return null; }));
export const useAutopost = (m) => { AP = m; }; // tests
const tgFile = async (p) => { const r = await fetch(`https://api.telegram.org/file/bot${process.env.TG_BOT_TOKEN}/${p}`, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('không tải được ảnh từ Telegram'); return Buffer.from(await r.arrayBuffer()); };
// /admin or t.me/<bot>?start=admin: a one-time login link for the web admin, private chat only
let AUTH;
export const useAuth = (m) => { AUTH = m; }; // tests
async function adminCmd(m) {
  const chat = m.chat.id, say = (text, button) => tg('sendMessage', { chat_id: chat, text, ...(button ? { reply_markup: { inline_keyboard: [[button]] } } : {}) });
  if (m.chat.type !== 'private') return say('Link đăng nhập chỉ gửi trong chat riêng với bot.', { text: 'Mở chat riêng', url: `https://t.me/${process.env.TG_BOT_NAME || 'ZeroBotsAlphaBot'}?start=admin` });
  if (!(await canControl(m.from && m.from.id))) return say('Bạn không có quyền vào trang admin.');
  AUTH ??= await import('../lib/adminauth.mjs').catch((e) => { console.error('adminauth', e.message); return null; });
  if (!AUTH) return say('Trang admin chưa sẵn sàng.');
  // the link is only in the button: a link in the text would be opened by Telegram's preview and used up
  return say('Bấm để vào trang admin. Link chỉ dùng được một lần, hết hạn sau 10 phút. Đừng chuyển tiếp tin này.', { text: '🔐 Mở trang admin', url: await AUTH.loginLink(m.from.id) });
}
const teamCtx = async () => ({ api: tgJ, file: tgFile, load, mutate, admins: ADMINS(), bot: BOT, ap: await autopost() });
// the owner anywhere, or anyone inside the registered team group
const mayPost = async (chat, from) => ADMINS().includes(String(from)) || (String(chat).startsWith('-') && storeOn() && isTeam((await load()).data, chat));
async function dropCmd(chat, from, args) {
  if (!(await mayPost(chat, from))) return tg('sendMessage', { chat_id: chat, text: `/drop is for the channel owner. Your Telegram ID: ${from}` });
  if (!storeOn()) return tg('sendMessage', { chat_id: chat, text: 'Storage is off (ALPHA_DATA_TOKEN missing).' });
  const r = parseDrop(args);
  if (r.error) return tg('sendMessage', { chat_id: chat, parse_mode: 'HTML', text: 'Cú pháp: <code>/drop MÃ ĐIỂM SỐ_LƯỢNG fcfs|fixed YYYY-MM-DD HH:MM [SỐ_SUẤT] [VN]</code>\nVí dụ: <code>/drop STRN 230 1500 fcfs 2026-12-13 12:00 5000</code>\nGiờ mặc định là UTC; thêm VN ở cuối nếu nhập giờ Việt Nam. Dùng - nếu chưa biết.' });
  const d = r.d, info = await lookup(d.sym);
  if (info) Object.assign(d, { sym: info.sym, name: info.name, logo: info.logo }, d.priceSrc === 'owner' ? {} : { price: info.price, priceSrc: info.priceSrc, priceAt: info.priceAt });
  let id = (d.sym + '-' + d.t.toString(36)).replace(/[^\w-]/g, '').slice(0, 40) || 'd' + d.t.toString(36);
  // a repeat /drop for a drop already posted gets its own preview id, so the posted record (and its points/amount on /api/airdrops) is never reset to pending
  await mutate((s) => { s.drops = s.drops || {}; const o = s.drops[id]; if (o && (o.status === 'posted' || o.status === 'posting')) id = (id + '-' + Date.now().toString(36)).slice(0, 48); s.drops[id] = { ...d, status: 'pending', at: Date.now() }; }, 'drop ' + id);
  const ap = await autopost(); if (!ap) return tg('sendMessage', { chat_id: chat, text: 'Phần đăng bài chưa sẵn sàng.' });
  const st = await ap.status(), pv = await ap.previewDrop(d), ctx = await teamCtx(), a = await showPosts(ctx, chat, pv.drop, st);
  const go = ap.SINKS.filter((k) => (st.targets[k.key] || {}).connected && st.targets[k.key].on).map(place), off = st.paused || !(st.kinds.drop || {}).on;
  const first = ap.SINKS.map((k) => pv.claim[k.key]).find((p) => p && p.text);
  await tg('sendMessage', { chat_id: chat, disable_web_page_preview: true, text: [info ? null : '⚠ Không thấy mã này trong danh sách Binance Alpha: không có tên, logo, giá DEX.', a.text, first && `Tin nhắc trước giờ mở 20 phút:\n${first.text.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')}`,
    off ? '⚠ Bài airdrop đang tắt trong /post, bật lại rồi mới đăng được.' : go.length ? `✅ sẽ đăng lên: ${go.join(', ')}.` : '⚠ Chưa có nơi đăng nào được bật.'].filter(Boolean).join('\n\n'),
    reply_markup: { inline_keyboard: [[{ text: '✅ Đăng', callback_data: 'd:ok:' + id }, { text: '🗑 Huỷ', callback_data: 'd:no:' + id }]] } });
}
async function dropOk(q, id) {
  const chat = q.message.chat.id;
  if (!(await mayPost(chat, q.from.id))) return;
  const ap = await autopost(), say = (text) => tg('sendMessage', { chat_id: chat, text, disable_web_page_preview: true });
  if (!ap) return say('Phần đăng bài chưa sẵn sàng.');
  const r = await ap.publishDrop(id, q.from.id).catch((e) => ({ error: e.message })); // takes the pending record first, so a double press posts once
  return tg('sendMessage', { chat_id: chat, parse_mode: 'HTML', disable_web_page_preview: true, text: r.error ? `❌ ${esc(r.error)}` : ['Bài airdrop:', ...resultLines(ap.SINKS, r.results), '', 'Tin nhắc 20 phút trước giờ mở sẽ tự đăng ngay dưới các bài này.'].join('\n') });
}
async function dropNo(q, id) {
  if (!(await mayPost(q.message.chat.id, q.from.id))) return;
  await mutate((s) => { const x = s.drops && s.drops[id]; if (!x || x.status !== 'pending') return false; x.status = 'cancelled'; }, 'drop cancel ' + id);
  await tg('sendMessage', { chat_id: q.message.chat.id, text: '🗑 Đã huỷ.' });
}
export default async function handler(req, res) {
  if (req.query && req.query.setup) return setup(req, res); // /api/tg-setup rewrite (Hobby plan: 12 functions max)
  if (req.query && req.query.channel) return channel(req, res); // /api/tg-channel rewrite
  if (req.query && req.query.alerts) return alertsTick(req, res); // /api/tg-alerts rewrite
  const secret = process.env.TG_WEBHOOK_SECRET;
  if (req.method !== 'POST' || !secret || !process.env.TG_BOT_TOKEN || req.headers['x-telegram-bot-api-secret-token'] !== secret) {
    return res.status(401).end();
  }
  try {
    const u = req.body || {};
    if (u.callback_query) {
      const q = u.callback_query, m = /^l:(en|vi):?(.*)$/.exec(q.data || ''), dm = /^d:(ok|no):(.+)$/.exec(q.data || '');
      if (/^p:/.test(q.data || '') && q.message) { await teamButton(await teamCtx(), q); return res.status(200).json({ ok: true }); }
      await tg('answerCallbackQuery', { callback_query_id: q.id });
      if (dm && q.message) { await (dm[1] === 'ok' ? dropOk : dropNo)(q, dm[2]); return res.status(200).json({ ok: true }); }
      if (m && q.message) {
        const chat = q.message.chat.id; await saveLang(chat, m[1]);
        await run(chat, m[1], m[2] && m[2] !== '/start' && m[2] !== '/lang' ? m[2] : '/help');
      }
    } else if (u.message && u.message.migrate_to_chat_id) { // Telegram gives a group a new id when it becomes a supergroup
      if (storeOn()) await mutate((s) => { if (!isTeam(s, u.message.chat.id)) return false; s.team.chat = u.message.migrate_to_chat_id; }, 'team moved');
    } else if (u.message && storeOn() && (/^\/new(@\w+)?(\s|$)/i.test(u.message.text || u.message.caption || '') || isDraftReply(u.message, BOT))) {
      const to = /^\/new@(\w+)/i.exec(u.message.text || u.message.caption || '');
      if (!to || to[1].toLowerCase() === BOT) await draft(await teamCtx(), u.message);
    } else if (u.message && typeof u.message.text === 'string') {
      const chat = u.message.chat.id, text = u.message.text, cmd = text.trim().split(/\s+/)[0].toLowerCase().replace(/@.*$/, '');
      const group = String(chat).startsWith('-'), to = /^\S+@(\w+)/.exec(text.trim());
      if (group && (text.trim()[0] !== '/' || (to && to[1].toLowerCase() !== BOT))) return res.status(200).json({ ok: true }); // people talking, or another bot's command
      if (cmd === '/admin' || (cmd === '/start' && text.trim().split(/\s+/)[1] === 'admin')) { await adminCmd(u.message); return res.status(200).json({ ok: true }); }
      if (cmd === '/team' || cmd === '/post') {
        if (storeOn()) await teamCmd(await teamCtx(), u.message, cmd); else await tg('sendMessage', { chat_id: chat, text: 'Storage is off (ALPHA_DATA_TOKEN missing).' });
        return res.status(200).json({ ok: true });
      }
      if (cmd === '/drop') { await dropCmd(chat, u.message.from && u.message.from.id, text.trim().split(/\s+/).slice(1)); return res.status(200).json({ ok: true }); }
      await run(chat, await langOf(chat), text);
    }
  } catch (e) { console.error('tg', e); }
  res.status(200).json({ ok: true }); // always 200 so Telegram does not retry forever
}

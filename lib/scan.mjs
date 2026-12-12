// ZeroBots Alpha Scanner — core scan logic (runs on Vercel and in a browser).
// Every number comes from a public API listed in SOURCES. Nothing is invented.

export const SOURCES = {
  alphaList: 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list',
  alphaKlines: 'https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines',
  alphaTokenInfo: 'https://www.binance.com/bapi/defi/v4/public/wallet-direct/buw/wallet/market/token/dynamic/info',
  futuresInfo: 'https://fapi.binance.com/fapi/v1/exchangeInfo',
  futuresTicker: 'https://fapi.binance.com/fapi/v1/ticker/24hr',
  futuresKlines: 'https://fapi.binance.com/fapi/v1/klines',
  spotInfo: 'https://api.binance.com/api/v3/exchangeInfo?permissions=SPOT',
  spotInfoAlt: 'https://data-api.binance.vision/api/v3/exchangeInfo?permissions=SPOT',
  upbit: 'https://api.upbit.com/v1/market/all',
  bithumb: 'https://api.bithumb.com/public/ticker/ALL_KRW',
  coinone: 'https://api.coinone.co.kr/public/v2/markets/KRW',
  korbit: 'https://api.korbit.co.kr/v2/currencyPairs',
};

export const RULES = {
  mcMin: 20e6, mcMax: 100e6,
  volToMc: 0.5,
  pumpPct: 1.0,        // +100% from a low to a high within PUMP_DAYS
  dumpPct: 0.5,        // -50% from a high to a low within PUMP_DAYS
  windowDays: 7,
  skipFirstDays: 1,    // ignore the listing-day candle (TGE noise)
  recoverFromLow: 0.2, // price ≥ 30-day low × 1.2
  unlockOk: 0.9,       // circulating ≥ 90% of max supply → no big unlock left
  unlockBad: 0.5,      // circulating < 50% → most supply still locked
  top10Min: 50,        // top 10 wallets hold ≥ 50%
};

const num = (x) => (x === null || x === undefined || x === '' ? null : Number(x));
const strip = (b) => b.toUpperCase().replace(/^1000000|^1000|^1M/, '');

async function getJSON(f, url, tries = 2) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await f(url, { headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) { last = e; }
  }
  throw new Error(url.split('?')[0] + ': ' + (last && last.message));
}

async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; try { out[k] = await fn(items[k]); } catch (e) { out[k] = { error: String(e.message || e) }; } }
  }));
  return out;
}

// ---- price history analysis -------------------------------------------
export function analyseKlines(k) {
  // k: [[openTime, o, h, l, c, vol, closeTime, quoteVol, ...], ...] daily
  const d = k.map((r) => ({ t: +r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4], qv: +r[7] }));
  const res = { days: d.length, pumps: [], dumps: [] };
  if (!d.length) return res;
  const W = RULES.windowDays, S = Math.min(RULES.skipFirstDays, d.length - 1);
  // pumps: low at day i → highest high in (i, i+W]
  for (let i = S; i < d.length - 1;) {
    let best = -1, bj = -1;
    for (let j = i + 1; j <= Math.min(i + W, d.length - 1); j++) {
      const r = d[j].h / d[i].l - 1; if (r > best) { best = r; bj = j; }
    }
    if (best >= RULES.pumpPct) {
      res.pumps.push({ from: d[i].t, to: d[bj].t, low: d[i].l, high: d[bj].h, pct: +(best * 100).toFixed(1), days: bj - i });
      i = bj + 1;
    } else i++;
  }
  for (let i = S; i < d.length - 1;) {
    let best = -1, bj = -1;
    for (let j = i + 1; j <= Math.min(i + W, d.length - 1); j++) {
      const r = 1 - d[j].l / d[i].h; if (r > best) { best = r; bj = j; }
    }
    if (best >= RULES.dumpPct) {
      res.dumps.push({ from: d[i].t, to: d[bj].t, high: d[i].h, low: d[bj].l, pct: +(-best * 100).toFixed(1), days: bj - i });
      i = bj + 1;
    } else i++;
  }
  const last = d[d.length - 1];
  let ath = d[0], atl = d[0];
  for (const x of d) { if (x.h > ath.h) ath = x; if (x.l < atl.l) atl = x; }
  const last30 = d.slice(-30), last7 = d.slice(-7);
  let low30 = last30[0]; for (const x of last30) if (x.l < low30.l) low30 = x;
  const sma7 = last7.reduce((s, x) => s + x.c, 0) / last7.length;
  const ago = (n) => (d.length > n ? d[d.length - 1 - n].c : null);
  res.listOpen = d[0].o;
  res.last = last.c;
  res.ath = { price: ath.h, t: ath.t };
  res.atl = { price: atl.l, t: atl.t };
  res.fromAth = +((last.c / ath.h - 1) * 100).toFixed(1);
  res.fromListOpen = +((last.c / d[0].o - 1) * 100).toFixed(1);
  res.low30 = { price: low30.l, t: low30.t };
  res.fromLow30 = +((last.c / low30.l - 1) * 100).toFixed(1);
  res.sma7 = sma7;
  res.ch7 = ago(7) ? +((last.c / ago(7) - 1) * 100).toFixed(1) : null;
  res.ch30 = ago(30) ? +((last.c / ago(30) - 1) * 100).toFixed(1) : null;
  const daysSinceLow = Math.round((last.t - low30.t) / 864e5);
  res.recovering = d.length >= 10 && last.c >= low30.l * (1 + RULES.recoverFromLow) && last.c > sma7 && daysSinceLow >= 2;
  res.spark = d.slice(-60).map((x) => x.c);
  return res;
}

// ---- Vietnamese commentary, built only from the numbers above ---------
const fmtDate = (t) => { const x = new Date(t); return `${x.getUTCDate()}/${x.getUTCMonth() + 1}/${x.getUTCFullYear()}`; };
export function comment(tk) {
  const h = tk.hist; if (!h || !h.days) return 'Chưa đủ dữ liệu giá để nhận xét.';
  const p = [];
  p.push(`Có ${h.days} ngày dữ liệu giá (${tk.histSrc || 'Binance'}).`);
  if (!h.pumps.length) p.push(`Chưa có lần pump nào (tăng ≥ ${RULES.pumpPct * 100}% trong ≤ ${RULES.windowDays} ngày).`);
  else {
    const big = h.pumps.reduce((a, b) => (b.pct > a.pct ? b : a));
    p.push(`${h.pumps.length} lần pump, mạnh nhất +${big.pct}% (${fmtDate(big.from)} → ${fmtDate(big.to)}).`);
  }
  if (h.dumps.length) {
    const big = h.dumps.reduce((a, b) => (b.pct < a.pct ? b : a));
    p.push(`${h.dumps.length} lần dump, mạnh nhất ${big.pct}% (${fmtDate(big.from)} → ${fmtDate(big.to)}).`);
  } else p.push('Chưa có lần sập ≥ 50% trong ≤ 7 ngày.');
  p.push(`Giá hiện ${h.fromAth >= 0 ? 'đang ở đỉnh' : `thấp hơn đỉnh ${Math.abs(h.fromAth)}%`}, ${h.fromListOpen >= 0 ? 'cao' : 'thấp'} hơn giá mở cửa ngày list ${Math.abs(h.fromListOpen)}%.`);
  if (h.recovering) p.push(`Đang hồi: cao hơn đáy 30 ngày ${h.fromLow30}% và trên trung bình 7 ngày.`);
  else if (h.ch7 !== null) p.push(`7 ngày qua ${h.ch7 >= 0 ? '+' : ''}${h.ch7}%, chưa thấy tín hiệu hồi rõ.`);
  if (tk.volToMc !== null) p.push(`Volume 24h bằng ${Math.round(tk.volToMc * 100)}% vốn hoá.`);
  if (tk.top10 !== null) p.push(`Top 10 ví giữ ${tk.top10.toFixed(1)}% tổng cung.`);
  return p.join(' ');
}

// ---- "potential" score: a transparent 0–100 ranking, not a price forecast ----
// Each part is computed only from numbers already in the token object.
export function potential(t, now = Date.now()) {
  const h = t.hist, cl = (x) => Math.max(0, Math.min(1, x || 0)), DAY = 864e5;
  const recentPump = h ? h.pumps.some((p) => now - p.to <= 14 * DAY) : false;
  const recentDump = h ? h.dumps.some((p) => now - p.to <= 14 * DAY) : false;
  const mc = t.mc || 0;
  const parts = [
    ['Số tiêu chí đạt', 35, t.score / 10, `${t.score}/10 tiêu chí`],
    ['Volume / vốn hoá', 15, cl((t.volToMc || 0) / RULES.volToMc), `${Math.round((t.volToMc || 0) * 100)}% (đủ điểm từ 50%)`],
    ['Sức nóng Futures', 10, cl(mc ? t.futVol24h / mc : 0), `Vol Futures = ${mc ? Math.round(t.futVol24h / mc * 100) : 0}% vốn hoá (đủ điểm từ 100%)`],
    ['Đà hồi phục', 15, !h ? 0 : h.recovering ? 1 : h.ch7 > 0 ? 0.5 : 0, !h ? 'Thiếu dữ liệu' : h.recovering ? `Đang hồi, +${h.fromLow30}% từ đáy 30 ngày` : `7 ngày ${h.ch7 >= 0 ? '+' : ''}${h.ch7 ?? '—'}%`],
    ['Dư địa tới đỉnh cũ', 10, h ? cl(-h.fromAth / 80) : 0, h ? `Thấp hơn đỉnh ${Math.max(0, -h.fromAth)}% (đủ điểm từ 80%)` : 'Thiếu dữ liệu'],
    ['Chưa vừa pump/dump', 10, !h || recentPump ? 0 : recentDump ? 0.5 : 1, recentPump ? 'Vừa pump trong 14 ngày' : recentDump ? 'Vừa dump trong 14 ngày' : 'Yên ắng 14 ngày qua'],
    ['Vốn hoá vừa tầm', 5, mc >= RULES.mcMin && mc <= RULES.mcMax ? 1 : mc >= 10e6 && mc <= 200e6 ? 0.5 : 0, '$' + (mc / 1e6).toFixed(1) + 'M'],
  ].map(([name, max, f, note]) => ({ name, max, pts: +(max * f).toFixed(1), note }));
  return { score: Math.round(parts.reduce((s, p) => s + p.pts, 0)), parts, recentPump, recentDump };
}

// ---- main scan -------------------------------------------------------
export async function scan(f = fetch, opts = {}) {
  const started = Date.now();
  const status = {};
  const tryGet = async (key, url, alt) => {
    try { const j = await getJSON(f, url); status[key] = 'ok'; return j; }
    catch (e) {
      if (alt) { try { const j = await getJSON(f, alt); status[key] = 'ok (mirror)'; return j; } catch (e2) { } }
      status[key] = 'lỗi: ' + e.message; return null;
    }
  };
  const [alpha, fInfo, fTick, spot, upbit, bithumb, coinone, korbit] = await Promise.all([
    tryGet('alphaList', SOURCES.alphaList),
    tryGet('futuresInfo', SOURCES.futuresInfo),
    tryGet('futuresTicker', SOURCES.futuresTicker),
    tryGet('spotInfo', SOURCES.spotInfo, SOURCES.spotInfoAlt),
    tryGet('upbit', SOURCES.upbit),
    tryGet('bithumb', SOURCES.bithumb),
    tryGet('coinone', SOURCES.coinone),
    tryGet('korbit', SOURCES.korbit),
  ]);
  if (!alpha || !alpha.data) throw new Error('Không lấy được danh sách Binance Alpha');

  const fut = new Map(); // stripped base → [symbols]
  if (fInfo) for (const s of fInfo.symbols) {
    if (s.contractType === 'PERPETUAL' && s.status === 'TRADING' && s.quoteAsset === 'USDT') {
      const b = strip(s.baseAsset); if (!fut.has(b)) fut.set(b, []); fut.get(b).push(s.symbol);
    }
  }
  const fVol = new Map(); if (fTick) for (const t of fTick) fVol.set(t.symbol, +t.quoteVolume);
  const spotSet = new Set(); if (spot) for (const s of spot.symbols) if (s.status === 'TRADING') spotSet.add(s.baseAsset.toUpperCase());
  const kr = { Upbit: new Set(), Bithumb: new Set(), Coinone: new Set(), Korbit: new Set() };
  if (upbit) for (const m of upbit) kr.Upbit.add(m.market.split('-')[1].toUpperCase());
  if (bithumb && bithumb.data) for (const k of Object.keys(bithumb.data)) if (k !== 'date') kr.Bithumb.add(k.toUpperCase());
  if (coinone && coinone.markets) for (const m of coinone.markets) kr.Coinone.add(String(m.target_currency).toUpperCase());
  if (korbit && korbit.data) for (const m of korbit.data) kr.Korbit.add(String(m.symbol || '').split('_')[0].toUpperCase());

  const live = alpha.data.filter((x) => !x.offline && !x.fullyDelisted);
  const tick = (x) => (x.cexCoinName || x.symbol).toUpperCase();
  const pool0 = live.filter((x) => fut.has(tick(x)) || fut.has(x.symbol.toUpperCase()));

  const limit = opts.limit || pool0.length;
  const details = await pool(pool0.slice(0, limit), opts.concurrency || 8, async (x) => {
    const [kl, info] = await Promise.all([
      getJSON(f, `${SOURCES.alphaKlines}?symbol=${x.alphaId}USDT&interval=1d&limit=1000`).catch((e) => ({ error: e.message })),
      getJSON(f, `${SOURCES.alphaTokenInfo}?chainId=${x.chainId}&contractAddress=${x.contractAddress}`).catch((e) => ({ error: e.message })),
    ]);
    let rows = kl && Array.isArray(kl.data) && kl.data.length ? kl.data : null, histSrc = rows ? 'Binance Alpha' : null;
    if (!rows) { // no Alpha trading pair → use the Binance Futures daily chart instead
      const fs = fut.get(tick(x)) || fut.get(x.symbol.toUpperCase()) || [];
      if (fs.length) {
        const m = /^1000000/.test(fs[0]) ? 1e6 : /^1000/.test(fs[0]) ? 1e3 : /^1M/.test(fs[0]) ? 1e6 : 1;
        const fk = await getJSON(f, `${SOURCES.futuresKlines}?symbol=${fs[0]}&interval=1d&limit=1500`).catch(() => null);
        if (Array.isArray(fk) && fk.length) { rows = fk.map((r) => [r[0], r[1] / m, r[2] / m, r[3] / m, r[4] / m, r[5], r[6], r[7]]); histSrc = 'Binance Futures ' + fs[0]; }
      }
    }
    return { kl: rows, histSrc, info: info && info.data };
  });

  const tokens = pool0.slice(0, limit).map((x, i) => {
    const d = details[i] || {};
    const sym = tick(x);
    const futSyms = fut.get(sym) || fut.get(x.symbol.toUpperCase()) || [];
    const futVol = futSyms.reduce((s, k) => s + (fVol.get(k) || 0), 0);
    const mc = num(x.marketCap), vol = num(x.volume24h);
    const info = d.info || {};
    const circ = num(info.circulatingSupply ?? x.circulatingSupply);
    const maxS = Math.max(num(info.allChainMaxSupply) || 0, num(x.totalSupply) || 0, num(info.totalSupply) || 0) || null;
    const circRatio = circ && maxS ? circ / maxS : null;
    const top10 = num(info.top10HoldersPercentage);
    const hist = Array.isArray(d.kl) && d.kl.length ? analyseKlines(d.kl) : null;
    const krOn = Object.entries(kr).filter(([, s]) => s.has(sym) || s.has(x.symbol.toUpperCase())).map(([k]) => k);
    const volToMc = mc && vol !== null ? vol / mc : null;
    const C = (s, v) => ({ s, v });
    const checks = {
      c1: C('pass', 'Có trên Binance Alpha'),
      c2: futSyms.length ? C('pass', futSyms.join(', ')) : C('fail', 'Không có'),
      c3: !spot ? C('unk', 'Không tải được') : spotSet.has(sym) ? C('fail', 'Đã có Spot') : C('pass', 'Chưa có Spot'),
      c4: krOn.length ? C('fail', 'Có trên ' + krOn.join(', ')) : C('pass', 'Chưa có (Upbit, Bithumb, Coinone, Korbit)'),
      c5: !hist ? C('unk', 'Thiếu dữ liệu giá') : hist.pumps.length ? C('fail', `${hist.pumps.length} lần pump`) : C('pass', 'Chưa pump lần nào'),
      c6: mc === null ? C('unk', '—') : mc >= RULES.mcMin && mc <= RULES.mcMax ? C('pass', '$' + (mc / 1e6).toFixed(1) + 'M') : C('fail', '$' + (mc / 1e6).toFixed(1) + 'M'),
      c7: volToMc === null ? C('unk', '—') : volToMc >= RULES.volToMc ? C('pass', Math.round(volToMc * 100) + '% vốn hoá') : C('fail', Math.round(volToMc * 100) + '% vốn hoá'),
      c8: !hist ? C('unk', 'Thiếu dữ liệu giá') : hist.recovering ? C('pass', `+${hist.fromLow30}% từ đáy 30 ngày`) : C('fail', hist.ch7 === null ? 'Chưa hồi' : `7 ngày ${hist.ch7 >= 0 ? '+' : ''}${hist.ch7}%`),
      c9: circRatio === null ? C('unk', '—') : circRatio >= RULES.unlockOk ? C('pass', `Lưu hành ${Math.round(circRatio * 100)}% tổng cung`) : circRatio < RULES.unlockBad ? C('fail', `Mới lưu hành ${Math.round(circRatio * 100)}%, còn nhiều token khoá`) : C('unk', `Lưu hành ${Math.round(circRatio * 100)}%, cần xem lịch mở khoá`),
      c10: top10 === null ? C('unk', '—') : top10 >= RULES.top10Min ? C('pass', `Top 10 ví giữ ${top10.toFixed(1)}%`) : C('fail', `Top 10 ví giữ ${top10.toFixed(1)}%`),
    };
    const score = Object.values(checks).filter((c) => c.s === 'pass').length;
    const tk = {
      symbol: x.symbol, ticker: sym, name: x.name, chain: x.chainName, chainId: x.chainId, contract: x.contractAddress,
      alphaId: x.alphaId, icon: x.iconUrl, price: num(x.price), mc, fdv: num(x.fdv), vol24h: vol, futVol24h: futVol,
      liquidity: num(x.liquidity), holders: num(x.holders), listingTime: x.listingTime, ch24h: num(x.percentChange24h),
      circRatio, top10, volToMc, krOn, futSyms, checks, score, hist, histSrc: d.histSrc || null,
      errors: [!d.kl && 'klines', !d.info && 'info'].filter(Boolean),
    };
    tk.comment = comment(tk);
    tk.pot = potential(tk, started);
    return tk;
  });
  tokens.sort((a, b) => b.score - a.score || (b.volToMc || 0) - (a.volToMc || 0));

  return {
    updatedAt: new Date().toISOString(), tookMs: Date.now() - started, status, rules: RULES, sources: SOURCES,
    counts: { alphaAll: alpha.data.length, alphaLive: live.length, onFutures: pool0.length, scanned: tokens.length, full: tokens.filter((t) => t.score === 10).length },
    tokens,
  };
}

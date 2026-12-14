// ZeroBots Alpha Radar — core scan logic (runs on Vercel and in a browser).
// Every number comes from a public API listed in SOURCES. Nothing is invented.
// The server returns raw numbers only; the page and the Telegram bot write the text (EN/VI).
import { strictChecks } from './strict.mjs';

export const SOURCES = {
  alphaList: 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list',
  alphaKlines: 'https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines',
  alphaTokenInfo: 'https://www.binance.com/bapi/defi/v4/public/wallet-direct/buw/wallet/market/token/dynamic/info',
  futuresInfo: 'https://fapi.binance.com/fapi/v1/exchangeInfo',
  futuresTicker: 'https://fapi.binance.com/fapi/v1/ticker/24hr',
  futuresKlines: 'https://fapi.binance.com/fapi/v1/klines',
  futuresFunding: 'https://fapi.binance.com/fapi/v1/premiumIndex',
  futuresFundingInfo: 'https://fapi.binance.com/fapi/v1/fundingInfo',
  futuresOI: 'https://fapi.binance.com/fapi/v1/openInterest',
  futuresLS: 'https://fapi.binance.com/futures/data/globalLongShortAccountRatio',
  futuresOIHist: 'https://fapi.binance.com/futures/data/openInterestHist',
  bybit: 'https://api.bybit.com/v5/market/instruments-info?category=linear&limit=1000',
  okx: 'https://www.okx.com/api/v5/public/instruments?instType=SWAP',
  bitget: 'https://api.bitget.com/api/v2/mix/market/contracts?productType=USDT-FUTURES',
  coinbase: 'https://api.exchange.coinbase.com/products',
  spotInfo: 'https://api.binance.com/api/v3/exchangeInfo?permissions=SPOT',
  spotInfoAlt: 'https://data-api.binance.vision/api/v3/exchangeInfo?permissions=SPOT',
  upbit: 'https://api.upbit.com/v1/market/all',
  bithumb: 'https://api.bithumb.com/public/ticker/ALL_KRW',
  coinone: 'https://api.coinone.co.kr/public/v2/markets/KRW',
  korbit: 'https://api.korbit.co.kr/v2/currencyPairs',
  gopax: 'https://api.gopax.co.kr/trading-pairs',
};

export const RULES = {
  mcMin: 10e6, mcMax: 100e6,
  volToMc: 0.5,        // Futures 7-day average quote volume ≥ 50% of MC
  pumpPct: 1.0,        // +100% from a low to a high within PUMP_DAYS
  dumpPct: 0.5,        // -50% from a high to a low within PUMP_DAYS
  windowDays: 7,
  skipFirstDays: 1,    // ignore the listing-day candle (TGE noise)
  recoverFromLow: 0.3, // price ≥ 30-day low × 1.3 and above the 7-day average
  crashKeep: 0.4,      // pump-and-crash: a ≥ 5x run and the price now below 40% of that peak
  unlockOk: 0.9,       // circulating ≥ 90% of max supply → no big unlock left
  unlockBad: 0.5,      // circulating < 50% → most supply still locked
  top10Min: 50,        // top 10 wallets hold ≥ 50%
  fameMult: 5,         // hall of fame: day low → highest high within fameDays ≥ 5x
  fameDays: 30,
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
  res.ch90 = ago(90) ? +((last.c / ago(90) - 1) * 100).toFixed(1) : null;
  res.recovering = d.length >= 10 && last.c >= low30.l * (1 + RULES.recoverFromLow) && last.c > sma7;
  res.spark = d.slice(-60).map((x) => x.c);
  // volume trend: last 3 days vs the 30 days before them (quote volume)
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x.qv, 0) / a.length : 0);
  const v3 = avg(d.slice(-3)), v30 = avg(d.slice(-33, -3));
  res.volTrend = d.length >= 10 && v30 > 0 ? +(v3 / v30).toFixed(2) : null;
  // 7-day breakout inputs: highest high and average daily quote volume of the 7 days before the last candle
  const prev7 = d.slice(-8, -1);
  res.hi7 = prev7.length === 7 ? Math.max(...prev7.map((x) => x.h)) : null;
  res.qv7avg = prev7.length === 7 ? +avg(prev7).toFixed(2) : null;
  // v1.1 signals (research/model.mjs): volume waking up = last 7 days' volume ≥ 1.5× the 30 days that ended 30 days ago;
  // test pump = a day in the last 30 whose high is ≥ 30% above the previous close
  const vPrev = avg(d.slice(-60, -30));
  res.volWake = d.length >= 60 && vPrev > 0 ? avg(d.slice(-7)) / vPrev >= 1.5 : null;
  res.testPump = d.length >= 31 ? d.slice(-30).some((x, i, a) => { const p = i ? a[i - 1] : d[d.length - 31]; return p.c > 0 && x.h / p.c >= 1.3; }) : null;
  // 14-day closing range: max/min − 1, small = sideways / accumulation
  const c14 = d.slice(-14).map((x) => x.c);
  // hall of fame: biggest multiple from a daily low to the highest high within the next fameDays
  let fame = null;
  for (let i = S; i < d.length - 1; i++) {
    let hi = -1, hj = -1;
    for (let j = i + 1; j <= Math.min(i + RULES.fameDays, d.length - 1); j++) if (d[j].h > hi) { hi = d[j].h; hj = j; }
    const m = d[i].l > 0 ? hi / d[i].l : 0;
    if (!fame || m > fame.mult) fame = { mult: m, i, j: hj };
  }
  if (fame && fame.mult >= RULES.fameMult) {
    const i = fame.i, before = d.slice(0, i), peak = d[fame.j];
    const athBefore = before.length ? Math.max(...before.map((x) => x.h)) : null;
    res.fame = {
      mult: +fame.mult.toFixed(1), from: d[i].t, to: peak.t, low: d[i].l, peak: peak.h,
      ddFromPeak: +((last.c / peak.h - 1) * 100).toFixed(1),
      // day-before checks computable from prices alone (others are n/a)
      belowAthBefore: athBefore && i > 0 ? +((1 - d[i - 1].c / athBefore) * 100).toFixed(1) : null,
      pumpsBefore: res.pumps.filter((p) => p.to < d[i].t).length,
    };
  }
  // the run still open today: lowest low since the last close −50% under a peak → highest high after it (daily wicks, no day cap)
  {
    let ti = S, pi = S;
    for (let j = S + 1; j < d.length; j++) {
      if (d[j].l < d[ti].l || d[j].c <= d[pi].h * (1 - RULES.dumpPct)) ti = pi = j; // a lower low, or a daily close 50% under the peak, starts a new run (wicks alone do not end one)
      else if (d[j].h > d[pi].h) pi = j;
    }
    const m = d[ti].l > 0 ? d[pi].h / d[ti].l : 0;
    if (pi > ti && m >= RULES.fameMult) res.runNow = { mult: +m.toFixed(1), from: d[ti].t, to: d[pi].t, low: d[ti].l, peak: d[pi].h, ddFromPeak: +((last.c / d[pi].h - 1) * 100).toFixed(1) };
  }
  // shape of the setup (used for "looks like" similarity): at the day before the fame start, and now
  const shape = (k) => {
    if (k < 1) return null;
    const hi = Math.max(...d.slice(0, k + 1).map((x) => x.h)), c = d[k].c, back = (n) => (k - n >= 0 ? (c / d[k - n].c - 1) * 100 : null);
    const w = d.slice(Math.max(0, k - 13), k + 1).map((x) => x.c);
    return { fromAth: +((c / hi - 1) * 100).toFixed(1), ch7: back(7), ch30: back(30), range14: w.length >= 7 ? +((Math.max(...w) / Math.min(...w) - 1) * 100).toFixed(1) : null, age: k };
  };
  if (res.fame) res.fame.pre = shape(fame.i - 1);
  res.shape = shape(d.length - 1);
  // returns from the first daily close, by days since listing
  res.since = Object.fromEntries([1, 7, 14, 30].map((n) => [n, d.length > n && d[0].c > 0 ? +((d[n].c / d[0].c - 1) * 100).toFixed(1) : null]));
  // ATR(14) as % of last close
  const tr = d.slice(-15).map((x, i, a) => (i ? Math.max(x.h - x.l, Math.abs(x.h - a[i - 1].c), Math.abs(x.l - a[i - 1].c)) : null)).filter((v) => v !== null);
  res.atrPct = tr.length >= 5 && last.c > 0 ? +((tr.reduce((a, b) => a + b, 0) / tr.length / last.c) * 100).toFixed(2) : null;
  res.close7ago = ago(7);
  res.range14 = d.length >= 14 && Math.min(...c14) > 0 ? +((Math.max(...c14) / Math.min(...c14) - 1) * 100).toFixed(1) : null;
  return res;
}

// ---- "potential" score: a transparent 0–100 ranking, not a price forecast ----
// v1.1 (2026-12-12, research/squeeze_report.md): criteria 20, Futures volume 20, rebound 20, momentum 15,
// signals 15 (5 each: volume waking up, test pump, Futures listed ≤ 120 days), top-10 concentration 5, unlock 5.
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
// early money: this hour's volume ≥ 3× the hourly average of the last 24h (and of the last 7 days when known), price flat (|1h| < 3%), at least $20k
export const earlyMoney = (t) => {
  const f = t.flow || {}, a = f['24h'] || {}, h = f['1h'] || {}, v1 = (h.buy || 0) + (h.sell || 0), v24 = (a.buy || 0) + (a.sell || 0);
  if (!(v1 >= 20000) || !(v24 > 0) || t.ch1h == null || Math.abs(t.ch1h) >= 3) return null;
  const x24 = v1 / (v24 / 24), q7 = t.hist && t.hist.qv7avg, x7 = q7 > 0 ? v1 / (q7 / 24) : null;
  return x24 >= 3 && (x7 == null || x7 >= 3) ? { v1h: Math.round(v1), x24: +x24.toFixed(1), x7: x7 == null ? null : +x7.toFixed(1) } : null;
};
// wash / points farming: 24h volume ≥ 5× pool liquidity with buys and sells within 1% of each other (−10 on the potential score)
export const washFlag = (t) => {
  const a = (t.flow || {})['24h'] || {}, v = (a.buy || 0) + (a.sell || 0);
  if (!(t.liquidity > 0) || !(v > 0) || !(t.volRaw > 0)) return null;
  const turn = t.volRaw / t.liquidity, bal = Math.abs(a.buy - a.sell) / v;
  return turn >= 5 && bal < 0.01 ? { turn: +turn.toFixed(1), bal: +(bal * 100).toFixed(2) } : null;
};

export function potential(t) {
  const h = t.hist, p = {};
  p.crit = (t.score || 0) + (t.strictScore || 0);                         // 20
  p.vol = t.futVol7ToMc == null ? 0 : cl(t.futVol7ToMc, 0, 1) * 20;       // 20: Futures 7d avg volume / MC, full at 100%
  p.rec = h && h.last > h.sma7 ? cl(h.fromLow30 / 100, 0, 1) * 20 : 0;   // 20: above the 30d low, full at +100%
  p.mom = h && h.ch30 != null ? cl(h.ch30 / 100, 0, 1) * 15 : 0;         // 15: 30d return, full at +100%
  p.sig = 5 * (!!(h && h.volWake) + !!(h && h.testPump) + !!(t.futOnboard && Date.now() - t.futOnboard <= 120 * 864e5)); // 15
  p.conc = t.top10 == null ? 0 : cl((t.top10 - 30) / 50, 0, 1) * 5;      // 5
  p.unl = t.circRatio == null ? 1.5 : cl((t.circRatio - 0.3) / 0.6, 0, 1) * 5; // 5
  if (t.wash) p.wash = -10;                                               // penalty: likely wash / points-farming volume
  for (const k in p) p[k] = +p[k].toFixed(1);
  return { s: Math.max(0, Math.round(Object.values(p).reduce((a, b) => a + b, 0))), p };
}

// pumped before = a big pump-and-crash: a ≥ 5x run within 30 days and the price now below 40% of that peak (criterion 5 fails).
// A current run-up is momentum, not "pumped before". null = no price history.
export const pumpedBefore = (t) => (!t.hist ? null : !!(t.hist.fame && t.hist.last < t.hist.fame.peak * RULES.crashKeep));

// Top 6 candidates: core criteria 1–5 all pass (Alpha, Futures, no Spot, no Korean listing, no pump-and-crash),
// ≥ 14 days of prices, MC < $300M.
// v1.2 gate (owner 13/12): a coin already up more than 50% over 7 days has run; keep it out of Top 6
export const ran7 = (t) => t.hist && t.hist.ch7 != null && t.hist.ch7 > 50;
// every coin that passes the Top 6 gate, best score first; Top 6 is the first six, #7-#12 are shown in the "Also watch" strip
export const ranked = (tokens) => tokens
  .filter((t) => ['c1', 'c2', 'c3', 'c4', 'c5'].every((k) => t.checks[k].s === 'pass') && pumpedBefore(t) === false && t.hist.days >= 14 && (t.mc || 0) < 3e8 && !ran7(t))
  .sort((a, b) => b.pot.s - a.pot.s).map((t) => t.alphaId);
export const top5 = (tokens) => ranked(tokens).slice(0, 6); // Top 6 since 13/12 (owner); key name kept for the data format

// ---- main scan -------------------------------------------------------
export async function scan(f = fetch, opts = {}) {
  const started = Date.now();
  const status = {};
  const tryGet = async (key, url, alt) => {
    try { const j = await getJSON(f, url); status[key] = 'ok'; return j; }
    catch (e) {
      if (alt) { try { const j = await getJSON(f, alt); status[key] = 'ok (mirror)'; return j; } catch (e2) { } }
      status[key] = 'error: ' + e.message; return null;
    }
  };
  const [alpha, fInfo, fTick, spot, upbit, bithumb, coinone, korbit, fFund, gopax, fFundInfo, bybit, okx, bitget, coinbase] = await Promise.all([
    tryGet('alphaList', SOURCES.alphaList),
    tryGet('futuresInfo', SOURCES.futuresInfo),
    tryGet('futuresTicker', SOURCES.futuresTicker),
    tryGet('spotInfo', SOURCES.spotInfo, SOURCES.spotInfoAlt),
    tryGet('upbit', SOURCES.upbit),
    tryGet('bithumb', SOURCES.bithumb),
    tryGet('coinone', SOURCES.coinone),
    tryGet('korbit', SOURCES.korbit),
    tryGet('futuresFunding', SOURCES.futuresFunding),
    tryGet('gopax', SOURCES.gopax),
    tryGet('futuresFundingInfo', SOURCES.futuresFundingInfo),
    tryGet('bybit', SOURCES.bybit), tryGet('okx', SOURCES.okx), tryGet('bitget', SOURCES.bitget), tryGet('coinbase', SOURCES.coinbase),
  ]);
  if (!alpha || !alpha.data) throw new Error('Could not load the Binance Alpha token list');

  const fut = new Map(); // stripped base → [symbols]
  const onboard = new Map(); // futures symbol → onboardDate (ms)
  if (fInfo) for (const s of fInfo.symbols) {
    if (s.contractType === 'PERPETUAL' && s.status === 'TRADING' && s.quoteAsset === 'USDT') {
      const b = strip(s.baseAsset); if (!fut.has(b)) fut.set(b, []); fut.get(b).push(s.symbol); onboard.set(s.symbol, +s.onboardDate || null);
    }
  }
  const fVol = new Map(); if (fTick) for (const t of fTick) fVol.set(t.symbol, +t.quoteVolume);
  const fRate = new Map(), mark = new Map();
  if (Array.isArray(fFund)) for (const t of fFund) { fRate.set(t.symbol, +t.lastFundingRate); mark.set(t.symbol, +t.markPrice); }
  const fInt = new Map(); if (Array.isArray(fFundInfo)) for (const t of fFundInfo) fInt.set(t.symbol, +t.fundingIntervalHours);
  const spotSet = new Set(); if (spot) for (const s of spot.symbols) if (s.status === 'TRADING') spotSet.add(s.baseAsset.toUpperCase());
  const kr = { Upbit: new Set(), Bithumb: new Set(), Coinone: new Set(), Korbit: new Set(), Gopax: new Set() };
  if (upbit) for (const m of upbit) kr.Upbit.add(m.market.split('-')[1].toUpperCase());
  if (bithumb && bithumb.data) for (const k of Object.keys(bithumb.data)) if (k !== 'date') kr.Bithumb.add(k.toUpperCase());
  if (coinone && coinone.markets) for (const m of coinone.markets) kr.Coinone.add(String(m.target_currency).toUpperCase());
  if (Array.isArray(gopax)) for (const m of gopax) kr.Gopax.add(String(m.baseAsset || '').toUpperCase());
  if (korbit && korbit.data) for (const m of korbit.data) kr.Korbit.add(String(m.symbol || '').split('_')[0].toUpperCase());

  const other = { Bybit: new Set(), OKX: new Set(), Bitget: new Set(), Coinbase: new Set() };
  if (bybit && bybit.result) for (const m of bybit.result.list) if (m.status === 'Trading') other.Bybit.add(strip(m.baseCoin));
  if (okx && okx.data) for (const m of okx.data) if (m.state === 'live' && /-USDT-SWAP$/.test(m.instId)) other.OKX.add(strip(m.instId.split('-')[0]));
  if (bitget && bitget.data) for (const m of bitget.data) if (m.symbolStatus === 'normal') other.Bitget.add(strip(m.baseCoin));
  if (Array.isArray(coinbase)) for (const m of coinbase) if (m.status === 'online') other.Coinbase.add(String(m.base_currency).toUpperCase());
  // stocks / real-world assets are not crypto tokens: leave them out
  const live = alpha.data.filter((x) => !x.offline && !x.fullyDelisted && !x.stockState && x.rwaInfo == null);
  const tick = (x) => (x.cexCoinName || x.symbol).toUpperCase();
  // #1 = largest market cap among all live Alpha tokens
  const mcRank = new Map([...live].filter((x) => num(x.marketCap)).sort((a, b) => num(b.marketCap) - num(a.marketCap)).map((x, i) => [x.alphaId, i + 1]));
  const pool0 = live.filter((x) => fut.has(tick(x)) || fut.has(x.symbol.toUpperCase()));

  const limit = opts.limit || pool0.length;
  const details = await pool(pool0.slice(0, limit), opts.concurrency || 8, async (x) => {
    const fs0 = (fut.get(tick(x)) || fut.get(x.symbol.toUpperCase()) || [])[0];
    const [kl, info, oi, ls, oih, fk7] = await Promise.all([
      getJSON(f, `${SOURCES.alphaKlines}?symbol=${x.alphaId}USDT&interval=1d&limit=1000`).catch((e) => ({ error: e.message })),
      getJSON(f, `${SOURCES.alphaTokenInfo}?chainId=${x.chainId}&contractAddress=${x.contractAddress}`).catch((e) => ({ error: e.message })),
      fs0 ? getJSON(f, `${SOURCES.futuresOI}?symbol=${fs0}`).catch(() => null) : null,
      fs0 ? getJSON(f, `${SOURCES.futuresLS}?symbol=${fs0}&period=4h&limit=1`).catch(() => null) : null,
      fs0 ? getJSON(f, `${SOURCES.futuresOIHist}?symbol=${fs0}&period=1d&limit=4`).catch(() => null) : null,
      fs0 ? getJSON(f, `${SOURCES.futuresKlines}?symbol=${fs0}&interval=1d&limit=8`).catch(() => null) : null,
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
    return { kl: rows, histSrc, info: info && info.data, oi: oi && oi.openInterest != null ? +oi.openInterest : null, ls: Array.isArray(ls) && ls[0] ? +ls[0].longShortRatio : null, oih: Array.isArray(oih) ? oih : null, fk7: Array.isArray(fk7) ? fk7.slice(0, -1) : null }; // drop today's partial candle
  });

  const tokens = pool0.slice(0, limit).map((x, i) => {
    const d = details[i] || {};
    const sym = tick(x);
    const futSyms = fut.get(sym) || fut.get(x.symbol.toUpperCase()) || [];
    const futVol = futSyms.reduce((s, k) => s + (fVol.get(k) || 0), 0);
    const mc = num(x.marketCap), volRaw = num(x.volume24h), mul = num(x.mulPoint) || 1;
    const vol = volRaw === null ? null : volRaw / mul; // x2/x4 points tokens attract farm volume: discount it
    const info = d.info || {};
    const circ = num(info.circulatingSupply ?? x.circulatingSupply);
    const maxS = Math.max(num(info.allChainMaxSupply) || 0, num(x.totalSupply) || 0, num(info.totalSupply) || 0) || null;
    const circRatio = circ && maxS ? circ / maxS : null;
    const top10 = num(info.top10HoldersPercentage);
    const hist = Array.isArray(d.kl) && d.kl.length ? analyseKlines(d.kl) : null;
    const krOn = Object.entries(kr).filter(([, s]) => s.has(sym) || s.has(x.symbol.toUpperCase())).map(([k]) => k);
    const volToMc = mc && vol !== null ? vol / mc : null;
    const fr = futSyms.length && fRate.has(futSyms[0]) ? fRate.get(futSyms[0]) : null;
    const futVol7 = d.fk7 && d.fk7.length ? d.fk7.reduce((a, r) => a + +r[7], 0) / d.fk7.length : null;
    const futVol7ToMc = futVol7 != null && mc ? futVol7 / mc : null;
    const mp = futSyms.length ? mark.get(futSyms[0]) : null;
    const C = (s) => ({ s });
    const checks = {
      c1: C('pass'),
      c2: C(futSyms.length ? 'pass' : 'fail'),
      c3: C(!spot ? 'unk' : spotSet.has(sym) ? 'fail' : 'pass'),
      c4: C(krOn.length ? 'fail' : 'pass'),
      c5: C(!hist ? 'unk' : pumpedBefore({ hist }) ? 'fail' : 'pass'),
      c6: C(mc === null ? 'unk' : mc >= RULES.mcMin && mc <= RULES.mcMax ? 'pass' : 'fail'),
      c7: C(futVol7ToMc === null ? 'unk' : futVol7ToMc >= RULES.volToMc ? 'pass' : 'fail'),
      c8: C(!hist ? 'unk' : hist.recovering ? 'pass' : 'fail'),
      c9: C(circRatio === null ? 'unk' : circRatio >= RULES.unlockOk ? 'pass' : circRatio < RULES.unlockBad ? 'fail' : 'unk'),
      c10: C(top10 === null ? 'unk' : top10 >= RULES.top10Min ? 'pass' : 'fail'),
    };
    const score = Object.values(checks).filter((c) => c.s === 'pass').length;
    const tk = {
      symbol: x.symbol, ticker: sym, name: x.name, chain: x.chainName, chainId: x.chainId, contract: x.contractAddress,
      alphaId: x.alphaId, icon: x.iconUrl, price: num(x.price), mc, fdv: num(x.fdv), vol24h: vol, futVol24h: futVol,
      liquidity: num(x.liquidity), holders: num(x.holders), listingTime: x.listingTime, ch24h: num(x.percentChange24h),
      circRatio, top10, volToMc, futVol7, futVol7ToMc, mcRank: mcRank.get(x.alphaId) || null, krOn, futSyms, checks, score, hist, histSrc: d.histSrc || null,
      funding: fr, // raw last funding rate per interval (0.0001 = 0.01%)
      oiUsd: d.oi != null && mp ? d.oi * mp : null,
      lsRatio: d.ls,
      futOnboard: futSyms.length ? onboard.get(futSyms[0]) : null,
      smartMoneyHolders: num(info.smartMoneyHolders), kolHolders: num(info.kolHolders),
      kolHoldingPercent: num(info.kolHoldingPercent), bnUniqueHolders: num(info.bnUniqueHolders),
      // *HoldingPercent fields are already percents 0–100 (checked: dev max 100, bundler up to 35)
      hold: Object.fromEntries(['devHoldingPercent', 'insiderHoldingPercent', 'sniperHoldingPercent', 'bundlerHoldingPercent', 'bundlerHolders',
        'bnHoldingPercent', 'bnUniqueHolders', 'kycHolderCount', 'smartMoneyHoldingPercent', 'smartMoneyHolders', 'kolHoldingPercent', 'kolHolders',
        'proHoldingPercent', 'proHolders', 'newWalletHoldingPercent', 'newWalletHolders', 'fomoHoldingPercent', 'fomoHolders'].map((k) => [k, num(info[k])])),
      volRaw, mulPoint: mul, count24h: num(x.count24h), avgTrade: num(x.count24h) ? volRaw / num(x.count24h) : null,
      alphaScore: num(x.score), hotTag: !!x.hotTag, delistWatch: !!(x.offsell || x.cexOffDisplay),
      fundingHours: futSyms.length ? fInt.get(futSyms[0]) || 8 : null,
      flow: Object.fromEntries(['24h', '4h', '1h'].map((w) => [w, { buy: num(info['volume' + w + 'Buy']), sell: num(info['volume' + w + 'Sell']), nBuy: num(info['count' + w + 'Buy']), nSell: num(info['count' + w + 'Sell']), bnNet: num(info['volume' + w + 'NetBinance']), bnVol: num(info['volume' + w + 'Binance']) }])),
      ch1h: num(info.percentChange1h), ch4h: num(info.percentChange4h),
      bnAvgBuy: num(info.bnAvgBuyPrice), bnAvgSell: num(info.bnAvgSellPrice), bnTraders: num(info.bnTraders),
      ...oiChange(d.oih),
      gap: (() => { const g = mp && num(x.price) ? (mp / futMult(futSyms[0]) / num(x.price) - 1) * 100 : null; return g !== null && Math.abs(g) < 50 ? +g.toFixed(2) : null; })(), // futures mark vs on-chain Alpha price; ≥50% means a ticker mismatch, not a gap
      alsoOn: Object.entries(other).filter(([, s]) => s.has(sym) || s.has(x.symbol.toUpperCase())).map(([k]) => k),
      supplyDiff: (() => { const cmc = d.oih && d.oih.length ? num(d.oih[d.oih.length - 1].CMCCirculatingSupply) : null; return cmc && circ ? +((circ / cmc - 1) * 100).toFixed(1) : null; })(),
      errors: [!d.kl && 'klines', !d.info && 'info'].filter(Boolean),
    };
    const st = strictChecks(tk, started);
    tk.strict = st.checks; tk.strictScore = st.score; tk.total = score + st.score;
    tk.early = earlyMoney(tk); tk.wash = washFlag(tk);
    tk.pot = potential(tk);
    return tk;
  });
  tokens.sort((a, b) => b.total - a.total || (b.volToMc || 0) - (a.volToMc || 0));
  similarity(tokens);
  // upcoming / fresh TGE and airdrop tokens (any Alpha token, not only the Futures pool)
  const tge = live.filter((x) => (x.onlineTge || x.onlineAirdrop) && x.listingTime > started - 30 * 864e5)
    .map((x) => ({ symbol: x.symbol, name: x.name, chain: x.chainName, icon: x.iconUrl, listingTime: x.listingTime, tge: !!x.onlineTge, airdrop: !!x.onlineAirdrop, price: num(x.price), mc: num(x.marketCap), ch24h: num(x.percentChange24h), holders: num(x.holders), futures: fut.has(tick(x)) }))
    .sort((a, b) => b.listingTime - a.listingTime);

  return {
    updatedAt: new Date().toISOString(), tookMs: Date.now() - started, status, rules: RULES, sources: SOURCES,
    counts: { alphaAll: alpha.data.length, alphaLive: live.length, onFutures: pool0.length, scanned: tokens.length, full: tokens.filter((t) => t.score === 10).length, strict8: tokens.filter((t) => t.strictScore >= 8).length },
    top5: top5(tokens), next: ranked(tokens).slice(6, 12),
    sinceStats: sinceStats(tokens),
    tge,
    tokens,
  };
}

const futMult = (s) => (/^1000000/.test(s) || /^1M/.test(s) ? 1e6 : /^1000/.test(s) ? 1e3 : 1);

// OI change over 24h and 3 days from daily openInterestHist rows (oldest first)
export function oiChange(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return { oiCh1d: null, oiCh3d: null };
  const v = rows.map((r) => +r.sumOpenInterestValue), n = v.length - 1, ch = (k) => (n - k >= 0 && v[n - k] > 0 ? +((v[n] / v[n - k] - 1) * 100).toFixed(1) : null);
  return { oiCh1d: ch(1), oiCh3d: ch(3) };
}

// "Looks like" score: distance of each token's current price shape to the pre-pump shape of every hall-of-fame coin.
// Uses only fields known at both times (from ATH, 7d/30d change, 14d range); 100 = identical shape.
export function similarity(tokens) {
  const ref = tokens.filter((t) => t.hist && t.hist.fame && t.hist.fame.pre).map((t) => ({ sym: t.symbol, p: t.hist.fame.pre }));
  const K = [['fromAth', 40], ['ch7', 30], ['ch30', 60], ['range14', 40]];
  const dist = (a, b) => { let s = 0, n = 0; for (const [k, sc] of K) if (a[k] != null && b[k] != null) { s += Math.min(1, Math.abs(a[k] - b[k]) / sc) ** 2; n++; } return n >= 3 ? Math.sqrt(s / n) : null; };
  for (const t of tokens) {
    let best = null;
    if (t.hist && t.hist.shape) for (const r of ref) if (r.sym !== t.symbol) { const dd = dist(t.hist.shape, r.p); if (dd !== null && (!best || dd < best.d)) best = { d: dd, sym: r.sym }; }
    t.like = best ? { score: Math.round((1 - best.d) * 100), sym: best.sym } : null;
  }
}

// median return by days since Alpha listing, and the share of coins up
export function sinceStats(tokens) {
  const out = {};
  for (const n of [1, 7, 14, 30]) {
    const a = tokens.map((t) => t.hist && t.hist.since && t.hist.since[n]).filter((v) => v != null).sort((x, y) => x - y);
    out[n] = a.length ? { n: a.length, median: a[Math.floor(a.length / 2)], up: Math.round((a.filter((v) => v > 0).length / a.length) * 100) } : null;
  }
  return out;
}

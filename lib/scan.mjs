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
  spotInfo: 'https://api.binance.com/api/v3/exchangeInfo?permissions=SPOT',
  spotInfoAlt: 'https://data-api.binance.vision/api/v3/exchangeInfo?permissions=SPOT',
  upbit: 'https://api.upbit.com/v1/market/all',
  bithumb: 'https://api.bithumb.com/public/ticker/ALL_KRW',
  coinone: 'https://api.coinone.co.kr/public/v2/markets/KRW',
  korbit: 'https://api.korbit.co.kr/v2/currencyPairs',
  gopax: 'https://api.gopax.co.kr/trading-pairs',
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
  const daysSinceLow = Math.round((last.t - low30.t) / 864e5);
  res.recovering = d.length >= 10 && last.c >= low30.l * (1 + RULES.recoverFromLow) && last.c > sma7 && daysSinceLow >= 2;
  res.spark = d.slice(-60).map((x) => x.c);
  // volume trend: last 3 days vs the 30 days before them (quote volume)
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x.qv, 0) / a.length : 0);
  const v3 = avg(d.slice(-3)), v30 = avg(d.slice(-33, -3));
  res.volTrend = d.length >= 10 && v30 > 0 ? +(v3 / v30).toFixed(2) : null;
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
  res.close7ago = ago(7);
  res.range14 = d.length >= 14 && Math.min(...c14) > 0 ? +((Math.max(...c14) / Math.min(...c14) - 1) * 100).toFixed(1) : null;
  return res;
}

// ---- "potential" score: a transparent 0–100 ranking, not a price forecast ----
// Parts (raw points): criteria 40 (2 per criterion of 20), volume/MC 15, rebound 15,
// room to ATH 10, unlock risk 10, top-10 concentration 10.
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
export function potential(t) {
  const h = t.hist, p = {};
  p.crit = ((t.score || 0) + (t.strictScore || 0)) * 2;
  p.vol = t.volToMc == null ? 0 : cl(t.volToMc, 0, 1) * 15;
  p.rec = h && h.last > h.sma7 ? cl(h.fromLow30 / 60, 0, 1) * 15 : 0;
  p.room = h ? cl(-h.fromAth / 80, 0, 1) * 10 : 0;
  p.unl = t.circRatio == null ? 3 : cl((t.circRatio - 0.3) / 0.6, 0, 1) * 10;
  p.conc = t.top10 == null ? 0 : cl((t.top10 - 30) / 50, 0, 1) * 10;
  for (const k in p) p[k] = +p[k].toFixed(1);
  return { s: Math.round(Object.values(p).reduce((a, b) => a + b, 0)), p };
}

// Top 5 candidates: no Spot, no Korean listing, ≥ 14 days of prices, MC < $300M.
export const top5 = (tokens) => tokens
  .filter((t) => t.checks.c3.s === 'pass' && t.checks.c4.s === 'pass' && t.hist && t.hist.days >= 14 && (t.mc || 0) < 3e8)
  .sort((a, b) => b.pot.s - a.pot.s).slice(0, 5).map((t) => t.alphaId);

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
  const [alpha, fInfo, fTick, spot, upbit, bithumb, coinone, korbit, fFund, gopax, fFundInfo] = await Promise.all([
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

  // stocks / real-world assets are not crypto tokens: leave them out
  const live = alpha.data.filter((x) => !x.offline && !x.fullyDelisted && !x.stockState && x.rwaInfo == null);
  const tick = (x) => (x.cexCoinName || x.symbol).toUpperCase();
  const pool0 = live.filter((x) => fut.has(tick(x)) || fut.has(x.symbol.toUpperCase()));

  const limit = opts.limit || pool0.length;
  const details = await pool(pool0.slice(0, limit), opts.concurrency || 8, async (x) => {
    const fs0 = (fut.get(tick(x)) || fut.get(x.symbol.toUpperCase()) || [])[0];
    const [kl, info, oi, ls] = await Promise.all([
      getJSON(f, `${SOURCES.alphaKlines}?symbol=${x.alphaId}USDT&interval=1d&limit=1000`).catch((e) => ({ error: e.message })),
      getJSON(f, `${SOURCES.alphaTokenInfo}?chainId=${x.chainId}&contractAddress=${x.contractAddress}`).catch((e) => ({ error: e.message })),
      fs0 ? getJSON(f, `${SOURCES.futuresOI}?symbol=${fs0}`).catch(() => null) : null,
      fs0 ? getJSON(f, `${SOURCES.futuresLS}?symbol=${fs0}&period=4h&limit=1`).catch(() => null) : null,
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
    return { kl: rows, histSrc, info: info && info.data, oi: oi && oi.openInterest != null ? +oi.openInterest : null, ls: Array.isArray(ls) && ls[0] ? +ls[0].longShortRatio : null };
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
    const mp = futSyms.length ? mark.get(futSyms[0]) : null;
    const C = (s) => ({ s });
    const checks = {
      c1: C('pass'),
      c2: C(futSyms.length ? 'pass' : 'fail'),
      c3: C(!spot ? 'unk' : spotSet.has(sym) ? 'fail' : 'pass'),
      c4: C(krOn.length ? 'fail' : 'pass'),
      c5: C(!hist ? 'unk' : hist.pumps.length ? 'fail' : 'pass'),
      c6: C(mc === null ? 'unk' : mc >= RULES.mcMin && mc <= RULES.mcMax ? 'pass' : 'fail'),
      c7: C(volToMc === null ? 'unk' : volToMc >= RULES.volToMc ? 'pass' : 'fail'),
      c8: C(!hist ? 'unk' : hist.recovering ? 'pass' : 'fail'),
      c9: C(circRatio === null ? 'unk' : circRatio >= RULES.unlockOk ? 'pass' : circRatio < RULES.unlockBad ? 'fail' : 'unk'),
      c10: C(top10 === null ? 'unk' : top10 >= RULES.top10Min ? 'pass' : 'fail'),
    };
    const score = Object.values(checks).filter((c) => c.s === 'pass').length;
    const tk = {
      symbol: x.symbol, ticker: sym, name: x.name, chain: x.chainName, chainId: x.chainId, contract: x.contractAddress,
      alphaId: x.alphaId, icon: x.iconUrl, price: num(x.price), mc, fdv: num(x.fdv), vol24h: vol, futVol24h: futVol,
      liquidity: num(x.liquidity), holders: num(x.holders), listingTime: x.listingTime, ch24h: num(x.percentChange24h),
      circRatio, top10, volToMc, krOn, futSyms, checks, score, hist, histSrc: d.histSrc || null,
      funding: fr, // raw last funding rate per interval (0.0001 = 0.01%)
      oiUsd: d.oi != null && mp ? d.oi * mp : null,
      lsRatio: d.ls,
      futOnboard: futSyms.length ? onboard.get(futSyms[0]) : null,
      smartMoneyHolders: num(info.smartMoneyHolders), kolHolders: num(info.kolHolders),
      kolHoldingPercent: num(info.kolHoldingPercent), bnUniqueHolders: num(info.bnUniqueHolders),
      // *Percent fields are fractions 0–1 (top10 is already a percent)
      hold: Object.fromEntries(['devHoldingPercent', 'insiderHoldingPercent', 'sniperHoldingPercent', 'bundlerHoldingPercent', 'bundlerHolders',
        'bnHoldingPercent', 'bnUniqueHolders', 'kycHolderCount', 'smartMoneyHoldingPercent', 'smartMoneyHolders', 'kolHoldingPercent', 'kolHolders',
        'proHoldingPercent', 'proHolders', 'newWalletHoldingPercent', 'newWalletHolders', 'fomoHoldingPercent', 'fomoHolders'].map((k) => [k, num(info[k])])),
      volRaw, mulPoint: mul, count24h: num(x.count24h), avgTrade: num(x.count24h) ? volRaw / num(x.count24h) : null,
      alphaScore: num(x.score), hotTag: !!x.hotTag, delistWatch: !!(x.offsell || x.cexOffDisplay),
      fundingHours: futSyms.length ? fInt.get(futSyms[0]) || 8 : null,
      errors: [!d.kl && 'klines', !d.info && 'info'].filter(Boolean),
    };
    const st = strictChecks(tk, started);
    tk.strict = st.checks; tk.strictScore = st.score; tk.total = score + st.score;
    tk.pot = potential(tk);
    return tk;
  });
  tokens.sort((a, b) => b.total - a.total || (b.volToMc || 0) - (a.volToMc || 0));

  return {
    updatedAt: new Date().toISOString(), tookMs: Date.now() - started, status, rules: RULES, sources: SOURCES,
    counts: { alphaAll: alpha.data.length, alphaLive: live.length, onFutures: pool0.length, scanned: tokens.length, full: tokens.filter((t) => t.score === 10).length, strict8: tokens.filter((t) => t.strictScore >= 8).length },
    top5: top5(tokens),
    tokens,
  };
}

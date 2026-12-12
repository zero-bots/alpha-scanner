// Shared squeeze model: daily features (no look-ahead), signal rules and the gate. Used by analyze.mjs (research)
// and squeeze-daily.mjs (the site's Squeeze Top 5). Change here = change both, so the published backtest matches the live list.
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

// x = { d: [{k,o,h,l,c,qv,fr,av}] daily Futures candles from the first one, circ: circulating supply }
export function feat(x, i) {
  const d = x.d; if (i < 60) return null;
  const c = d[i].c, w30 = d.slice(i - 29, i + 1), w7 = d.slice(i - 6, i + 1), prev = d.slice(i - 59, i - 29);
  const ath = Math.max(...d.slice(0, i + 1).map((z) => z.h)), low30 = Math.min(...w30.map((z) => z.l)), hi30 = Math.max(...w30.map((z) => z.h));
  const athIdx = d.findIndex((z) => z.h === ath);
  const vol7 = avg(w7.map((z) => z.qv)), volPrev = avg(prev.map((z) => z.qv));
  const fr7 = w7.map((z) => z.fr).filter((v) => v != null), fr14 = d.slice(i - 13, i + 1).map((z) => z.fr).filter((v) => v != null);
  const av7 = w7.map((z) => z.av).filter((v) => v != null);
  let test = false; for (let j = i - 29; j <= i; j++) if (d[j].h / d[j - 1].c >= 1.3) test = true;
  const mc = x.circ ? c * x.circ : null;
  return {
    ch7: c / d[i - 7].c - 1, // 7-day change (v1.2 gate: no coin already up more than 50%)
    age: i, // days since the Futures listing (first candle)
    dd: c / ath - 1, // drawdown from ATH
    sinceAth: i - athIdx,
    range30: hi30 / low30, // how wide the last 30 days were
    up30: c / low30 - 1, // bounce off the 30-day low
    aboveSma7: c > avg(w7.map((z) => z.c)),
    volRatio: volPrev ? vol7 / volPrev : null, // last 7d volume vs the 30 days before that
    fr7: fr7.length ? avg(fr7) : null,
    negShare14: fr14.length ? fr14.filter((v) => v < 0).length / fr14.length : null,
    futSpot: av7.length && avg(av7) > 0 ? vol7 / avg(av7) : null, // futures volume ÷ Alpha (spot) volume
    // price parts of the site's potential score (lib/scan.mjs potential): vol 20 + rebound 20 + momentum 15
    sp: (() => { const cl = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = (v) => Math.round(v * 10) / 10, ch30 = (c / d[i - 30].c - 1) * 100;
      return { vol: r1(mc ? cl(vol7 / mc, 0, 1) * 20 : 0), rec: r1(c > avg(w7.map((z) => z.c)) ? cl(c / low30 - 1, 0, 1) * 20 : 0), mom: r1(cl(ch30 / 100, 0, 1) * 15) }; })(),
    crashed: (() => { let peak = 0; for (let k = 1; k <= i; k++) for (let j = Math.max(0, k - 30); j < k; j++) if (d[j].l > 0 && d[k].h / d[j].l >= 5) peak = Math.max(peak, d[k].h); return peak > 0 && c < peak * 0.4; })(),
    test,
    phase: c >= low30 * 2 && c >= hi30 * 0.8 ? 'squeeze' : hi30 / low30 >= 2.5 && c <= hi30 * 0.7 ? 'distribution' : test ? 'test' : 'washout',
    mc,
    volMc: mc ? vol7 / mc : null,
  };
}

export const RULES = {
  deepWashout: (f) => f.dd <= -0.6,
  flatBase: (f) => f.range30 <= 1.8,
  volDry: (f) => f.volRatio != null && f.volRatio < 0.7,
  volWake: (f) => f.volRatio != null && f.volRatio >= 1.5,
  fundNeg: (f) => f.fr7 != null && f.fr7 < 0,
  fundDeepNeg: (f) => f.fr7 != null && f.fr7 <= -0.0003,
  shortsCrowded: (f) => f.negShare14 != null && f.negShare14 >= 0.6,
  youngPerp: (f) => f.age <= 120,
  futLed: (f) => f.futSpot != null && f.futSpot >= 10,
  breakout: (f) => f.aboveSma7 && f.up30 >= 0.3,
  testPump: (f) => f.test,
  smallMc: (f) => f.mc != null && f.mc <= 60e6,
  midMc: (f) => f.mc != null && f.mc > 10e6 && f.mc <= 150e6,
  hotVol: (f) => f.volMc != null && f.volMc >= 0.5,
};
export const gate = (f) => !f.crashed && f.phase !== 'distribution' && f.phase !== 'squeeze' && f.mc != null && f.mc >= 3e6 && f.mc <= 300e6;
// v1.2: also keep out coins already up more than 50% over the last 7 days (owner decision 13/12)
export const ran7 = (f) => f.ch7 > 0.5;
export const siteScore = (f) => Math.round((f.sp.vol + f.sp.rec + f.sp.mom) * 10) / 10;
// formula v1.1: price score + 5 points each for volume waking up, a test pump and a Futures listing ≤ 120 days old (max 70)
export const v11Score = (f) => Math.round((siteScore(f) + 5 * (!!RULES.volWake(f) + !!RULES.testPump(f) + !!RULES.youngPerp(f))) * 10) / 10;
export const scoreOf = (f, W) => Object.entries(RULES).reduce((s, [n, fn]) => s + (W[n] && fn(f) ? W[n] : 0), 0);

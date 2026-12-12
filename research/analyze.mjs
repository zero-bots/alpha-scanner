// Squeeze research: finds ≥5x pumps on Binance Futures daily candles of every Alpha coin, measures what happened
// before / during / after, tests which pre-pump signals raise the odds (lift), then backtests a Top 5 walk-forward.
// Input: research/.cache (collect.mjs). Output: research/results.json. Run: node research/analyze.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const C = new URL('./.cache/', import.meta.url), DAY = 864e5, H = 30;
const scan = JSON.parse(readFileSync(new URL('scan.json', C)));
const CASES = ['MYX', 'RIVER', 'AIA', 'RAVE', 'LAB', 'AKE', 'BTW', 'BTR', 'COAI', 'EVAA'];
const mult = (s) => (/^1000000|^1M/.test(s) ? 1e6 : /^1000/.test(s) ? 1e3 : 1);
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
const r2 = (v, k = 2) => (v == null || !isFinite(v) ? null : +v.toFixed(k));

// ---- load one coin into a daily series --------------------------------------------------------------------
function load(t) {
  let raw; try { raw = JSON.parse(readFileSync(new URL(`${t.symbol.replace(/[^\w]/g, '_')}.json`, C))); } catch { return null; }
  if (!raw.fk.length) return null;
  const m = mult(raw.fut);
  const fund = new Map(); // day -> [rates]
  for (const [ts, r] of raw.fund) { const k = Math.floor(ts / DAY); if (!fund.has(k)) fund.set(k, []); fund.get(k).push(r); }
  const av = new Map(raw.ak.map((x) => [Math.floor(+x[0] / DAY), +x[7] || +x[5] * +x[4]]));
  const d = raw.fk.map((x) => { const k = Math.floor(x[0] / DAY), f = fund.get(k); return { k, o: x[1] / m, h: x[2] / m, l: x[3] / m, c: x[4] / m, qv: +x[7], fr: f ? avg(f) : null, frN: f ? f.length : 0, av: av.get(k) ?? null }; });
  const circ = t.mc && t.price ? t.mc / t.price : null;
  return { t, d, circ };
}
const coins = scan.tokens.map(load).filter(Boolean);

// ---- features at day i, using only days ≤ i -------------------------------------------------------------
function feat(x, i) {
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
    sitePrice: (() => { const cl = (v, a, b) => Math.max(a, Math.min(b, v)); const ch30 = (c / d[i - 30].c - 1) * 100;
      return (mc ? cl(vol7 / mc, 0, 1) * 20 : 0) + (c > avg(w7.map((z) => z.c)) ? cl((c / low30 - 1), 0, 1) * 20 : 0) + cl(ch30 / 100, 0, 1) * 15; })(),
    crashed: (() => { let peak = 0; for (let k = 1; k <= i; k++) for (let j = Math.max(0, k - 30); j < k; j++) if (d[j].l > 0 && d[k].h / d[j].l >= 5) peak = Math.max(peak, d[k].h); return peak > 0 && c < peak * 0.4; })(),
    test,
    phase: c >= low30 * 2 && c >= hi30 * 0.8 ? 'squeeze' : hi30 / low30 >= 2.5 && c <= hi30 * 0.7 ? 'distribution' : test ? 'test' : 'washout',
    mc,
    volMc: mc ? vol7 / mc : null,
  };
}
const fwd = (d, i) => { if (i + H >= d.length) return null; return Math.max(...d.slice(i + 1, i + 1 + H).map((z) => z.h)) / d[i].c; };

// ---- 1. pump events (≥5x from a low to a high within 30 days) -------------------------------------------
const events = [];
for (const x of coins) {
  const d = x.d; let i = 1;
  while (i < d.length) {
    let best = null;
    for (let p = i; p < Math.min(d.length, i + H); p++) if (d[p].h / d[i].l >= 5 && (!best || d[p].h > d[best].h)) best = p;
    if (best == null) { i++; continue; }
    // the low that started it: lowest low in the 30 days before the peak
    let s = best; for (let j = Math.max(0, best - H); j <= best; j++) if (d[j].l < d[s].l) s = j;
    let p = best; while (p + 1 < d.length && p + 1 <= s + 45 && d[p + 1].h > d[p].h) p++; // let the run finish
    const after = d.slice(p + 1, p + 31), f = feat(x, s);
    const pre = d.slice(Math.max(0, s - 60), s), run = d.slice(s, p + 1);
    const frRun = run.map((z) => z.fr).filter((v) => v != null);
    events.push({
      sym: x.t.symbol, start: new Date(d[s].k * DAY).toISOString().slice(0, 10), peak: new Date(d[p].k * DAY).toISOString().slice(0, 10),
      gain: r2(d[p].h / d[s].l, 1), days: p - s, futAge: s,
      ddBefore: f ? r2(f.dd * 100, 0) : null, range30: f ? r2(f.range30) : null, volRatio: f ? r2(f.volRatio) : null,
      fr7Before: f && f.fr7 != null ? r2(f.fr7 * 100, 4) : null, negShare14: f ? r2(f.negShare14) : null, test: f ? f.test : null,
      futSpot: f ? r2(f.futSpot, 1) : null, mcStart: x.circ ? Math.round(d[s].l * x.circ) : null,
      frRunMin: frRun.length ? r2(Math.min(...frRun) * 100, 4) : null, frRunAvg: frRun.length ? r2(avg(frRun) * 100, 4) : null,
      volMultRun: avg(pre.map((z) => z.qv)) ? r2(avg(run.map((z) => z.qv)) / avg(pre.map((z) => z.qv)), 1) : null,
      after30: after.length ? r2((Math.min(...after.map((z) => z.l)) / d[p].h - 1) * 100, 0) : null,
      case: CASES.includes(x.t.symbol),
    });
    i = p + H;
  }
}

// ---- 2. lift of each pre-pump signal over every coin-day --------------------------------------------------
const RULES = {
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
const rows = [];
for (const x of coins) for (let i = 60; i < x.d.length; i++) { const y = fwd(x.d, i); if (y == null) continue; const f = feat(x, i); rows.push({ sym: x.t.symbol, k: x.d[i].k, f, y3: y >= 3, y5: y >= 5, y2: y >= 2 }); }
const rate0 = null;
const rate = (a, k) => (a.length ? a.filter((r) => r[k]).length / a.length : null);
const base = { n: rows.length, y2: rate(rows, 'y2'), y3: rate(rows, 'y3'), y5: rate(rows, 'y5') };
const lift = Object.fromEntries(Object.entries(RULES).map(([n, fn]) => {
  const a = rows.filter((r) => fn(r.f));
  return [n, { n: a.length, coins: new Set(a.map((r) => r.sym)).size, y3: r2(rate(a, 'y3') * 100, 1), lift3: r2(rate(a, 'y3') / base.y3), y5: r2(rate(a, 'y5') * 100, 1), lift5: r2(rate(a, 'y5') / base.y5) }];
}));

const phases = Object.fromEntries(['washout', 'test', 'squeeze', 'distribution'].map((ph) => { const a = rows.filter((r) => r.f.phase === ph); return [ph, { n: a.length, y3: r2(rate(a, 'y3') * 100, 1), y5: r2(rate(a, 'y5') * 100, 1), lift3: r2(rate(a, 'y3') / base.y3) }]; }));
// ---- 3. formula + walk-forward Top 5 ------------------------------------------------------------------
// weights = ln(lift3) learned only on the first half of the calendar; tested on the second half
const ks = rows.map((r) => r.k).sort((a, b) => a - b), split = ks[Math.floor(ks.length / 2)];
const train = rows.filter((r) => r.k < split), test = rows.filter((r) => r.k >= split + H); // gap of 30 days so outcomes do not overlap
const tb = rate(train, 'y3');
const W = {};
for (const [n, fn] of Object.entries(RULES)) { const a = train.filter((r) => fn(r.f)); const l = a.length >= 150 ? rate(a, 'y3') / tb : 1; W[n] = l > 1.15 ? r2(Math.log(l), 3) : 0; }
const score = (f) => Object.entries(RULES).reduce((s, [n, fn]) => s + (W[n] && fn(f) ? W[n] : 0), 0);
const gate = (f) => f.phase !== 'distribution' && f.phase !== 'squeeze' && f.mc != null && f.mc >= 3e6 && f.mc <= 300e6;
function topN(set, every, g = () => true) {
  const byDay = new Map(); for (const r of set) { if (!byDay.has(r.k)) byDay.set(r.k, []); byDay.get(r.k).push(r); }
  const days = [...byDay.keys()].sort((a, b) => a - b).filter((k, i) => i % every === 0);
  const picks = days.flatMap((k) => byDay.get(k).map((r) => ({ ...r, s: score(r.f) })).filter((r) => r.s > 0 && g(r.f)).sort((a, b) => b.s - a.s).slice(0, 5));
  return { days: days.length, picks: picks.length, y3: r2(rate(picks, 'y3') * 100, 1), y5: r2(rate(picks, 'y5') * 100, 1), y2: r2(rate(picks, 'y2') * 100, 1), base3: r2(rate(set, 'y3') * 100, 1), base5: r2(rate(set, 'y5') * 100, 1) };
}
function topSite(set, every) {
  const byDay = new Map(); for (const r of set) { if (!byDay.has(r.k)) byDay.set(r.k, []); byDay.get(r.k).push(r); }
  const days = [...byDay.keys()].sort((a, b) => a - b).filter((k, i) => i % every === 0);
  const picks = days.flatMap((k) => byDay.get(k).filter((r) => !r.f.crashed && r.f.mc != null && r.f.mc < 3e8).sort((a, b) => b.f.sitePrice - a.f.sitePrice).slice(0, 5));
  return { days: days.length, picks: picks.length, y2: r2(rate(picks, 'y2') * 100, 1), y3: r2(rate(picks, 'y3') * 100, 1), y5: r2(rate(picks, 'y5') * 100, 1) };
}
const siteFormula = { allDaily: topSite(rows, 1), allWeekly: topSite(rows, 7), allMonthly: topSite(rows, 30), from: new Date(Math.min(...rows.map((r) => r.k)) * DAY).toISOString().slice(0, 10), to: new Date(Math.max(...rows.map((r) => r.k)) * DAY).toISOString().slice(0, 10) };
const backtest = { split: new Date(split * DAY).toISOString().slice(0, 10), testFrom: new Date((split + H) * DAY).toISOString().slice(0, 10), daily: topN(test, 1), weekly: topN(test, 7), monthly: topN(test, 30), dailyGated: topN(test, 1, gate), weeklyGated: topN(test, 7, gate), monthlyGated: topN(test, 30, gate), dailyGatedAll: topN(rows, 1, gate) };

// ---- 4. today's holder / float / liquidity: coins that pumped ≥5x vs coins that never did ----------------
const pumped = new Set(events.map((e) => e.sym));
const cs = (k) => { const g = (p) => med(scan.tokens.filter((t) => pumped.has(t.symbol) === p).map(k)); return { pumped: r2(g(true)), others: r2(g(false)) }; };
const cross = {
  n: { pumped: scan.tokens.filter((t) => pumped.has(t.symbol)).length, others: scan.tokens.filter((t) => !pumped.has(t.symbol)).length },
  top10: cs((t) => t.top10), circRatio: cs((t) => t.circRatio), liqToMc: cs((t) => (t.mc ? t.liquidity / t.mc : null)),
  oiToMc: cs((t) => (t.mc && t.oiUsd ? t.oiUsd / t.mc : null)), devPct: cs((t) => t.hold && t.hold.devHoldingPercent), bundler: cs((t) => t.hold && t.hold.bundlerHoldingPercent),
};

// ---- 5. today's ranking ----------------------------------------------------------------------------------
const today = coins.map((x) => { const i = x.d.length - 1, f = feat(x, i); if (!f) return null; const gated = gate(f); const why = Object.keys(RULES).filter((n) => W[n] && RULES[n](f)); return { sym: x.t.symbol, s: r2(score(f)), gated, phase: f.phase, why, dd: r2(f.dd * 100, 0), fr7: f.fr7 != null ? r2(f.fr7 * 100, 4) : null, mc: f.mc ? Math.round(f.mc) : null, top10: x.t.top10, circ: x.t.circRatio }; }).filter(Boolean).sort((a, b) => b.gated - a.gated || b.s - a.s);

const out = { at: new Date().toISOString(), coins: coins.length, rows: rows.length, base: { y2: r2(base.y2 * 100, 1), y3: r2(base.y3 * 100, 1), y5: r2(base.y5 * 100, 1) }, events, lift, phases, siteFormula, weights: W, backtest, cross, today: today.slice(0, 15) };
writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify({ coins: out.coins, rows: out.rows, base: out.base, events: events.length, cases: events.filter((e) => e.case).length, weights: W, backtest, cross }, null, 1));
console.log('lift', JSON.stringify(lift));
console.log('phases', JSON.stringify(phases));
console.log('site', JSON.stringify(siteFormula));
console.log('today', today.slice(0, 8).map((t) => `${t.sym}:${t.s}`).join(' '));

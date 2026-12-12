// Daily Squeeze Top 5 for the site (run by .github/workflows/snap.yml after the snapshot).
// Score = the price parts of the site's potential score (volume 20 + rebound 20 + momentum 15 = 55), the part that the
// research could backtest; gate = no pump-and-crash, not running now (squeeze) or after a run (distribution), MC $3M–$300M.
// Signals (volume waking, test pump, …) are shown as reasons, not scored. Code shared with the research: research/model.mjs.
// Daily list: every run. Weekly list: set on Mondays (UTC). Monthly list: set on the 1st. Each list keeps its pick-day price
// so the page can show how the picks did. Output: data/squeeze.json. Run: node research/squeeze-daily.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { feat, RULES, gate, siteScore, v11Score } from './model.mjs';

const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network', DAY = 864e5;
const OUT = new URL('../data/squeeze.json', import.meta.url);
const R = JSON.parse(readFileSync(new URL('./results.json', import.meta.url)));
const get = (u) => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(60000) }).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
const mult = (s) => (/^1000000|^1M/.test(s) ? 1e6 : /^1000/.test(s) ? 1e3 : 1);

let scan;
try { scan = await get(SITE + '/api/scan'); } catch (e) { // local runs: the site's bot check can block node; use the cached copy
  const f = new URL('./.cache/scan.json', import.meta.url); if (!existsSync(f)) throw e; scan = JSON.parse(readFileSync(f));
}
const today = Math.floor(Date.now() / DAY), day = new Date(today * DAY).toISOString().slice(0, 10);
const rows = [];
for (const t of scan.tokens) {
  const s = t.futSyms && t.futSyms[0]; if (!s || !t.mc || !t.price) continue;
  // direct first; GitHub's US runners get HTTP 451 from fapi, so fall back to the site's pass-through (Vercel, Singapore)
  const k = await get(`https://fapi.binance.com/fapi/v1/klines?symbol=${s}&interval=1d&limit=1500`).catch(() => get(`${SITE}/api/list?fk=${s}&d=${day}`)).catch(() => null);
  if (!Array.isArray(k)) continue;
  const m = mult(s);
  const d = k.map((x) => ({ k: Math.floor(x[0] / DAY), o: x[1] / m, h: x[2] / m, l: x[3] / m, c: x[4] / m, qv: +x[7], fr: null, av: null })).filter((z) => z.k < today); // closed days only
  const f = feat({ d, circ: t.mc / t.price }, d.length - 1);
  if (!f) continue;
  const sig = Object.fromEntries(['volWake', 'testPump', 'breakout', 'hotVol', 'youngPerp'].map((n) => [n, !!RULES[n](f)]));
  rows.push({ sym: t.symbol, alphaId: t.alphaId, icon: t.icon, chain: t.chain, price: d[d.length - 1].c, mc: Math.round(f.mc), phase: f.phase, gate: gate(f),
    s: v11Score(f), sp: { ...f.sp, sig: Math.round((v11Score(f) - siteScore(f)) * 10) / 10 }, sig, crashed: f.crashed, dd: +(f.dd * 100).toFixed(1), up30: +(f.up30 * 100).toFixed(1), volRatio: f.volRatio == null ? null : +f.volRatio.toFixed(2), age: f.age });
}
if (rows.length < 20) throw new Error('too few coins: ' + rows.length);
// ties: higher 30-day bounce first, then symbol, so the order never depends on API order
const top = rows.filter((r) => r.gate && r.s > 0).sort((a, b) => b.s - a.s || b.up30 - a.up30 || a.sym.localeCompare(b.sym)).slice(0, 5);
const pick = (p) => ({ day, picks: p.map((r) => ({ ...r, p0: r.price })) });

const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT)) : {};
const dow = new Date(today * DAY).getUTCDay(), dom = new Date(today * DAY).getUTCDate();
const out = {
  v: '1.1', at: new Date().toISOString(), day, coins: rows.length, passGate: rows.filter((r) => r.gate).length,
  lift: Object.fromEntries(['volWake', 'testPump', 'breakout', 'hotVol', 'youngPerp'].map((n) => [n, R.lift[n]])), base: R.base, bt: { d: R.v11test.allDailyGated, w: R.v11test.allWeeklyGated, m: R.v11test.allMonthlyGated, from: R.siteFormula.from, to: R.siteFormula.to },
  daily: pick(top),
  rank: rows.filter((r) => r.gate && r.s > 0).sort((a, b) => b.s - a.s || b.up30 - a.up30 || a.sym.localeCompare(b.sym)), // all coins that pass the gate, for per-chain Top 5
  weekly: !prev.weekly || dow === 1 && prev.weekly.day !== day ? pick(top) : prev.weekly,
  monthly: !prev.monthly || dom === 1 && prev.monthly.day !== day ? pick(top) : prev.monthly,
  now: Object.fromEntries(rows.map((r) => [r.sym, r.price])), // latest close for every coin, to show how older lists did
  log: [...(prev.log || []).filter((x) => x.day !== day), { day, picks: top.map((r) => [r.sym, r.price]) }].slice(-400),
};
writeFileSync(OUT, JSON.stringify(out));
console.log('squeeze', day, rows.length, 'coins,', out.passGate, 'pass gate:', top.map((r) => `${r.sym}:${r.s}`).join(' '));

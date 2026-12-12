// Backtest of the price-based core rules on Binance Futures daily candles of every Alpha coin in the current scan.
// Outcome: the high within the next 30 days reaches ≥ 3x (and ≥ 5x) the day's close. Writes data/backtest.json.
// Caveats: circulating supply is today's value; only coins listed today (survivor bias); overlapping windows.
import { readFileSync, writeFileSync } from 'node:fs';

const snap = JSON.parse(readFileSync(new URL('../data/snapshot.json', import.meta.url)));
const mult = (s) => (/^1000000|^1M/.test(s) ? 1e6 : /^1000/.test(s) ? 1e3 : 1);
const H = 30;

export function evalToken(rows, circ) {
  const d = rows.map((r) => ({ h: +r[2], l: +r[3], c: +r[4], qv: +r[7] }));
  const out = [];
  let famePeak = 0;
  for (let k = 1; k < d.length; k++) {
    for (let i = Math.max(0, k - H); i < k; i++) if (d[i].l > 0 && d[k].h / d[i].l >= 5) famePeak = Math.max(famePeak, d[k].h);
    if (k < 30 || k + H >= d.length) continue;
    const c = d[k].c, mc = c * circ, w30 = d.slice(k - 29, k + 1), w7 = d.slice(k - 6, k + 1);
    const low30 = Math.min(...w30.map((x) => x.l)), sma7 = w7.reduce((a, x) => a + x.c, 0) / 7;
    const ath = Math.max(...d.slice(0, k + 1).map((x) => x.h)), vol7 = w7.reduce((a, x) => a + x.qv, 0) / 7;
    let pumped7 = false; // old c5: +100% within 7 days at any time before
    for (let i = Math.max(1, k - 60); i < k && !pumped7; i++) for (let j = i + 1; j <= Math.min(i + 7, k); j++) if (d[j].h / d[i].l >= 2) { pumped7 = true; break; }
    const fwd = Math.max(...d.slice(k + 1, k + 1 + H).map((x) => x.h)) / c;
    out.push({
      x3: fwd >= 3, x5: fwd >= 5,
      newCore: !(famePeak && c < famePeak * 0.4) && mc >= 10e6 && mc <= 100e6 && vol7 / mc >= 0.5 && c >= low30 * 1.3 && c > sma7,
      oldCore: !pumped7 && mc >= 20e6 && mc <= 100e6 && d[k].qv / mc >= 0.5 && c >= low30 * 1.2 && c > sma7,
      nearAth: c >= ath * 0.5,
    });
  }
  return out;
}

const rate = (a, k = 'x3') => (a.length ? +((a.filter((x) => x[k]).length / a.length) * 100).toFixed(1) : null);
async function main() {
  const all = [], tokensIn = new Set();
  for (const t of snap.tokens) {
    const s = t.futSyms[0]; if (!s || !t.mc || !t.price) continue;
    const r = await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=${s}&interval=1d&limit=1500`).then((x) => x.json()).catch(() => null);
    if (!Array.isArray(r)) continue;
    const m = mult(s), rows = r.map((x) => [x[0], x[1] / m, x[2] / m, x[3] / m, x[4] / m, x[5], x[6], x[7]]);
    for (const e of evalToken(rows, t.mc / t.price)) { all.push(e); if (e.newCore) tokensIn.add(t.symbol); }
  }
  const nc = all.filter((x) => x.newCore), oc = all.filter((x) => x.oldCore), nca = nc.filter((x) => x.nearAth);
  const res = {
    at: new Date().toISOString(), coins: snap.tokens.length, days: all.length,
    base: { n: all.length, x3: rate(all) },
    oldCore: { n: oc.length, x3: rate(oc) },
    newCore: { n: nc.length, coins: tokensIn.size, x3: rate(nc) },
    newCoreNearAth: { n: nca.length, x3: rate(nca), x5: rate(nca, 'x5') },
  };
  writeFileSync(new URL('../data/backtest.json', import.meta.url), JSON.stringify(res, null, 1));
  console.log(res);
}
if (process.argv[1] && process.argv[1].endsWith('backtest.mjs')) main();

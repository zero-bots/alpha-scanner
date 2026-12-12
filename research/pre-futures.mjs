// m2 "Looks like before Futures": profile of Alpha coins in the 7 days before Binance listed their Futures, then which
// Alpha coins without Futures sit in that same range today. Descriptive only: past listings do not say a coin will be listed.
// Profile per Futures coin: average daily Alpha volume (quote, USD) over the 7 days before the Futures listing, days on Alpha
// at listing, and market cap then (close the day before x today's circulating supply, an approximation).
// Output: data/prefutures.json. Run: node research/pre-futures.mjs
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network', DAY = 864e5;
const LIST = 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list';
const KL = 'https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines';
const get = (u) => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

export const q = (a, p) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return null; const i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
// a candidate matches when its volume is at least the lower quartile of the pre-listing volumes and its age and MC sit inside the
// middle 80% of the pre-listing ages and MCs
export function match(c, R) { return { vol: c.vol7 >= R.vol[0], age: c.age >= R.age[0] && c.age <= R.age[1], mc: c.mc >= R.mc[0] && c.mc <= R.mc[1] }; }

const isMain = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('research/pre-futures.mjs');
if (isMain) {
  let scan; try { scan = await get(SITE + '/api/scan'); } catch (e) { const f = new URL('./.cache/scan.json', import.meta.url); if (!existsSync(f)) throw e; scan = JSON.parse(readFileSync(f)); }
  const alpha = (await get(LIST)).data.filter((t) => !t.offline && t.alphaId);
  const kl = (id) => get(`${KL}?symbol=${encodeURIComponent(id)}USDT&interval=1d&limit=500`).then((j) => (j.data || []).map((x) => ({ t: +x[0], c: +x[4], qv: +x[7] }))).catch(() => []);
  const pre = [];
  const fut = scan.tokens.filter((t) => t.futOnboard && t.listingTime && t.futOnboard - t.listingTime > 3 * DAY && t.price > 0 && t.mc > 0);
  for (let i = 0; i < fut.length; i += 6) await Promise.all(fut.slice(i, i + 6).map(async (t) => {
    const k = (await kl(t.alphaId)).filter((d) => d.t < t.futOnboard - DAY + 1 && d.t >= t.futOnboard - 8 * DAY);
    if (k.length < 4) return;
    pre.push({ s: t.symbol, vol7: k.reduce((a, d) => a + d.qv, 0) / k.length, age: Math.round((t.futOnboard - t.listingTime) / DAY), mc: k[k.length - 1].c * (t.mc / t.price) });
  }));
  const R = { vol: [q(pre.map((x) => x.vol7), 0.25), q(pre.map((x) => x.vol7), 0.5)], age: [q(pre.map((x) => x.age), 0.1), q(pre.map((x) => x.age), 0.9)], mc: [q(pre.map((x) => x.mc), 0.1), q(pre.map((x) => x.mc), 0.9)] };
  const futIds = new Set(scan.tokens.filter((t) => t.futSyms && t.futSyms.length).map((t) => t.alphaId));
  const cand = alpha.filter((t) => !futIds.has(t.alphaId) && +t.marketCap > 0);
  const out = [];
  for (let i = 0; i < cand.length; i += 6) await Promise.all(cand.slice(i, i + 6).map(async (t) => {
    const k = (await kl(t.alphaId)).filter((d) => d.t >= Date.now() - 8 * DAY && d.t < Math.floor(Date.now() / DAY) * DAY);
    if (k.length < 4) return;
    const c = { id: t.alphaId, s: t.symbol, chain: t.chainName, vol7: k.reduce((a, d) => a + d.qv, 0) / k.length, age: Math.round((Date.now() - +t.listingTime) / DAY), mc: +t.marketCap };
    const m = match(c, R); if (m.vol && m.age && m.mc) out.push({ ...c, volX: +(c.vol7 / R.vol[1]).toFixed(2) });
  }));
  out.sort((a, b) => b.vol7 - a.vol7);
  const res = { at: Date.now(), n: pre.length, range: R, coins: out.map(({ id, s, chain, vol7, age, mc, volX }) => ({ id, s, chain, vol7: Math.round(vol7), age, mc: Math.round(mc), volX })) };
  writeFileSync(new URL('../data/prefutures.json', import.meta.url), JSON.stringify(res) + '\n');
  console.log(pre.length, 'Futures coins profiled;', cand.length, 'candidates;', out.length, 'match', JSON.stringify(R));
}

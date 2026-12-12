// Which hours of the day Binance Alpha coins pump (m7). One 1h candle = a pump when close/open - 1 >= +10%, a dump when <= -10%.
// Counts every listed Alpha coin over the last 30 days (720 hourly candles each), by UTC hour. Output: data/pumphours.json.
// Run: node research/pump-hours.mjs   (Binance Alpha public endpoints; no key)
import { writeFileSync } from 'node:fs';

const LIST = 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list';
const KL = 'https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines';
const get = (u) => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

export function tally(candles, out) { // candles: [[openTime, o, h, l, c, ...], ...] closed 1h candles
  for (const k of candles) {
    const o = +k[1], c = +k[4]; if (!(o > 0)) continue;
    const h = new Date(+k[0]).getUTCHours(), r = c / o - 1;
    out.n[h]++; if (r >= 0.1) out.up[h]++; else if (r <= -0.1) out.dn[h]++;
  }
  return out;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('pump-hours.mjs')) {
  const toks = (await get(LIST)).data.filter((t) => !t.offline && t.alphaId);
  const out = { n: Array(24).fill(0), up: Array(24).fill(0), dn: Array(24).fill(0) };
  const now = Date.now(), H = 36e5, end = Math.floor(now / H) * H; let used = 0, from = Infinity;
  for (let i = 0; i < toks.length; i += 6) {
    await Promise.all(toks.slice(i, i + 6).map(async (t) => {
      try {
        const j = await get(`${KL}?symbol=${encodeURIComponent(t.alphaId)}USDT&interval=1h&limit=720`);
        const k = (j.data || []).filter((x) => +x[0] + H <= end && +x[0] >= end - 30 * 24 * H); // closed candles in the last 30 days
        if (!k.length) return; used++; from = Math.min(from, +k[0][0]); tally(k, out);
      } catch {}
    }));
  }
  const res = { at: now, from, to: end, coins: used, rule: 'close/open of one 1h candle >= +10% (pump) or <= -10% (dump), UTC hours', ...out };
  writeFileSync(new URL('../data/pumphours.json', import.meta.url), JSON.stringify(res) + '\n');
  console.log(used, 'coins', out.up.reduce((a, b) => a + b), 'pumps', out.dn.reduce((a, b) => a + b), 'dumps');
}

// Collects free daily history for every Alpha coin that has Binance Futures: futures 1d candles, full funding
// history and Binance Alpha 1d candles (spot-side volume). Also keeps today's scan row (holders, float, OI, liquidity).
// Output: research/.cache/<SYMBOL>.json (not committed). Run: node research/collect.mjs
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';

const OUT = new URL('./.cache/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const get = (u) => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) }).then((r) => r.json());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// scan.json is fetched with curl first (the site's bot check blocks node's fetch): curl -s https://alpha.zerobots.network/api/scan -o research/.cache/scan.json
const scan = JSON.parse(readFileSync(new URL('scan.json', OUT)));
let n = 0;
for (const t of scan.tokens) {
  const f = new URL(`${t.symbol.replace(/[^\w]/g, '_')}.json`, OUT);
  if (existsSync(f) && !process.argv.includes('--force')) { n++; continue; }
  const s = t.futSyms && t.futSyms[0];
  if (!s) continue;
  try {
    const fk = await get(`https://fapi.binance.com/fapi/v1/klines?symbol=${s}&interval=1d&limit=1500`);
    let fund = [], start = Array.isArray(fk) && fk.length ? fk[0][0] : 0; // startTime=0 is ignored by Binance (returns only the latest page)
    for (let p = 0; p < 40; p++) { // paginate funding history (1000 per page)
      const page = await get(`https://fapi.binance.com/fapi/v1/fundingRate?symbol=${s}&limit=1000&startTime=${start}`);
      if (!Array.isArray(page) || !page.length) break;
      fund = fund.concat(page.map((x) => [x.fundingTime, +x.fundingRate]));
      if (page.length < 1000) break;
      start = page[page.length - 1].fundingTime + 1;
    }
    const ak = await get(`https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines?symbol=${t.alphaId}USDT&interval=1d&limit=1000`).catch(() => null);
    writeFileSync(f, JSON.stringify({ sym: t.symbol, fut: s, fk: Array.isArray(fk) ? fk : [], fund, ak: ak && Array.isArray(ak.data) ? ak.data : [] }));
    n++;
    if (n % 10 === 0) console.log(n, t.symbol);
    await sleep(250);
  } catch (e) { console.log('fail', t.symbol, e.message); }
}
console.log('done', n);

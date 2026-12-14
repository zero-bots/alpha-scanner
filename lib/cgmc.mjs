// CoinGecko market cap next to Binance Alpha's (display only: scoring keeps Binance Alpha MC).
// Free API, no key: 1 call for the coin list with contracts + 1 per 250 coins for markets; the result is cached at the CDN for 6 h.
const CG = 'https://api.coingecko.com/api/v3';
const ALPHA = 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list';
export const CG_PLAT = { BSC: 'binance-smart-chain', Ethereum: 'ethereum', Base: 'base', Solana: 'solana', Arbitrum: 'arbitrum-one', TRON: 'tron', Sonic: 'sonic', Sui: 'sui', Robinhood: 'robinhood' };
const lc = (s) => String(s || '').trim().toLowerCase();

// tokens: [{alphaId, symbol, name, chain, contract}], list: CoinGecko /coins/list?include_platform=true → {alphaId: cgId}
// 1) contract on the token's own chain; 2) else exactly one coin with the same symbol and name
export function matchCG(tokens, list) {
  const byAddr = new Map(), bySym = new Map();
  for (const c of list) {
    for (const [p, a] of Object.entries(c.platforms || {})) if (a) byAddr.set(p + ':' + lc(a), c.id);
    const k = lc(c.symbol) + '|' + lc(c.name); bySym.set(k, bySym.has(k) ? null : c.id); // null = ambiguous
  }
  const out = {};
  for (const t of tokens) {
    const p = CG_PLAT[t.chain], id = (p && t.contract && byAddr.get(p + ':' + lc(t.contract))) || bySym.get(lc(t.symbol) + '|' + lc(t.name));
    if (id) out[t.alphaId] = id;
  }
  return out;
}

// markets: CoinGecko /coins/markets rows → {alphaId: {id, mc, circ}}; coins without a market cap are left out (the page then shows nothing)
export function cgRows(map, markets) {
  const m = new Map(markets.map((r) => [r.id, r])), out = {};
  for (const [aid, id] of Object.entries(map)) { const r = m.get(id); if (r && r.market_cap > 0) out[aid] = { id, mc: r.market_cap, circ: r.circulating_supply || null }; }
  return out;
}

export async function cgmc(f = fetch) {
  // one retry after a short wait: the free API answers 429 now and then
  const get = async (u, n = 1) => { const r = await f(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(25000) }); if (r.ok) return r.json(); if (n && (r.status === 429 || r.status >= 500)) { await new Promise((k) => setTimeout(k, 4000)); return get(u, n - 1); } throw new Error('upstream ' + r.status); };
  const [a, list] = await Promise.all([get(ALPHA), get(CG + '/coins/list?include_platform=true')]);
  const tokens = a.data.filter((x) => !x.offline && !x.fullyDelisted).map((x) => ({ alphaId: x.alphaId, symbol: x.symbol, name: x.name, chain: x.chainName, contract: x.contractAddress }));
  const map = matchCG(tokens, list), ids = [...new Set(Object.values(map))], markets = [];
  for (let i = 0; i < ids.length; i += 250) markets.push(...await get(`${CG}/coins/markets?vs_currency=usd&per_page=250&ids=${ids.slice(i, i + 250).join(',')}`));
  return { at: new Date().toISOString(), rows: cgRows(map, markets) };
}

export default async function handler(req, res) {
  try {
    const d = await cgmc();
    res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=43200');
    res.status(200).json(d);
  } catch (e) {
    // short cache on failure so a CoinGecko rate limit is not hit again on every page view
    res.setHeader('Cache-Control', 'public, s-maxage=600');
    console.error('cgmc', e && e.message);
    res.status(502).json({ rows: {}, error: 'source unavailable', detail: String(e && e.message || e).slice(0, 80) });
  }
}

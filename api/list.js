// Light, fast refresh: Binance Alpha list fields that change often (price, MC, liquidity, volume, holders). Cached 10 s; the page polls it every 10 s for live prices.
// The heavy enrichment (criteria, history, holders) stays in /api/scan (15 min).
const URL_ = 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list';
const num = (x) => (x === null || x === undefined || x === '' ? null : Number(x));

export const pick = (x) => ({ alphaId: x.alphaId, price: num(x.price), mc: num(x.marketCap), fdv: num(x.fdv), liquidity: num(x.liquidity), volRaw: num(x.volume24h), ch24h: num(x.percentChange24h), holders: num(x.holders), hi24: num(x.priceHigh24h), lo24: num(x.priceLow24h),
  // identity fields for the full market table (every listed Alpha token, Futures or not)
  symbol: x.symbol, name: x.name, chain: x.chainName, chainId: x.chainId, icon: x.iconUrl || null, contract: x.contractAddress || null, listingTime: num(x.listingTime), trades: num(x.count24h), hot: !!x.hotTag, mul: num(x.mulPoint), cex: !!x.listingCex });

import newsHandler from '../lib/news.mjs';

export default async function handler(req, res) {
  if (req.query && req.query.news) return newsHandler(req, res); // /api/news rewrite (Hobby plan: 12 functions max)
  try {
    const j = await fetch(URL_, { headers: { accept: 'application/json' } }).then((r) => r.json());
    const tokens = j.data.filter((x) => !x.offline && !x.fullyDelisted).map(pick);
    res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=30');
    res.status(200).json({ at: new Date().toISOString(), tokens });
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); res.status(502).json({ tokens: [], error: 'source unavailable' }); }
}

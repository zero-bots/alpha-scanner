// Light, fast refresh: Binance Alpha list fields that change often (price, MC, liquidity, volume, holders). Cached 10 s; the page polls it every 10 s for live prices.
// The heavy enrichment (criteria, history, holders) stays in /api/scan (15 min).
const URL_ = 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list';
const num = (x) => (x === null || x === undefined || x === '' ? null : Number(x));

export const pick = (x) => ({ alphaId: x.alphaId, price: num(x.price), mc: num(x.marketCap), fdv: num(x.fdv), liquidity: num(x.liquidity), volRaw: num(x.volume24h), ch24h: num(x.percentChange24h), holders: num(x.holders), hi24: num(x.priceHigh24h), lo24: num(x.priceLow24h),
  // identity fields for the full market table (every listed Alpha token, Futures or not)
  symbol: x.symbol, name: x.name, chain: x.chainName, chainId: x.chainId, icon: x.iconUrl || null, contract: x.contractAddress || null, listingTime: num(x.listingTime), dec: num(x.decimals), trades: num(x.count24h), hot: !!x.hotTag, mul: num(x.mulPoint), cex: !!x.listingCex });

import newsHandler from '../lib/news.mjs';
import cgmcHandler from '../lib/cgmc.mjs';

// GET /api/list?fk=SYMBOL → Binance Futures 1d candles (limit 1500), passed through. Only USDT perpetual symbols.
async function futKlines(req, res) {
  const s = String(req.query.fk);
  if (!/^[A-Z0-9]{2,30}USDT$/.test(s)) return res.status(400).json({ error: 'bad symbol' });
  try {
    const r = await fetch(`https://fapi.binance.com/fapi/v1/klines?symbol=${s}&interval=1d&limit=1500`, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) return res.status(502).json({ error: 'upstream ' + r.status });
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json(await r.json());
  } catch (e) { return res.status(502).json({ error: 'upstream' }); }
}

export default async function handler(req, res) {
  if (req.query && req.query.news) return newsHandler(req, res); // /api/news rewrite (Hobby plan: 12 functions max)
  if (req.query && req.query.health) return health(req, res); // /api/health rewrite
  if (req.query && req.query.cgmc) return cgmcHandler(req, res); // /api/cgmc rewrite: CoinGecko market cap, 6 h CDN cache
  if (req.query && req.query.fk) return futKlines(req, res); // daily Futures candles for the Squeeze job (GitHub runners cannot reach fapi)
  try {
    const j = await fetch(URL_, { headers: { accept: 'application/json' } }).then((r) => r.json());
    const tokens = j.data.filter((x) => !x.offline && !x.fullyDelisted).map(pick);
    res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=30');
    res.status(200).json({ at: new Date().toISOString(), tokens });
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); res.status(502).json({ tokens: [], error: 'source unavailable' }); }
}

// Health check: each data source the site depends on, with status and time taken. Never cached.
async function health(req, res) {
  const site = `https://${req.headers.host || 'alpha.zerobots.network'}`;
  const probe = async (name, url, ok) => {
    const t0 = Date.now();
    try { const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) }); const j = await r.json(); return { name, ok: r.ok && ok(j), ms: Date.now() - t0 }; }
    catch (e) { return { name, ok: false, ms: Date.now() - t0 }; }
  };
  const checks = await Promise.all([
    probe('binance-alpha-list', URL_, (j) => Array.isArray(j.data) && j.data.length > 100),
    probe('binance-alpha-klines', 'https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines?symbol=ALPHA_118USDT&interval=1d&limit=2', (j) => Array.isArray(j.data)),
    probe('scan', site + '/api/scan', (j) => Array.isArray(j.tokens) && j.tokens.length > 20),
    probe('airdrops', site + '/api/airdrops', (j) => Array.isArray(j.rows)),
  ]);
  res.setHeader('Cache-Control', 'no-store');
  res.status(checks.every((c) => c.ok) ? 200 : 503).json({ ok: checks.every((c) => c.ok), at: new Date().toISOString(), checks });
}

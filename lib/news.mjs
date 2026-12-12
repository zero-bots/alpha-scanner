// Binance listing announcements (Futures / Spot / HODLer Airdrops / Alpha), classified, cached 10 min. One public call.
const URL_ = 'https://www.binance.com/bapi/composite/v1/public/cms/article/list/query?type=1&pageNo=1&pageSize=20';
const CATS = new Set([48, 49, 128]);

export function classify(title) {
  if (/bStocks|TradFi|Adjust|Tick Size|Contract Size|Delist|Removal|Stock/i.test(title)) return null;
  if (/HODLer Airdrops/i.test(title)) return 'hodler';
  if (/Futures Will Launch|Will Add .*Futures/i.test(title)) return 'futures';
  if (/Will List|Will Add .*Spot/i.test(title)) return 'spot';
  if (/Binance Alpha/i.test(title)) return 'alpha';
  return null;
}
// tickers in parentheses plus bare XXXUSDT contract names
export const symbols = (title) => [...new Set([...title.matchAll(/\(([A-Z0-9]{2,15})\)/g), ...title.matchAll(/\b(?:1000)?([A-Z0-9]{2,15})USDT\b/g)].map((m) => m[1]))];

export async function news(f = fetch) {
  const j = await f(URL_, { headers: { 'user-agent': 'Mozilla/5.0' } }).then((r) => r.json());
  const out = [];
  for (const c of j.data.catalogs) if (CATS.has(c.catalogId)) for (const a of c.articles) {
    const kind = classify(a.title), syms = symbols(a.title); if (!kind || !syms.length) continue;
    out.push({ kind, title: a.title, t: a.releaseDate, syms, url: `https://www.binance.com/en/support/announcement/detail/${a.code}` });
  }
  return out.sort((a, b) => b.t - a.t);
}

export default async function handler(req, res) {
  try {
    const items = await news();
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    res.status(200).json({ items });
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); res.status(502).json({ items: [], error: 'source unavailable' }); }
}

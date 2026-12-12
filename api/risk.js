// Contract risk (Binance Wallet audit, the DYOR/Audit tab; GoPlus as second source) + paid promotion (DexScreener orders/boosts) for one token. Free public APIs, cached 6 h.
const GP = { 56: 56, 1: 1, 8453: 8453, 42161: 42161 };
const DS = { 56: 'bsc', 1: 'ethereum', 8453: 'base', 42161: 'arbitrum', CT_501: 'solana' };
const flag = (v) => (v === '1' ? true : v === '0' ? false : null);
const tax = (v) => (v === undefined || v === '' ? null : +v);

// DefiLlama: protocol whose token contract is this one (exact address match, never by symbol), with TVL, fees and revenue.
export const addrKey = (a) => { const x = String(a || '').split(':').pop().trim(); return /^0x[0-9a-f]{40}$/i.test(x) ? x.toLowerCase() : x; };
let LL = null, LLat = 0;
const pos = (v) => (typeof v === 'number' && v >= 0 ? v : null); // negative totals are DefiLlama adapter glitches: show —
async function llamaMap(f) {
  if (LL && Date.now() - LLat < 6 * 36e5) return LL;
  const p = await f('https://api.llama.fi/protocols', { signal: AbortSignal.timeout(15000) }).then((r) => r.json());
  const m = new Map();
  for (const q of p) { const k = q.address && addrKey(q.address); if (k && k.length > 20 && !m.has(k)) m.set(k, { name: q.name, slug: q.slug, url: q.url, tvl: q.tvl ?? null, category: q.category || null, gov: (q.governanceID || []).filter((g) => /^snapshot:[\w.-]+$/.test(g)).map((g) => g.slice(9)) }); }
  LL = m; LLat = Date.now(); return m;
}
export async function llama(ca, f = fetch) {
  try {
    const q = (await llamaMap(f)).get(addrKey(ca)); if (!q) return null;
    const sum = (t) => f(`https://api.llama.fi/summary/fees/${encodeURIComponent(q.slug)}?dataType=${t}&excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true`, { signal: AbortSignal.timeout(10000) })
      .then((r) => (r.ok ? r.json() : null)).then((j) => (j ? { d1: pos(j.total24h), d30: pos(j.total30d), all: pos(j.totalAllTime) } : null)).catch(() => null);
    const votes = q.gov.length ? f('https://hub.snapshot.org/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ query: 'query($s:[String]){proposals(first:5,where:{space_in:$s},orderBy:"created",orderDirection:desc){title state start end link}}', variables: { s: q.gov } }) })
      .then((r) => r.json()).then((j) => (j.data && j.data.proposals || []).map((p) => ({ title: String(p.title).slice(0, 160), state: p.state, start: p.start * 1000, end: p.end * 1000, link: /^https:\/\//.test(p.link) ? p.link : null }))).catch(() => null) : null;
    const [fees, rev, gov] = await Promise.all([sum('dailyFees'), sum('dailyRevenue'), votes]);
    const { gov: _g, ...base } = q;
    return { ...base, fees, rev, votes: gov };
  } catch { return null; }
}

export async function risk(chainId, ca, f = fetch) {
  const [gp, ds, bn, mt, ll] = await Promise.all([
    GP[chainId] ? f(`https://api.gopluslabs.io/api/v1/token_security/${chainId}?contract_addresses=${ca}`).then((r) => r.json()).catch(() => null) : null,
    DS[chainId] ? f(`https://api.dexscreener.com/orders/v1/${DS[chainId]}/${ca}`).then((r) => r.json()).catch(() => null) : null,
    f('https://web3.binance.com/bapi/defi/v1/public/wallet-direct/security/token/audit', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ binanceChainId: String(chainId), contractAddress: ca, requestId: crypto.randomUUID() }), signal: AbortSignal.timeout(10000) }).then((r) => r.json()).catch(() => null),
    f(`https://web3.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/dex/market/token/meta/info?chainId=${encodeURIComponent(chainId)}&contractAddress=${encodeURIComponent(ca)}`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json()).catch(() => null),
    llama(ca, f),
  ]);
  const links = mt && mt.data && Array.isArray(mt.data.links) ? mt.data.links.filter((l) => /^https:\/\//.test(l.link || '')).map((l) => ({ label: String(l.label || '').toLowerCase(), url: l.link })) : [];
  const a = bn && bn.data && bn.data.hasResult ? bn.data : null;
  const g = gp && gp.result && gp.result[ca.toLowerCase()];
  const orders = ds && Array.isArray(ds.orders) ? ds.orders.filter((o) => o.status === 'approved') : null;
  return {
    contract: g ? { honeypot: flag(g.is_honeypot), mintable: flag(g.is_mintable), blacklist: flag(g.is_blacklisted),
      ownerChangeBalance: flag(g.owner_change_balance), buyTax: tax(g.buy_tax), sellTax: tax(g.sell_tax) } : null,
    links,
    llama: ll,
    audit: a ? { level: a.riskLevelEnum || null, buyTax: tax(a.extraInfo && a.extraInfo.buyTax), sellTax: tax(a.extraInfo && a.extraInfo.sellTax),
      groups: (a.riskItems || []).map((g) => ({ name: g.name, items: (g.details || []).map((d) => ({ title: d.title, hit: !!d.isHit, type: d.riskType, desc: d.description })) })) } : null,
    promo: ds ? { paid: !!((orders && orders.length) || (Array.isArray(ds.boosts) && ds.boosts.length)), types: (orders || []).map((o) => o.type) } : null,
  };
}

export default async function handler(req, res) {
  const { chainId, ca } = req.query;
  if (!/^[\w:.-]{20,140}$/.test(ca || '') || !/^\w{1,12}$/.test(chainId || '')) return res.status(400).json({ error: 'bad token' });
  const r = await risk(chainId, ca);
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  res.status(200).json(r);
}

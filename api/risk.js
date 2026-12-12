// Contract risk (GoPlus) + paid promotion (DexScreener orders/boosts) for one token. Free public APIs, cached 6 h.
const GP = { 56: 56, 1: 1, 8453: 8453, 42161: 42161 };
const DS = { 56: 'bsc', 1: 'ethereum', 8453: 'base', 42161: 'arbitrum', CT_501: 'solana' };
const flag = (v) => (v === '1' ? true : v === '0' ? false : null);
const tax = (v) => (v === undefined || v === '' ? null : +v);

export async function risk(chainId, ca, f = fetch) {
  const [gp, ds] = await Promise.all([
    GP[chainId] ? f(`https://api.gopluslabs.io/api/v1/token_security/${chainId}?contract_addresses=${ca}`).then((r) => r.json()).catch(() => null) : null,
    DS[chainId] ? f(`https://api.dexscreener.com/orders/v1/${DS[chainId]}/${ca}`).then((r) => r.json()).catch(() => null) : null,
  ]);
  const g = gp && gp.result && gp.result[ca.toLowerCase()];
  const orders = ds && Array.isArray(ds.orders) ? ds.orders.filter((o) => o.status === 'approved') : null;
  return {
    contract: g ? { honeypot: flag(g.is_honeypot), mintable: flag(g.is_mintable), blacklist: flag(g.is_blacklisted),
      ownerChangeBalance: flag(g.owner_change_balance), buyTax: tax(g.buy_tax), sellTax: tax(g.sell_tax) } : null,
    promo: ds ? { paid: !!((orders && orders.length) || (Array.isArray(ds.boosts) && ds.boosts.length)), types: (orders || []).map((o) => o.type) } : null,
  };
}

export default async function handler(req, res) {
  const { chainId, ca } = req.query;
  if (!/^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/.test(ca || '') || !(chainId in DS)) return res.status(400).json({ error: 'bad token' });
  const r = await risk(chainId, ca);
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  res.status(200).json(r);
}

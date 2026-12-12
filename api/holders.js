// Exchange wallet balances for one token: balanceOf over Etherscan-labelled CEX hot wallets ÷ totalSupply.
// The wallet list is a lower bound (only labelled wallets), so the page shows it as "at least".
import { readFileSync } from 'node:fs';

const W = JSON.parse(readFileSync(new URL('../lib/cex-wallets.json', import.meta.url)));
const RPC = { 56: 'https://bsc-rpc.publicnode.com', 1: 'https://ethereum-rpc.publicnode.com' };
const call = (id, to, data) => ({ jsonrpc: '2.0', id, method: 'eth_call', params: [{ to, data }, 'latest'] });

export async function cexBalances(chainId, ca, f = fetch) {
  const list = Object.entries(W).filter(([k]) => k !== 'source').flatMap(([ex, ws]) => ws.map(([name, a]) => ({ ex, name, a })));
  const reqs = [call(0, ca, '0x18160ddd'), ...list.map((w, i) => call(i + 1, ca, '0x70a08231' + w.a.slice(2).toLowerCase().padStart(64, '0')))];
  const out = [];
  for (let i = 0; i < reqs.length; i += 40) { // public RPCs cap batch size
    const r = await f(RPC[chainId], { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(reqs.slice(i, i + 40)) });
    const j = await r.json(); if (!Array.isArray(j)) throw new Error('rpc');
    out.push(...j);
  }
  const val = new Map(out.map((x) => [x.id, x.result && x.result !== '0x' ? BigInt(x.result) : null]));
  const supply = val.get(0); if (!supply) throw new Error('no totalSupply');
  const by = {};
  list.forEach((w, i) => {
    const b = val.get(i + 1); const e = (by[w.ex] = by[w.ex] || { pct: 0, wallets: 0, holding: 0 });
    e.wallets++; if (b) { e.pct += Number(b * 1000000n / supply) / 1e4; e.holding++; }
  });
  for (const e of Object.values(by)) e.pct = +e.pct.toFixed(3);
  return { totalPct: +Object.values(by).reduce((s, e) => s + e.pct, 0).toFixed(3), byExchange: by, source: W.source };
}

const INFO = 'https://www.binance.com/bapi/defi/v4/public/wallet-direct/buw/wallet/market/token/dynamic/info';
export const HOLD_KEYS = ['holders', 'top10HoldersPercentage', 'devHoldingPercent', 'insiderHoldingPercent', 'sniperHoldingPercent', 'bundlerHoldingPercent', 'bundlerHolders',
  'bnHoldingPercent', 'bnUniqueHolders', 'kycHolderCount', 'smartMoneyHoldingPercent', 'smartMoneyHolders', 'kolHoldingPercent', 'kolHolders',
  'proHoldingPercent', 'proHolders', 'newWalletHoldingPercent', 'newWalletHolders', 'fomoHoldingPercent', 'fomoHolders'];
const num = (v) => (v == null || v === '' || !isFinite(+v) ? null : +v);
export const pickHold = (d) => Object.fromEntries(HOLD_KEYS.map((k) => [k, num(d && d[k])]));

export default async function handler(req, res) {
  const { chainId, ca } = req.query;
  if (req.query.info) { // holder groups for any Alpha coin (used by coins that are not scanned)
    if (!/^[\w]{1,12}$/.test(chainId || '') || !/^[\w:.-]{20,90}$/.test(ca || '')) return res.status(400).json({ error: 'bad params' });
    try {
      const j = await fetch(`${INFO}?chainId=${encodeURIComponent(chainId)}&contractAddress=${encodeURIComponent(ca)}`, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) }).then((r) => r.json());
      if (!j || !j.data) throw new Error('empty');
      res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=86400');
      return res.status(200).json(pickHold(j.data));
    } catch (e) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({ error: 'source unavailable' }); }
  }
  if (!RPC[chainId] || !/^0x[0-9a-fA-F]{40}$/.test(ca || '')) { res.setHeader('Cache-Control', 'public, s-maxage=86400'); return res.status(200).json({ supported: false }); }
  try {
    const r = await cexBalances(chainId, ca);
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    res.status(200).json({ supported: true, ...r });
  } catch (e) { res.setHeader('Cache-Control', 'no-store'); res.status(502).json({ supported: true, error: e.message }); }
}

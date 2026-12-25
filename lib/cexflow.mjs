// "Supply moved to exchanges" (and withdrawn from them, `out`): BEP-20 Transfer logs into and out of known exchange wallets over the last 24 h, as a share of total supply.
// Free sources only: public BSC RPCs (publicnode allows 10 token addresses and 10,000 blocks per eth_getLogs), the labelled wallet list
// in lib/cex-wallets.json and the Binance Alpha token list from our own /api/list. publicnode keeps free logs for about 1.5 h only (seen 23/12/2026), so
// GitHub Actions runs this every 30 min and each run reads only the new blocks into a bucket kept for 24 h. An estimate: known wallets only, exchange-to-exchange moves are left out,
// and it cannot tell who sent the tokens.
import { readFileSync } from 'node:fs';

export const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
export const RPCS = ['https://bsc-rpc.publicnode.com', 'https://bsc.publicnode.com'];
export const MAX_ADDR = 10, MAX_SPAN = 8000, BUCKET = 16000, DAY = 86400; // BUCKET ≈ 2 h of BSC blocks

export function wallets(json = JSON.parse(readFileSync(new URL('./cex-wallets.json', import.meta.url), 'utf8'))) {
  const m = new Map();
  for (const [ex, list] of Object.entries(json)) if (ex !== 'source') for (const [, a] of list) m.set(a.toLowerCase(), ex);
  return m;
}
// a span the free nodes no longer serve
const GONE = /pruned|archive/i;
// Show the data only when it is recent and really covers most of 24 h (same rule in index.html, loadCexf)
export const usable = (j, now = Date.now()) => !!(j && j.tokens && now - Date.parse(j.at) < 6 * 36e5 && j.hours >= 20);

const topicAddr = (a) => '0x' + a.slice(2).toLowerCase().padStart(64, '0');
const fromTopic = (t) => '0x' + t.slice(-40).toLowerCase();

// one Transfer log → { token, from, to, value }; null when it is not a plain ERC-20 Transfer (ERC-721 has 4 topics and no data)
export function parseLog(l) {
  if (!l || !l.topics || l.topics.length !== 3 || l.topics[0] !== TRANSFER || !l.data || l.data === '0x') return null;
  return { token: l.address.toLowerCase(), from: fromTopic(l.topics[1]), to: fromTopic(l.topics[2]), value: BigInt(l.data.slice(0, 66)) };
}

// flows per token and exchange (raw amounts as strings): into exchange wallets, or out of them with dir 'out'; moves between exchange wallets are not counted
export function sumFlows(logs, W, dir = 'in') {
  const out = {};
  for (const raw of logs) {
    const x = parseLog(raw); if (!x) continue;
    const [own, other] = dir === 'out' ? [x.from, x.to] : [x.to, x.from], ex = W.get(own); if (!ex || W.has(other)) continue;
    const t = (out[x.token] = out[x.token] || { n: 0, ex: {} });
    t.n++; t.ex[ex] = (BigInt(t.ex[ex] || 0) + x.value).toString();
  }
  return out;
}

// share of supply per token over the kept buckets; pct rounded to 3 decimals
export function shares(buckets, supply, meta = {}, key = 'flows') {
  const tot = {};
  for (const b of buckets) for (const [tk, f] of Object.entries(b[key] || {})) {
    const t = (tot[tk] = tot[tk] || { n: 0, ex: {} }); t.n += f.n;
    for (const [ex, v] of Object.entries(f.ex)) t.ex[ex] = BigInt(t.ex[ex] || 0) + BigInt(v);
  }
  const out = {};
  for (const [tk, t] of Object.entries(tot)) {
    const s = supply[tk] ? BigInt(supply[tk]) : 0n; if (s <= 0n) continue;
    const pc = (v) => Number((v * 10000000n) / s) / 1e5;
    const ex = Object.fromEntries(Object.entries(t.ex).map(([k, v]) => [k, +pc(v).toFixed(3)]).filter(([, v]) => v > 0));
    out[tk] = { sym: (meta[tk] || {}).symbol || null, pct: +pc(Object.values(t.ex).reduce((a, b) => a + b, 0n)).toFixed(3), n: t.n, ex };
  }
  return out;
}

// block ranges no wider than the RPC allows
export function spans(from, to, max = MAX_SPAN) { const o = []; for (let a = from; a <= to; a += max) o.push([a, Math.min(to, a + max - 1)]); return o; }

export function makeRpc(f = fetch, urls = RPCS) {
  let k = 0;
  // publicnode load-balances over some pruned nodes: "pruned history unavailable" gets more retries (another node usually has the blocks)
  return async function rpc(method, params, tries = 4) {
    for (let i = 0; i < tries; i++) {
      const u = urls[k++ % urls.length];
      try {
        const r = await f(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(30000) });
        const j = await r.json();
        if (j.error) throw new Error(j.error.message || 'rpc error');
        return j.result;
      } catch (e) { if (/pruned/i.test(e.message) && tries < 12) tries = 12; if (/archive/i.test(e.message)) tries = Math.min(tries, urls.length); // archive = refused by policy, more retries cannot help
        if (i === tries - 1) throw e; await new Promise((s) => setTimeout(s, 1500 * Math.min(i + 1, 4))); }
    }
  };
}

// first block at or after time t (seconds), by binary search on block timestamps
export async function blockAt(rpc, t, hi) {
  const ts = async (n) => parseInt((await rpc('eth_getBlockByNumber', ['0x' + n.toString(16), false])).timestamp, 16);
  let lo = Math.max(0, hi - 400000); // ~2 days at 0.45 s blocks
  if ((await ts(lo)) >= t) return lo;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if ((await ts(m)) < t) lo = m; else hi = m; }
  return hi;
}

// one run: read new blocks into a bucket, drop buckets older than 24 h, recompute shares
export async function run({ prev, tokens, rpc, W, now = Math.floor(Date.now() / 1000), maxBlocks = 220000, par = 4 }) {
  const bsc = tokens.filter((t) => String(t.chainId) === '56' && /^0x[0-9a-fA-F]{40}$/.test(t.contract || ''));
  const meta = Object.fromEntries(bsc.map((t) => [t.contract.toLowerCase(), t]));
  const head = parseInt(await rpc('eth_blockNumber', []), 16);
  const keep = (prev && prev.buckets || []).filter((b) => b.t1 > now - DAY);
  let calls = 0, skipped = 0;
  const last = keep.length ? Math.max(...keep.map((b) => b.b1)) : null;
  const boot = !(last != null && head - last < maxBlocks), from = boot ? await blockAt(rpc, now - DAY, head) : last + 1;
  // seconds per block, to date each 2-hour bucket (BSC is ~0.45 s)
  const spb = boot ? DAY / Math.max(1, head - from) : (now - Math.max(...keep.map((b) => b.t1))) / Math.max(1, head - last);
  const addrs = Object.keys(meta), topics = [...W.keys()].map(topicAddr), buckets = [...keep];
  for (const [b0, b1] of spans(from, head, BUCKET)) {
    const logs = []; let cov = 0; // cov: blocks of this bucket that were really read
    for (const [a, b] of spans(b0, b1)) {
      const jobs = [], got = [];
      for (let i = 0; i < addrs.length; i += MAX_ADDR) for (const t of [[TRANSFER, null, topics], [TRANSFER, topics]]) jobs.push({ fromBlock: '0x' + a.toString(16), toBlock: '0x' + b.toString(16), address: addrs.slice(i, i + MAX_ADDR), topics: t }); // deposits, withdrawals
      try {
        for (let i = 0; i < jobs.length; i += par) { calls += Math.min(par, jobs.length - i); got.push(...(await Promise.all(jobs.slice(i, i + par).map((q) => rpc('eth_getLogs', [q])))).flat()); }
      } catch (e) { if (!GONE.test(e.message)) throw e; skipped++; continue; } // no node still has it: leave the whole span out and count it as not covered
      logs.push(...got); cov += b - a + 1;
    }
    buckets.push({ b0, b1, cov, t1: Math.round(now - (head - b1) * spb), flows: sumFlows(logs, W), out: sumFlows(logs, W, 'out') });
  }
  // total supply for every token that moved (batched eth_call)
  const need = [...new Set(buckets.flatMap((b) => [...Object.keys(b.flows), ...Object.keys(b.out || {})]))], supply = {};
  for (let i = 0; i < need.length; i += par) await Promise.all(need.slice(i, i + par).map(async (tk) => { try { supply[tk] = BigInt(await rpc('eth_call', [{ to: tk, data: '0x18160ddd' }, 'latest'])).toString(); } catch {} }));
  const b0 = Math.min(...buckets.map((b) => b.b0)), covered = (list) => Math.min(24, Math.round(list.reduce((s, b) => s + (b.cov ?? b.b1 - b.b0 + 1), 0) * spb / 360) / 10);
  const outs = buckets.filter((b) => b.out); // buckets written before 25/12/2026 hold deposits only, so withdrawals count their own hours
  return { at: new Date(now * 1000).toISOString(), hours: covered(buckets), fromBlock: b0, toBlock: head, wallets: W.size, scanned: bsc.length, calls, skipped,
    tokens: shares(buckets, supply, meta), out: { hours: covered(outs), tokens: shares(outs, supply, meta, 'out') }, buckets };
}

// Live on-chain view for /studio/admin: BNB Chain Transfer logs of Binance Alpha tokens into and out of the labelled exchange wallets,
// read straight from public BSC nodes. Nothing runs unless an admin has the page open: each poll reads only the new blocks.
// Limits: labelled wallets only (lib/cex-wallets.json), BNB Chain only, and USD values use the current Binance Alpha price.
import { makeRpc, wallets, spans, parseLog, TRANSFER, MAX_ADDR } from './cexflow.mjs';

const hex = (n) => '0x' + n.toString(16), pad = (a) => '0x' + a.slice(2).toLowerCase().padStart(64, '0');
export const WINDOW = 3600, FIRST = 1800, EVERY = 20000; // keep 60 min; the first read covers 30 min; at most one read per 20 s

async function pool(jobs, par, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(par, jobs.length) }, async () => { while (i < jobs.length) { const k = i++; out[k] = await fn(jobs[k]); } })); return out; }

// Transfer log → event; null when it is not a move between an exchange and an outside wallet
export function toEvent(raw, meta, W) {
  const x = parseLog(raw); if (!x) return null;
  const t = meta.get(x.token), i = W.get(x.to), o = W.get(x.from);
  if (!t || t.dec == null || (!i && !o) || (i && o) || x.value === 0n) return null;
  const amount = Number(x.value) / 10 ** t.dec;
  return { sym: t.symbol, ca: x.token, dir: i ? 'in' : 'out', ex: i || o, amount, block: parseInt(raw.blockNumber, 16), tx: raw.transactionHash, i: parseInt(raw.logIndex, 16) };
}

export function makeLive({ rpc = makeRpc(), W = wallets(), list, now = () => Date.now(), par = 6 }) {
  let S = null, busy = null, err = null, tried = 0;
  async function read() {
    const toks = (await list()).filter((t) => String(t.chainId) === '56' && /^0x[0-9a-fA-F]{40}$/.test(t.contract || ''));
    if (!toks.length) throw new Error('token list unavailable');
    const meta = new Map(toks.map((t) => [t.contract.toLowerCase(), t])), addrs = [...meta.keys()], ex = [...W.keys()].map(pad);
    const b = await rpc('eth_getBlockByNumber', ['latest', false], 3), head = parseInt(b.number, 16), headAt = parseInt(b.timestamp, 16);
    const old = parseInt((await rpc('eth_getBlockByNumber', [hex(Math.max(0, head - 2000)), false], 3)).timestamp, 16);
    const spb = (headAt - old) / 2000 || 0.45, blocks = (s) => Math.round(s / spb);
    // a gap longer than the window (nobody had the page open) starts again
    const fresh = !S || head - S.head > blocks(WINDOW), from = fresh ? head - blocks(FIRST) : S.head + 1;
    const jobs = [];
    if (from <= head) for (const [a, z] of spans(from, head)) for (let i = 0; i < addrs.length; i += MAX_ADDR) for (const topics of [[TRANSFER, null, ex], [TRANSFER, ex]]) jobs.push({ fromBlock: hex(a), toBlock: hex(z), address: addrs.slice(i, i + MAX_ADDR), topics });
    const logs = (await pool(jobs, par, (q) => rpc('eth_getLogs', [q], 3))).flat(); // one failed call fails the whole read, so a gap is never hidden
    const keepFrom = Math.max(fresh ? from : S.from, head - blocks(WINDOW));
    const ev = (fresh ? [] : S.events).concat(logs.map((l) => toEvent(l, meta, W)).filter(Boolean)).filter((e) => e.block >= keepFrom).sort((x, y) => y.block - x.block || y.i - x.i);
    S = { read: now(), head, headAt, spb, from: keepFrom, tokens: addrs.length, wallets: W.size, events: ev };
  }
  return async function live() {
    if (!busy && now() - tried >= EVERY) { tried = now(); busy = read().then(() => { err = null; }, (e) => { err = e.message; console.error('onchain', e.message); }).finally(() => { busy = null; }); }
    if (busy && (!S || now() - S.read > 6e4)) await busy; // the first view, or one after a break, waits for fresh data; later views get the last read at once
    if (!S) return { ok: false, error: err || 'no data' };
    const at = (b) => Math.round((S.headAt - (S.head - b) * S.spb) * 1000);
    return { ok: true, error: err, head: S.head, headAt: S.headAt * 1000, from: at(S.from), minutes: Math.round((S.head - S.from) * S.spb / 60), tokens: S.tokens, wallets: S.wallets,
      events: S.events.map(({ i, ...e }) => ({ ...e, t: at(e.block) })) };
  };
}

// net moves per token over the window; usd uses the price given for each contract
export function flows(events, price) {
  const m = new Map();
  for (const e of events) {
    const r = m.get(e.ca) || { sym: e.sym, ca: e.ca, in: 0, out: 0, n: 0, ex: {} }, p = price(e.ca), v = p == null ? 0 : e.amount * p;
    r[e.dir] += v; r.n++; r.ex[e.ex] = (r.ex[e.ex] || 0) + v; m.set(e.ca, r);
  }
  return [...m.values()].map(({ ex, ...r }) => ({ ...r, net: r.in - r.out, top: (Object.entries(ex).sort((a, b) => b[1] - a[1])[0] || [])[0] || null }));
}

// largest transfers of one token in about the last 15 minutes (busy tokens: a shorter span, reported back)
export async function bigTransfers(t, { rpc = makeRpc(), W = wallets(), max = 20 } = {}) {
  const b = await rpc('eth_getBlockByNumber', ['latest', false], 3), head = parseInt(b.number, 16), headAt = parseInt(b.timestamp, 16);
  for (let span = 2000; ; span = Math.round(span / 4)) {
    const from = head - span;
    try {
      const [logs, first] = await Promise.all([rpc('eth_getLogs', [{ fromBlock: hex(from), toBlock: hex(head), address: t.contract, topics: [TRANSFER] }], 2), rpc('eth_getBlockByNumber', [hex(from), false], 2)]);
      const t0 = parseInt(first.timestamp, 16), rows = logs.map((l) => { const x = parseLog(l); return x && { from: x.from, to: x.to, fromEx: W.get(x.from) || null, toEx: W.get(x.to) || null, amount: Number(x.value) / 10 ** t.dec, tx: l.transactionHash, t: Math.round((t0 + (headAt - t0) * (parseInt(l.blockNumber, 16) - from) / span) * 1000) }; }).filter(Boolean);
      return { head, headAt: headAt * 1000, from: t0 * 1000, count: rows.length, rows: rows.sort((x, y) => y.amount - x.amount).slice(0, max) };
    } catch (e) { if (span < 100) throw e; }
  }
}

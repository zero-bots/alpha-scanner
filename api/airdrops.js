// Alpha airdrops / TGEs: upcoming (listingTime in the future) + history with claim-hour price,
// price now and ATH since listing. Public Binance sources only; cached 30 min at the edge.
import { summarize, totals, isDrop } from '../lib/airdrops.mjs';
import manual0 from '../data/airdrops-manual.json' with { type: 'json' };
import { load, storeOn } from '../lib/store.mjs';

// points / tokens per user: hand-filled file + drops the owner posted with /drop (the drop wins: it is the newest)
async function manualData() {
  const m = { ...manual0 };
  if (!storeOn()) return m;
  try {
    const { data } = await load();
    for (const d of Object.values(data.drops || {})) if (d && d.status === 'posted' && d.sym) m[d.sym] = { ...(m[d.sym] || {}), points: d.pts ?? m[d.sym]?.points, amount: d.amt ?? m[d.sym]?.amount, via: 'drop' };
  } catch (_) { /* store down: the hand-filled file alone */ }
  return m;
}

const LIST = 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list';
const KL = 'https://www.binance.com/bapi/defi/v1/public/alpha-trade/klines';
// a fresh timeout per request: one created at load time is already aborted on a warm instance, which failed every call
const H = () => ({ headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) });
const SNAP = 'https://raw.githubusercontent.com/zero-bots/alpha-scanner/main/data/airdrops.json';
const get = (u) => fetch(u, H()).then((r) => r.json()).then((j) => (Array.isArray(j.data) ? j.data : [])).catch(() => []);

async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

export default async function handler(req, res) {
  try {
    const [list, manual] = await Promise.all([get(LIST), manualData()]);
    if (!list.length) throw new Error('empty');
    const now = Date.now(), drops = list.filter(isDrop);
    const upcoming = list.filter((t) => +t.listingTime > now).map((t) => summarize(t, [], [], manual)).sort((a, b) => a.t - b.t);
    const past = drops.filter((t) => +t.listingTime && +t.listingTime <= now);
    const rows = await pool(past, 16, async (t) => {
      const id = `${t.alphaId}USDT`;
      const [hk, dk] = await Promise.all([get(`${KL}?symbol=${id}&interval=1h&startTime=${t.listingTime}&limit=24`), get(`${KL}?symbol=${id}&interval=1d&limit=1000`)]);
      return summarize(t, hk, dk, manual);
    });
    rows.sort((a, b) => b.t - a.t);
    if (!rows.length && !upcoming.length) throw new Error('no rows');
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    res.status(200).json({ at: now, upcoming, rows, totals: totals(rows) });
  } catch (e) {
    // Binance unreachable: serve the last daily snapshot (written by the snap job) instead of an empty page
    const snap = await fetch(SNAP, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    res.setHeader('Cache-Control', 'public, s-maxage=120');
    if (snap && Array.isArray(snap.rows)) return res.status(200).json({ ...snap, upcoming: (snap.upcoming || []).filter((u) => u.t > Date.now()), stale: true });
    res.status(502).json({ upcoming: [], rows: [], error: 'source unavailable' });
  }
}

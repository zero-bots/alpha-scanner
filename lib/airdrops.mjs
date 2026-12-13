// Binance Alpha airdrop / TGE tracker built only from Binance's public Alpha data:
// the Alpha token list (onlineAirdrop / onlineTge / listingTime) and Alpha klines.
// Points threshold and tokens per user are not in any public Binance feed, so they come
// only from data/airdrops-manual.json (filled by hand from official Binance posts) or stay null.
const num = (v) => (v == null || v === '' || !isFinite(+v) ? null : +v);

// k rows: [openTime, open, high, low, close, ...] as strings
export function summarize(t, hourK, dayK, manual = {}) {
  const claim = hourK && hourK.length ? num(hourK[0][4]) : null; // close of the first 1h candle after listing
  let ath = null, athT = null;
  for (const r of dayK || []) { const h = num(r[2]); if (h != null && (ath == null || h > ath)) { ath = h; athT = +r[0]; } }
  for (const r of hourK || []) { const h = num(r[2]); if (h != null && (ath == null || h > ath)) { ath = h; athT = +r[0]; } }
  // ATL since listing: lowest low of the same candles (day candles before listing are ignored)
  let atl = null, atlT = null; const t0 = num(t.listingTime) || 0;
  for (const r of [...(dayK || []), ...(hourK || [])]) { const l = num(r[3]); if (l != null && l > 0 && +r[0] >= t0 - 864e5 && (atl == null || l < atl)) { atl = l; atlT = +r[0]; } }
  const now = num(t.price), m = manual[t.symbol] || {};
  // the live price is a real trade too: candles can lag it (or fail to load), so it bounds ATH / ATL
  if (now != null && ath != null && now > ath) { ath = now; athT = Date.now(); }
  if (now != null && now > 0 && atl != null && now < atl) { atl = now; atlT = Date.now(); }
  const amount = num(m.amount), points = num(m.points);
  const pSrc = points == null && amount == null ? null : m.via === 'drop' ? 'drop' : 'manual'; // where points/amount came from
  return {
    sym: t.symbol, name: t.name, ca: t.contractAddress || null, chain: t.chainName, icon: t.iconUrl || null, alphaId: t.alphaId,
    kind: t.onlineTge ? 'tge' : 'airdrop', t: num(t.listingTime),
    points, amount, pSrc, src: typeof m.src === 'string' && /^https:\/\/(www\.binance\.com|x\.com|twitter\.com)\//.test(m.src) ? m.src : null,
    claim, now, ath, athT, atl, atlT,
    chg: claim && now != null ? +((now / claim - 1) * 100).toFixed(2) : null,
    athX: claim && ath ? +(ath / claim).toFixed(2) : null,
    vClaim: amount != null && claim != null ? +(amount * claim).toFixed(2) : null,
    vNow: amount != null && now != null ? +(amount * now).toFixed(2) : null,
    vAth: amount != null && ath != null ? +(amount * ath).toFixed(2) : null,
    vAtl: amount != null && atl != null ? +(amount * atl).toFixed(2) : null,
    mc: num(t.marketCap), spot: !!t.listingCex, offline: !!t.offline,
  };
}

export function totals(rows) {
  const c = rows.filter((r) => r.chg != null), v = rows.filter((r) => r.vClaim != null && r.vNow != null);
  const avg = (a) => (a.length ? +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2) : null);
  return {
    n: rows.length, priced: c.length,
    below: c.length ? +((c.filter((r) => r.chg < 0).length / c.length) * 100).toFixed(1) : null,
    medChg: c.length ? (() => { const s = c.map((r) => r.chg).sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; })() : null,
    avgClaim: avg(v.map((r) => r.vClaim)), avgNow: avg(v.map((r) => r.vNow)),
  };
}

export const isDrop = (t) => !!(t.onlineAirdrop || t.onlineTge);

// Daily snapshot of the scan, kept in git so the site can show history (score per day, wallet changes, Top 5 record).
const r2 = (x) => (x == null || !isFinite(x) ? null : +(+x).toPrecision(6));
export function compact(scan) {
  const top = new Set(scan.top5 || []);
  return (scan.tokens || []).map((t) => ({
    id: t.alphaId, s: t.symbol, p: r2(t.price), sc: t.total ?? null, t5: top.has(t.alphaId) ? 1 : 0,
    mc: r2(t.mc), h: t.holders ?? null, t10: r2(t.top10), sm: t.hold?.smartMoneyHolders ?? t.smartMoneyHolders ?? null,
    kol: t.hold?.kolHolders ?? t.kolHolders ?? null, dev: r2(t.hold?.devHoldingPercent), ins: r2(t.hold?.insiderHoldingPercent),
  }));
}
// series: { [alphaId]: [[day, score, price, top5]] }, newest last, at most `keep` days
export function addSeries(series, day, rows, keep = 120) {
  for (const r of rows) {
    const a = (series[r.id] ||= []).filter((x) => x[0] !== day);
    a.push([day, r.sc, r.p, r.t5]);
    series[r.id] = a.slice(-keep);
  }
  return series;
}

// totals over the live Alpha list: 24h volume, coin count, coins up / down over 24h
export function mktTotals(T, at = Date.now()) {
  return { at, vol: Math.round(T.reduce((a, t) => a + (+t.volRaw || 0), 0)), n: T.length, up: T.filter((t) => t.ch24h > 0).length, dn: T.filter((t) => t.ch24h < 0).length };
}

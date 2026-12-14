// Top 6 track record from data/hist/series.json ({id:[[day, score, price, inTop6]]}), used by the home page and /formula.
// Each daily Top 6 entry is compared with the same coin's recorded price 7 and 30 days later; until then it is pending.
// A "hit" = higher after that many days. Real recorded prices only, nothing estimated.
function trackRecord(S) {
  const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const out = { e: [], first: null }, mk = (n) => ({ n: 0, hit: 0, sum: 0, pend: 0, due: null });
  out.r7 = mk(); out.r30 = mk();
  for (const id in S) {
    const px = new Map(S[id].map((x) => [x[0], x[2]]));
    for (const x of S[id]) if (x[3] && x[2] > 0) {
      const e = { id, d: x[0], p: x[2] };
      for (const [k, n] of [['r7', 7], ['r30', 30]]) {
        const later = px.get(add(x[0], n)), R = out[k];
        if (later > 0) { e[k] = (later / x[2] - 1) * 100; R.n++; R.sum += e[k]; if (e[k] > 0) R.hit++; }
        else { R.pend++; const due = add(x[0], n); if (!R.due || due < R.due) R.due = due; }
      }
      out.e.push(e); if (!out.first || x[0] < out.first) out.first = x[0];
    }
  }
  for (const k of ['r7', 'r30']) { const R = out[k]; R.rate = R.n ? R.hit / R.n * 100 : null; R.avg = R.n ? R.sum / R.n : null; }
  return out;
}

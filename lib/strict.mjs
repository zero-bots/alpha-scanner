// Strict 10 (S1–S10), on top of the core 10. S1, S2, S9 are backtested (scripts/backtest.mjs); the rest are not. Learned from Alpha coins that later pumped hard on
// Binance Futures (COAI, MYX, ARIA, H, PIPPIN, SKYAI, BAS, RIVER, JCT, BTW). Holder, liquidity,
// OI, funding and long/short values are TODAY's numbers, so this is a pattern, not proof.
// Each check returns { s: 'pass' | 'fail' | 'unk', v: raw number used (or null) }.
export const STRICT = {
  onboardMaxDays: 365, // S1 Futures listed ≤ 365 days ago
  athWithin: 50,       // S2 price within 50% of the all-time high (backtest: deep drawdowns did worse)
  top10Min: 80,        // S3 top 10 holders ≥ 80%
  liqToMcMax: 0.05,    // S4 Alpha liquidity ≤ 5% of market cap
  oiToMcMin: 0.2,      // S5 open interest ≥ 20% of market cap
  fundingMax: 0.00005, // S6 last funding rate ≤ 0.005%
  futVolToMcMin: 1,    // S7 Futures 24h volume ≥ 100% of market cap
  lsMax: 1.2,          // S8 global long/short account ratio ≤ 1.2
  mom30Min: 50,        // S9 momentum: 30-day return > +50% (replaced MC ≤ $60M, which showed no edge)
  holdersMin: 10000,   // S10 holders ≥ 10,000
};

const ok = (v) => v != null && Number.isFinite(v);
const ge = (v, min) => (ok(v) ? { s: v >= min ? 'pass' : 'fail', v } : { s: 'unk', v: null });
const le = (v, max) => (ok(v) ? { s: v <= max ? 'pass' : 'fail', v } : { s: 'unk', v: null });
const ratio = (a, b) => (ok(a) && b ? a / b : null);

export function strictChecks(t, now = Date.now()) {
  const S = STRICT, h = t.hist;
  const checks = [
    le(t.futOnboard ? (now - t.futOnboard) / 864e5 : null, S.onboardMaxDays),
    le(h && ok(h.fromAth) ? -h.fromAth : null, S.athWithin),
    ge(t.top10, S.top10Min),
    le(ratio(t.liquidity, t.mc), S.liqToMcMax),
    ge(ratio(t.oiUsd, t.mc), S.oiToMcMin),
    le(t.funding, S.fundingMax),
    ge(ratio(t.futVol24h, t.mc), S.futVolToMcMin),
    le(t.lsRatio, S.lsMax),
    h && ok(h.ch30) ? { s: h.ch30 > S.mom30Min ? 'pass' : 'fail', v: h.ch30 } : { s: 'unk', v: null },
    ge(t.holders, S.holdersMin),
  ];
  return { checks, score: checks.filter((x) => x.s === 'pass').length };
}

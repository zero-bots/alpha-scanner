// Number to 2 significant digits, never in exponent form: 0.0254 → "0.025", 0.312 → "0.31", 12.4 → "12", 138 → "140".
// Used for ratios shown as percent (Vol / MC, OI / MC …), where rounding to whole percent hid everything under 0.5%.
function sig2(v) {
  if (v == null || !isFinite(v)) return null;
  if (v === 0) return '0';
  const r = +v.toPrecision(2), d = Math.max(0, 1 - Math.floor(Math.log10(Math.abs(r)))); // decimals from the rounded value: 9.96 → 10, not 10.0
  return r.toFixed(Math.min(d, 20));
}

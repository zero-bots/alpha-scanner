// Number to 2 significant digits, never in exponent form: 0.0254 → "0.025", 0.312 → "0.31", 12.4 → "12", 138 → "140".
// Used for ratios shown as percent (Vol / MC, OI / MC …), where rounding to whole percent hid everything under 0.5%.
function sig2(v) {
  if (v == null || !isFinite(v)) return null;
  if (v === 0) return '0';
  const r = +v.toPrecision(2), d = Math.max(0, 1 - Math.floor(Math.log10(Math.abs(r)))); // decimals from the rounded value: 9.96 → 10, not 10.0
  return r.toFixed(Math.min(d, 20));
}

// Binance Alpha MC vs CoinGecko MC: how many times one is the other (≥ 1), or null when either is missing. Over 2 the page warns.
function mcGap(a, b) { return a > 0 && b > 0 ? Math.max(a, b) / Math.min(a, b) : null; }

// X post length the way X counts it (twitter-text v3): any link = 23, chars outside the Latin/punctuation ranges (emoji, CJK, Vietnamese tone marks) = 2.
function xLen(s) {
  s = String(s).replace(/https?:\/\/\S+|\b(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*/gi, 'x'.repeat(23));
  let n = 0;
  for (const ch of s) { const c = ch.codePointAt(0); n += c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2; }
  return n;
}
// Longest post that fits: f(k) builds the post with the first k of n items; drops items from the end until it fits.
function xFit(f, n, max = 280) { for (let k = n; k > 0; k--) { const s = f(k); if (xLen(s) <= max) return s; } return f(0); }
// Cashtag only where X makes one (letters first, then letters/digits); other symbols stay plain.
function ctag(sym) { return /^[A-Za-z][A-Za-z0-9_]{0,14}$/.test(sym) ? '$' + sym : sym; }

// Multicall3 aggregate3 encode/decode for ERC-20 balanceOf, no dependencies. Same code is inlined in index.html (wallet view).
export const MC3 = '0xcA11bde05977b3631167028862bE2a173976CA11';
const w = (h) => h.replace(/^0x/, '').toLowerCase().padStart(64, '0');
export function encBalances(tokens, owner) {
  const n = tokens.length, data = '70a08231' + w(owner);
  let head = w('20') + w(n.toString(16)), body = '';
  for (let i = 0; i < n; i++) head += w((n * 32 + i * 192).toString(16));
  for (const t of tokens) body += w(t) + w('1') + w('60') + w('24') + data + '0'.repeat(56);
  return '0x82ad56cb' + head + body;
}
export function decBalances(hex) {
  const h = hex.replace(/^0x/, ''), word = (i) => h.slice(i * 64, i * 64 + 64), at = (i) => parseInt(word(i), 16);
  const base = at(0) / 32, n = at(base), out = [];
  for (let i = 0; i < n; i++) {
    const t = base + 1 + at(base + 1 + i) / 32, ok = at(t) === 1, bo = t + at(t + 1) / 32, len = at(bo);
    out.push(ok && len >= 32 ? BigInt('0x' + word(bo + 1)) : null);
  }
  return out;
}

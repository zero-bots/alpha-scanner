import test from 'node:test';
import assert from 'node:assert';
import { encBalances, decBalances, MC3 } from './mc3.mjs';
test('encode is the right length and selector', () => {
  const x = encBalances(['0x' + '1'.repeat(40), '0x' + '2'.repeat(40)], '0x' + '3'.repeat(40));
  assert.ok(x.startsWith('0x82ad56cb')); assert.equal((x.length - 10) / 64, 2 + 2 + 2 * 6);
});
test('decode a hand-built aggregate3 result', () => {
  const w = (n) => n.toString(16).padStart(64, '0');
  // Result[] with 2 entries: (true, 32-byte 5), (false, empty)
  const r = w(0x20) + w(2) + w(0x40) + w(0x40 + 0x80) + w(1) + w(0x40) + w(32) + w(5) + w(0) + w(0x40) + w(0);
  assert.deepEqual(decBalances('0x' + r), [5n, null]);
});
test('live BSC call (skipped offline)', { skip: !process.env.LIVE }, async () => {
  const toks = ['0x55d398326f99059fF775485246999027B3197955'];
  const r = await fetch('https://bsc-dataseed.binance.org/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to: MC3, data: encBalances(toks, '0x8894e0a0c962cb723c1976a4421c95949be2d4e3') }, 'latest'] }) }).then((r) => r.json());
  const b = decBalances(r.result); assert.equal(b.length, 1); assert.ok(b[0] > 0n);
});

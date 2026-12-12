import test from 'node:test';
import assert from 'node:assert';
import { mktTotals } from './snap.mjs';
test('mktTotals sums volume and counts up/down', () => {
  assert.deepEqual(mktTotals([{ volRaw: 10, ch24h: 1 }, { volRaw: '5', ch24h: -2 }, { ch24h: 0 }], 1), { at: 1, vol: 15, n: 3, up: 1, dn: 1 });
});

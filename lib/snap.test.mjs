import test from 'node:test';
import assert from 'node:assert';
import { mktTotals } from './snap.mjs';
test('mktTotals sums volume and counts up/down', () => {
  assert.deepEqual(mktTotals([{ volRaw: 10, ch24h: 1 }, { volRaw: '5', ch24h: -2 }, { ch24h: 0 }], 1), { at: 1, vol: 15, n: 3, up: 1, dn: 1 });
});

import { ran7 } from './scan.mjs';
test('v1.2 gate: up more than 50% in 7 days is out, unknown stays in', () => {
  assert.equal(ran7({ hist: { ch7: 84.7 } }), true);
  assert.equal(ran7({ hist: { ch7: 50 } }), false);
  assert.equal(ran7({ hist: { ch7: null } }), false);
});

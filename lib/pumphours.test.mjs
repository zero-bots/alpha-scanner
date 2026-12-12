import test from 'node:test';
import assert from 'node:assert';
import { tally } from '../research/pump-hours.mjs';
test('tally counts +10% / -10% hourly candles by UTC hour', () => {
  const o = { n: Array(24).fill(0), up: Array(24).fill(0), dn: Array(24).fill(0) };
  const t = Date.UTC(2026, 0, 1, 13);
  tally([[t, 1, 1.2, 1, 1.15], [t, 1, 1, 0.8, 0.85], [t + 36e5, 1, 1.05, 1, 1.05], [t, 0, 0, 0, 0]], o);
  assert.equal(o.n[13], 2); assert.equal(o.up[13], 1); assert.equal(o.dn[13], 1); assert.equal(o.n[14], 1); assert.equal(o.up[14], 0);
});

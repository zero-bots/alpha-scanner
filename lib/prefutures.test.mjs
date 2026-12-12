import test from 'node:test';
import assert from 'node:assert';
import { q, match } from '../research/pre-futures.mjs';
test('quantile and range match', () => {
  assert.equal(q([1, 2, 3, 4, 5], 0.5), 3); assert.equal(q([10, 20], 0.25), 12.5); assert.equal(q([], 0.5), null);
  const R = { vol: [100, 200], age: [10, 100], mc: [1e6, 1e8] };
  assert.deepEqual(match({ vol7: 150, age: 50, mc: 5e6 }, R), { vol: true, age: true, mc: true });
  assert.deepEqual(match({ vol7: 50, age: 5, mc: 2e8 }, R), { vol: false, age: false, mc: false });
});

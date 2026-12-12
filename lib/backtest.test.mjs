import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evalToken } from '../scripts/backtest.mjs';

test('backtest flags a 3x outcome and the new core rules on a fixture', () => {
  // 30 flat days at 1, a recovery to 1.5 on day 35, then a run to 5.8 within the next 30 days
  const rows = [];
  for (let i = 0; i < 100; i++) {
    const c = i < 30 ? 1 : i < 36 ? 1 + (i - 29) * 0.1 : i < 50 ? 1.6 + (i - 35) * 0.3 : 2;
    rows.push([i, c, c * 1.02, c * 0.98, c, 0, 0, 2e7 * c]);
  }
  const e = evalToken(rows, 2e7); // MC = 20M × price
  const day35 = e[35 - 30];
  assert.equal(day35.newCore, true);
  assert.equal(day35.x3, true);
  assert.equal(e[0].newCore, false); // flat: no recovery from the 30d low
});

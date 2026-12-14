import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = {}; vm.runInNewContext(readFileSync(new URL('../track.js', import.meta.url), 'utf8') + ';this.trackRecord=trackRecord', ctx);

test('trackRecord: 7-day results, hit rate, pending entries', () => {
  const t = ctx.trackRecord({ A: [['2026-01-01', 1, 1, 1], ['2026-01-08', 1, 2, 0]], B: [['2026-01-01', 1, 4, 1], ['2026-01-08', 1, 3, 0]], C: [['2026-01-05', 1, 1, 1]] });
  assert.equal(t.r7.n, 2); assert.equal(t.r7.hit, 1); assert.equal(t.r7.rate, 50); assert.equal(t.r7.pend, 1);
  assert.equal(t.r7.due, '2026-01-12'); assert.equal(Math.round(t.r7.avg), 38); assert.equal(t.r30.n, 0); assert.equal(t.first, '2026-01-01');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { clean } from '../api/ask.js';

test('ask: only whitelisted, well-typed values survive', () => {
  assert.deepEqual(clean({ mcMax: 50, oi3Min: 0, np: true, scr: 'squeeze', sort: 'mcA', asc: true, min: 12, chain: 'BSC' }),
    { mcMax: 50, oi3Min: 0, np: 1, scr: 'squeeze', sort: 'mcA', asc: 1, min: 12, chain: 'BSC' });
  assert.deepEqual(clean({ mcMax: '50', evil: 1, scr: 'x', sort: 'constructor', min: 99, chain: 'Mars', np: 'yes', mcMin: Infinity }), {});
});

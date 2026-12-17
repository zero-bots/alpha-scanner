import test from 'node:test';
import assert from 'node:assert/strict';
import { ttl } from '../server.mjs';
import { route } from '../netlify/functions/api.mjs';

test('cache ttl follows public s-maxage + stale-while-revalidate only', () => {
  assert.deepEqual(ttl('public, s-maxage=900, stale-while-revalidate=3600'), { fresh: 900000, stale: 3600000 });
  assert.equal(ttl('no-store'), null);
  assert.equal(ttl('private, s-maxage=60'), null);
});
test('vercel.json rewrites map to the same handlers', () => {
  assert.deepEqual(route('/api/tg-alerts'), ['tg', { alerts: '1' }]);
  assert.deepEqual(route('/api/health'), ['list', { health: '1' }]);
  assert.deepEqual(route('/c/MYX'), ['c', { t: 'MYX' }]);
  assert.deepEqual(route('/api/scan'), ['scan', {}]);
});

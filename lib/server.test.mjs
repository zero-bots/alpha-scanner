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

test('data files come from GitHub main, cached, null on 404 or error', async () => {
  const { fresh, RAW } = await import('../server.mjs');
  let calls = 0;
  const ok = async (u) => { calls++; assert.equal(u, RAW + '/data/x1.json'); return new Response('{"a":1}'); };
  assert.equal(String(await fresh('/data/x1.json', ok)), '{"a":1}');
  assert.equal(String(await fresh('/data/x1.json', ok)), '{"a":1}');
  assert.equal(calls, 1);
  assert.equal(await fresh('/data/x2.json', async () => new Response('', { status: 404 })), null);
  assert.equal(await fresh('/data/x3.json', async () => { throw new Error('down'); }), null);
});

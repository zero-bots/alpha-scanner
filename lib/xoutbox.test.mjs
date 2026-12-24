import test from 'node:test';
import assert from 'node:assert/strict';
import xoutbox, { pendingX } from './xoutbox.mjs';
import { tweet } from './xpost.mjs';
import { plan } from '../scripts/x-tick.mjs';

const T = Date.UTC(2026, 11, 26, 12), min = 6e4;
const store = (claimAt) => ({ drops: { a: { sym: 'ABC', t: T, status: 'posted', claimAt } }, xOutbox: [
  { kind: 'drop-new', id: 'a', text: 'new $ABC' },
  ...(claimAt ? [{ kind: 'drop-claim', id: 'a', text: '⏰ Claim opens in 20 min', replyPoll: { options: ['Claimed', 'Missed'], minutes: 60 } }] : []),
  { kind: 'drop-new', id: 'gone', text: 'no record' }] });

test('outbox: announcement, then the reminder with the real minutes left, nothing after opening', () => {
  assert.deepEqual(pendingX(store(), T - 300 * min), [{ key: 'drop-new:a', text: 'new $ABC' }]);
  const p = pendingX(store(1), T - 7 * min);
  assert.deepEqual(p.map((x) => x.key), ['drop-claim:a']);
  assert.equal(p[0].text, '⏰ Claim opens in 7 min');
  assert.deepEqual(pendingX(store(1), T), []);
  assert.deepEqual(pendingX({}, T), []);
});

test('outbox endpoint needs the cron secret', async () => {
  process.env.TG_WEBHOOK_SECRET = 's';
  let code; const res = { status: (c) => ((code = c), res), end: () => res, json: () => res };
  await xoutbox({ method: 'POST', headers: { 'x-cron-secret': 'no' } }, res);
  assert.equal(code, 401);
});

test('plan: drop posts are X only and sent once', async () => {
  const src = { list: async () => [], scan: async () => ({ tokens: [], top5: [] }), drops: async () => ({}), outbox: async () => [{ key: 'drop-new:a', text: 't' }] };
  const st = {}, now = new Date('2026-12-26T01:00:00Z');
  assert.deepEqual(await plan(now, st, src), [{ key: 'drop-new:a', text: 't', xOnly: true }]);
  st.posted['drop-new:a'] = 'x';
  assert.deepEqual(await plan(now, st, src), []);
});

test('tweet: poll goes in the post body', async () => {
  let body; const f = async (u, o) => { body = JSON.parse(o.body); return { status: 201, ok: true, text: async () => '{}' }; };
  const k = { key: 'k', secret: 's', token: 't', tokenSecret: 'ts' };
  await tweet('hi', k, f, { options: ['A', 'B'], minutes: 60 });
  assert.deepEqual(body, { text: 'hi', poll: { options: ['A', 'B'], duration_minutes: 60 } });
  await tweet('hi', k, f);
  assert.deepEqual(body, { text: 'hi' });
});

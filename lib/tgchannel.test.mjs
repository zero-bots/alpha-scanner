import test from 'node:test';
import assert from 'node:assert/strict';
import channel from './tgchannel.mjs';
const run = async (req) => { let code, body; const res = { status: (c) => ((code = c), res), end: () => res, json: (b) => ((body = b), res) }; await channel(req, res); return { code, body }; };
test('tg-channel: rejects wrong secret and bad chat', async () => {
  process.env.TG_WEBHOOK_SECRET = 's'; process.env.TG_BOT_TOKEN = 't';
  assert.equal((await run({ method: 'POST', headers: { 'x-cron-secret': 'x' }, body: {} })).code, 401);
  assert.equal((await run({ method: 'POST', headers: { 'x-cron-secret': 's' }, body: { chat: 'me', text: 'hi' } })).code, 400);
});

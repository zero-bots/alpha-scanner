import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

process.env.TG_BOT_TOKEN = 'x'; process.env.TG_WEBHOOK_SECRET = 's';
const snap = JSON.parse(await readFile(new URL('../data/snapshot.json', import.meta.url)));
const sent = [];
globalThis.fetch = async (url, o) => {
  if (String(url).includes('api.telegram.org')) { sent.push({ m: url.split('/').pop(), b: JSON.parse(o.body) }); return { ok: true }; }
  return { ok: true, json: async () => snap };
};
const { default: handler } = await import('../api/tg.js');
const call = (body, secret = 's') => new Promise((done) => {
  const res = { code: 0, status(c) { this.code = c; return this; }, json() { done(this.code); }, end() { done(this.code); } };
  handler({ method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body }, res);
});
const msg = (text, id = 7) => ({ message: { chat: { id }, text } });

test('rejects a wrong secret', async () => { assert.equal(await call(msg('/help'), 'bad'), 401); });

test('/start asks EN/VI, choice is remembered, every reply has the disclaimer', async () => {
  sent.length = 0;
  await call(msg('/start'));
  const kb = sent[0].b.reply_markup.inline_keyboard[0];
  assert.deepEqual(kb.map((b) => b.text), ['English', 'Tiếng Việt']);
  await call({ callback_query: { id: 'q', data: kb[1].callback_data, message: { chat: { id: 7 } } } });
  await call(msg('/top5'));
  const last = sent.at(-1).b.text;
  assert.match(last, /Top 5 tiềm năng/);
  assert.match(last, /Không phải lời khuyên đầu tư/);
  await call(msg('/coin ' + snap.tokens[0].symbol));
  assert.match(sent.at(-1).b.text, /\/20/);
});

test('unknown language: asks first and carries the command in the button', async () => {
  sent.length = 0;
  await call(msg('/coin XYZ', 99));
  assert.equal(sent[0].b.reply_markup.inline_keyboard[0][0].callback_data, 'l:en:/coin XYZ');
  await call({ callback_query: { id: 'q', data: 'l:en:/coin XYZ', message: { chat: { id: 99 } } } });
  assert.match(sent.at(-1).b.text, /No coin "XYZ"/);
  assert.match(sent.at(-1).b.text, /Not financial advice · DYOR · No token issued/);
});

test('/alerts and /coin answer with live data and the disclaimer', async () => {
  sent.length = 0;
  await call({ callback_query: { id: 'q', data: 'l:en:/alerts', message: { chat: { id: 5 } } } });
  assert.match(sent.at(-1).b.text, /Pumping now/);
  assert.match(sent.at(-1).b.text, /Not financial advice · DYOR · No token issued/);
});

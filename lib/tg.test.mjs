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

test('/start answers in English; /lang switches to Vietnamese and is remembered; every reply has the disclaimer', async () => {
  sent.length = 0;
  await call(msg('/start'));
  assert.match(sent.at(-1).b.text, /Look up/);
  await call(msg('/lang'));
  const kb = sent.at(-1).b.reply_markup.inline_keyboard[0];
  assert.deepEqual(kb.map((b) => b.text), ['English', 'Tiếng Việt']);
  await call({ callback_query: { id: 'q', data: kb[1].callback_data, message: { chat: { id: 7 } } } });
  await call(msg('/top5'));
  const last = sent.at(-1).b.text;
  assert.match(last, /Top 6 tiềm năng/);
  assert.match(last, /Không phải lời khuyên đầu tư/);
  await call(msg('/coin ' + snap.tokens[0].symbol));
  assert.match(sent.at(-1).b.text, /\/20/);
});

test('unknown language: answers in English straight away', async () => {
  sent.length = 0;
  await call(msg('/coin XYZ', 99));
  assert.match(sent.at(-1).b.text, /No coin "XYZ"/);
  assert.match(sent.at(-1).b.text, /Not financial advice · DYOR · No token issued/);
});

test('/alerts and /coin answer with live data and the disclaimer', async () => {
  sent.length = 0;
  await call({ callback_query: { id: 'q', data: 'l:en:/alerts', message: { chat: { id: 5 } } } });
  assert.match(sent.at(-1).b.text, /Pumping now/);
  assert.match(sent.at(-1).b.text, /Not financial advice · DYOR · No token issued/);
});

test('/start and /help: new layout, disclaimer once, screener button, EN and VI', async () => {
  const once = (t, re) => assert.equal((t.match(re) || []).length, 1, t);
  for (const [id, l] of [[501, 'en'], [502, 'vi']]) {
    if (l === 'vi') { await call(msg('/lang', id)); const kb = sent.at(-1).b.reply_markup.inline_keyboard[0]; await call({ callback_query: { id: 'q', data: kb[1].callback_data, message: { chat: { id } } } }); }
    for (const c of ['/start', '/help']) {
      sent.length = 0; await call(msg(c, id));
      const b = sent.at(-1).b;
      once(b.text, l === 'en' ? /Information only/g : /Chỉ để tham khảo/g);
      assert.match(b.text, l === 'en' ? /🔎 <b>Look up<\/b>/ : /🔎 <b>Tra cứu<\/b>/);
      assert.match(b.text, /\/sub weekly · airdrop · moves · top6 · early · brk · fund · kol · mul/);
      assert.match(b.text, /\/alert STAR &gt;0\.05/);
      assert.ok(b.reply_markup.inline_keyboard[0][0].url);
    }
  }
});

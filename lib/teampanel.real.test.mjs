// The team panel with the real lib/autopost.mjs: only the network is faked.
import test from 'node:test';
import assert from 'node:assert/strict';

Object.assign(process.env, { TG_BOT_TOKEN: 'x', TG_WEBHOOK_SECRET: 's', ALPHA_DATA_TOKEN: 'd', TG_ADMINS: '1', TG_CHANNEL: '@chan', X_API_KEY: 'k', X_API_SECRET: 'k', X_ACCESS_TOKEN: 'k', X_ACCESS_SECRET: 'k', X_VI_ACCESS_TOKEN: 'v', X_VI_ACCESS_SECRET: 'v', TG_CHANNEL_VI: '@chanvi' });
delete process.env.X_POST_MODE;
const files = { 'subs.json': { team: { chat: -1 } } }; let sent = [], x = [];
const tokens = [...Array(8)].map((_, i) => ({ symbol: 'C' + i, alphaId: 'A' + i, ch24h: i - 3.5, liquidity: 1e6, volRaw: 1e6, mul: 1, mc: 1e7, price: 1 }));
const j = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (url, o = {}) => {
  url = String(url); const isForm = o.body instanceof FormData;
  if (url.includes('/file/bot')) return new Response(new Uint8Array([1, 2, 3]));
  if (url.includes('api.telegram.org')) { const m = url.split('/').pop(); if (m === 'getFile') return j({ ok: true, result: { file_path: 'p/a.jpg' } }); sent.push({ m, ...(isForm ? Object.fromEntries(o.body) : JSON.parse(o.body)) }); return j({ ok: true, result: { message_id: 5 } }); }
  if (url.includes('api.github.com')) { const f = url.split('/').pop(); if (o.method === 'PUT') { files[f] = JSON.parse(Buffer.from(JSON.parse(o.body).content, 'base64')); return j({}); } return files[f] ? j({ sha: 'a', content: Buffer.from(JSON.stringify(files[f])).toString('base64') }) : j({}, 404); }
  if (/(x|twitter)\.com/.test(new URL(url).hostname)) { x.push(url); return j({ data: { id: '9' } }); }
  if (url.includes('/api/list')) return j({ tokens });
  throw new Error('unexpected ' + url);
};
const { default: h } = await import('../api/tg.js');
const call = (body) => { sent = []; return new Promise((done) => { const res = { status() { return this; }, json: done, end: done }; h({ method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 's' }, body }, res); }); };
const chat = { id: -1, type: 'supergroup' }, from = { id: 2, first_name: 'An' };
const say = (m) => call({ message: { message_id: 1, chat, from, ...m } }), press = (data) => call({ callback_query: { id: 'q', data, from, message: { message_id: 5, chat } } });
const button = (text) => sent.flatMap((s) => s.reply_markup?.inline_keyboard?.flat() || []).find((b) => b.text.includes(text)).callback_data;
const channel = (c = '@chan') => sent.filter((s) => s.chat_id === c);
const reply = () => ({ reply_to_message: { from: { username: 'ZeroBotsAlphaBot' }, text: sent.at(-1).text } });

test('panel lists every real kind and place, and each switch works', async () => {
  await say({ text: '/post' });
  for (const w of ['Airdrop mới', 'Top 5 tăng 24h', '20:05', '22:00', '@chanvi', 'X Việt', 'chạy thử']) assert.ok(sent[0].text.includes(w), w);
  for (const k of ['all', 'x_en', 'x_vi', 'tg_en', 'tg_vi', 'top6']) { await press('p:off:' + k); assert.ok(files['autopost.json'].off[k], k); await press('p:on:' + k); assert.ok(!files['autopost.json'].off[k], k); }
});
test('post now: each place gets its own language, exactly as previewed; X stays a draft', async () => {
  await press('p:now:up5'); assert.equal(channel().length, 0);
  const [en, vi] = sent.filter((s) => s.m === 'sendPhoto'); assert.match(en.caption, /C7/); assert.notEqual(en.caption, vi.caption); assert.notEqual(en.photo, vi.photo);
  tokens[7].ch24h = -50; await press(button('✅')); tokens[7].ch24h = 3.5;
  assert.deepEqual([channel()[0].caption, channel('@chanvi')[0].caption], [en.caption, vi.caption]); assert.equal(x.length, 0);
  assert.match(sent.at(-1).text, /✅ Telegram Anh: đã đăng/); assert.match(sent.at(-1).text, /✅ X Việt: lưu nháp/);
});
test('free post in two languages with a picture, only the ticked places', async () => {
  await say({ photo: [{ file_id: 'f', file_size: 3 }], caption: '/new Hello <3' }); await say({ text: 'Xin chào', ...reply() });
  await press(button('Telegram Việt')); await press(button('✅ Đăng 3'));
  assert.equal(channel()[0].caption, 'Hello <3'); assert.equal(channel()[0].photo.size, 3); assert.equal(channel('@chanvi').length, 0); assert.match(sent.at(-1).text, /X Việt: lưu nháp/);
  await say({ photo: [{ file_id: 'f' }], caption: '/new' }); await say({ text: '-', ...reply() }); await press(button('✅ Đăng 2')); assert.equal(channel().length, 1); // picture without words
});
test('/drop from the group to every place, once; the switch stops it', async () => {
  const t = new Date(Date.now() + 5 * 36e5).toISOString();
  await say({ text: `/drop C1 230 1500 fcfs ${t.slice(0, 10)} ${t.slice(11, 16)}` }); const ok = button('✅');
  assert.match(sent.at(-1).text, /sẽ đăng lên: Telegram Anh, Telegram Việt, X Anh, X Việt/);
  await press('p:off:drop'); await press(ok); assert.match(sent.at(-1).text, /❌ Bài airdrop đang tắt/); await press('p:on:drop');
  await press(ok); assert.equal(channel().length, 1); assert.equal(channel('@chanvi').length, 1); assert.match(sent.at(-1).text, /✅ Telegram Việt/);
  await press(ok); assert.equal(channel().length, 0); assert.match(sent.at(-1).text, /xử lý rồi/);
});
test('with X live and keys in place, the same buttons really post', async () => {
  process.env.X_POST_MODE = 'live';
  await say({ text: '/new hello' }); await say({ text: '-', ...reply() }); await press(button('Telegram Anh')); await press(button('✅ Đăng 1')); assert.equal(x.length, 1); assert.equal(channel().length, 0); assert.match(sent.at(-1).text, /✅ X Anh: đã đăng/);
  await say({ text: '/new $AAA $BBB' }); await say({ text: '-', ...reply() }); assert.match(sent.at(-1).text, /X không nhận bài này/); assert.throws(() => button('X Anh'));
  delete process.env.X_POST_MODE;
});

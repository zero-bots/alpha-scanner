import test from 'node:test';
import assert from 'node:assert/strict';
import { panel } from './teampanel.mjs';

Object.assign(process.env, { TG_BOT_TOKEN: 'x', TG_WEBHOOK_SECRET: 's', ALPHA_DATA_TOKEN: 'd', TG_ADMINS: '1' });
const members = { 2: { ok: true, result: { status: 'member' } }, 3: { ok: true, result: { status: 'left' } }, 4: { ok: true, result: { status: 'restricted', is_member: false } } };
let store = {}, refuse = () => false; const sent = [], j = (o) => ({ ok: true, status: 200, json: async () => structuredClone(o), text: async () => '' });
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.includes('api.telegram.org')) { const m = url.split('/').pop(); if (url.includes('/file/')) return { ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer }; if (m === 'getChatMember') return j(members[JSON.parse(o.body).user_id] || { ok: false }); if (m === 'getFile') return j({ ok: true, result: { file_path: 'photos/a.jpg' } }); if (refuse(m)) return j({ ok: false, description: 'no' }); sent.push({ m, ...JSON.parse(o.body) }); return j({ ok: true, result: { message_id: 77 } }); }
  if (url.includes('api.github.com')) {
    if (o.method === 'PUT') { store = JSON.parse(Buffer.from(JSON.parse(o.body).content, 'base64')); return j({}); }
    return j({ sha: 'a', content: Buffer.from(JSON.stringify(store)).toString('base64') });
  }
  return j({ tokens: [] });
};
const { canControl } = await import('./cancontrol.mjs');
const { default: h, useAutopost, useAuth } = await import('../api/tg.js');
const KINDS = [['drop', 'Airdrop mới'], ['claim', 'Nhắc trước 20 phút'], ['up5', 'Top 5 tăng', '20:00'], ['down5', 'Top 5 giảm', '20:05'], ['top6', 'Top 6 tiềm năng', '22:00']].map(([key, name, at]) => ({ key, name, at, manual: !!at }));
const SINKS = ['tg_en', 'tg_vi', 'x_en', 'x_vi'].map((key) => ({ key, net: key.split('_')[0], lang: key.split('_')[1] }));
const st = { paused: false, targets: { tg_en: { name: '@chan', connected: true, mode: 'live', on: true }, tg_vi: { connected: false, on: true }, x_en: { name: '@x', connected: true, mode: 'dry', on: true }, x_vi: { connected: false, on: true } }, kinds: Object.fromEntries(KINDS.map((k) => [k.key, { on: true, at: k.at }])) }, posted = [], composed = [], published = [];
const all = (f) => Object.fromEntries(SINKS.map((k) => [k.key, f(k)]));
const ap = { KINDS, SINKS, status: async () => structuredClone(st), checkX: (t) => (t.length > 280 ? 'quá 280 ký tự' : null),
  setOn: async (k, on) => { if (k === 'all') st.paused = !on; else if (st.targets[k]) st.targets[k].on = on; else st.kinds[k].on = on; },
  preview: async (kind) => ({ kind, posts: all((k) => ({ text: `${kind} ${k.key}`, photo: 'https://x/a.png', html: k.net === 'tg' })) }),
  postNow: async (kind, by, pv, to) => { posted.push([kind, by, pv.posts.tg_en.text, to]); return Object.fromEntries(to.map((k) => [k, { ok: true, dry: k[0] === 'x' }])); },
  compose: async (o) => { composed.push(o); return Object.fromEntries(Object.keys(o.posts).map((k) => [k, { ok: true }])); },
  previewDrop: async (d) => ({ drop: all((k) => ({ text: `new ${d.sym} ${k.key}` })), claim: all(() => ({ text: '<b>claim</b> ' + d.sym })) }),
  publishDrop: async (id, by) => { published.push([id, by]); return id === 'gone' ? { error: 'đã xử lý rồi' } : { results: { tg_en: { ok: true, url: 'https://t.me/chan/1' } } }; } };
const connect = (on) => { for (const k of ['tg_vi', 'x_vi']) st.targets[k].connected = on; };
useAutopost(ap);
const call = (body, extra = {}) => new Promise((done) => { const res = { status() { return this; }, json: done, end: done }; h({ method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 's', 'x-cron-secret': 's' }, body, ...extra }, res); });
const TEAM = -100, say = (text, from = 1, chat = TEAM) => { sent.length = 0; return call({ message: { chat: { id: chat, type: chat < 0 ? 'supergroup' : 'private' }, from: { id: from, first_name: 'A<b' }, text } }); };
const press = (data, from = 2, chat = TEAM) => { sent.length = 0; return call({ callback_query: { id: 'q', data, from: { id: from, first_name: 'An' }, message: { message_id: 5, chat: { id: chat, type: 'supergroup' } } } }); };


test('only the owner can register the group; other groups and strangers get nothing', async () => {
  await say('/post', 2); assert.match(sent[0].text, /chỉ dùng trong nhóm/);
  await say('/team', 2); assert.equal(store.team, undefined);
  await say('/team', 1, 1); assert.equal(store.team, undefined);
  await say('/team@ZeroBotsAlphaBot'); assert.equal(store.team.chat, TEAM);
  await say('/post', 2); assert.match(sent[0].text, /Điều khiển đăng bài/); assert.match(sent[0].text, /chạy thử/);
  await say('/post', 2, -200); assert.match(sent[0].text, /chỉ dùng trong nhóm/);
  await press('p:off:all', 2, -200); assert.equal(st.paused, false); assert.equal(sent[0].show_alert, true);
  await press('p:off:all', 2, 2); assert.equal(st.paused, false);
});

test('group chatter and other bots\' commands are ignored', async () => {
  for (const t of ['hello', 'STAR', '/help@OtherBot']) { await say(t, 2); assert.equal(sent.length, 0, t); }
});

test('switches: one kind, everything, and the panel follows', async () => {
  await press('p:off:down5'); assert.equal(st.kinds.down5.on, false);
  assert.match(sent.find((x) => x.m === 'editMessageText').text, /⚪ <b>Top 5 giảm/); assert.match(sent.at(-1).text, /An đã tắt: Top 5 giảm/);
  await press('p:off:all'); assert.equal(st.paused, true);
  await press('p:on:all'); await press('p:on:down5'); assert.equal(st.paused, false);
  await press('p:off:nope'); assert.equal(sent.length, 1);
});

test('panel shows the four places; an unconnected one has no button', async () => {
  await say('/post', 2); assert.match(sent[0].text, /🔌 Telegram Việt: chưa kết nối/); assert.match(sent[0].text, /🟢 X Anh · @x · chạy thử/);
  assert.equal(labels().some((t) => /Việt/.test(t)), false);
  await press('p:off:x_en'); assert.equal(st.targets.x_en.on, false); assert.match(sent.at(-1).text, /đã tắt: tự động đăng lên X Anh/); await press('p:on:x_en');
});

const labels = () => sent.at(-1).reply_markup.inline_keyboard.flat().map((b) => b.text);
const btn = (t) => sent.at(-1).reply_markup.inline_keyboard.flat().find((b) => b.text.includes(t)).callback_data;
test('post now: both languages shown, places ticked, posts exactly the preview, once', async () => {
  connect(true); await press('p:now:up5');
  assert.deepEqual(sent.filter((x) => x.m === 'sendPhoto').map((x) => x.caption), ['up5 tg_en', 'up5 tg_vi']); assert.match(sent.at(-1).text, /X Việt:\nup5 x_vi/);
  assert.deepEqual(labels(), ['☑ Telegram Anh', '☑ Telegram Việt', '☑ X Anh', '☑ X Việt', '✅ Đăng 4 nơi', '🗑 Huỷ']);
  await press(btn('Telegram Việt')); assert.ok(labels().includes('☐ Telegram Việt')); await press(btn('X Anh')); assert.ok(labels().includes('✅ Đăng 2 nơi'));
  for (const b of sent.at(-1).reply_markup.inline_keyboard.flat()) assert.ok(Buffer.byteLength(b.callback_data) <= 64);
  const go = btn('✅'); await press(go); assert.match(sent.at(-1).text, /✅ Telegram Anh: đã đăng\n✅ X Việt: lưu nháp/); await press(go);
  assert.deepEqual(posted, [['up5', 2, 'up5 tg_en', ['tg_en', 'x_vi']]]);
  await press('p:now:up5'); const [ok, no] = [btn('✅'), btn('Huỷ')]; await press(no); await press(ok);
  await press('p:now:up5'); const late = btn('✅'); Object.values(store.tp)[0].at -= 16 * 6e4; await press(late); assert.equal(posted.length, 1);
  await press('p:now:drop'); assert.equal(sent.length, 1);
  connect(false); await press('p:now:up5'); assert.equal(sent.filter((x) => x.m === 'sendPhoto').length, 1); assert.deepEqual(labels(), ['☑ Telegram Anh', '☑ X Anh', '✅ Đăng 2 nơi', '🗑 Huỷ']);
});

const sendMsg = (m, from = 2, chat = TEAM) => { sent.length = 0; return call({ message: { message_id: 9, chat: { id: chat, type: 'supergroup' }, from: { id: from, first_name: 'An' }, ...m } }); };
const q = () => ({ reply_to_message: { from: { username: 'ZeroBotsAlphaBot' }, text: sent.at(-1).text } });
test('/new: English then Vietnamese, each with its own picture and X text', async () => {
  connect(true); composed.length = 0;
  await sendMsg({ text: '/new' }); assert.match(sent[0].text, /bản tiếng Anh\n/); assert.equal(sent[0].reply_markup.force_reply, true);
  await sendMsg({ photo: [{ file_id: 's' }, { file_id: 'en', file_size: 9 }], caption: 'Hello <b>\n---\nHello X', ...q() }); assert.match(sent[0].text, /bản tiếng Việt #\w+/);
  await sendMsg({ photo: [{ file_id: 'vi' }], caption: 'Xin chào', ...q() });
  assert.deepEqual(sent.filter((x) => x.m === 'sendPhoto').map((x) => [x.photo, x.caption, x.parse_mode]), [['en', 'Hello <b>', undefined], ['vi', 'Xin chào', undefined]]);
  await press(btn('✅ Đăng 4')); const photo = 'data:image/jpeg;base64,AQID';
  assert.deepEqual(composed, [{ posts: { tg_en: { text: 'Hello <b>', photo }, tg_vi: { text: 'Xin chào', photo }, x_en: { text: 'Hello X', photo }, x_vi: { text: 'Xin chào', photo } }, by: 2 }]);
});
test('/new: one language only, picture reused, wrong or old answers', async () => {
  await sendMsg({ text: '/new Xin chào cả nhà' }); assert.match(sent[0].text, /bản tiếng Anh #/); // Vietnamese recognised, asks for the other one
  await sendMsg({ text: '-', ...q() }); assert.deepEqual(labels(), ['☑ Telegram Việt', '☑ X Việt', '✅ Đăng 2 nơi', '🗑 Huỷ']);
  await sendMsg({ caption: '/new Hi', photo: [{ file_id: 'p' }] }); await sendMsg({ text: 'Chào', ...q() });
  assert.deepEqual(sent.filter((x) => x.m === 'sendPhoto').map((x) => x.photo), ['p', 'p']);
  await sendMsg({ text: '/new Hi' }); const old = q(); store.tp = {}; await sendMsg({ text: 'Chào', ...old }); assert.match(sent[0].text, /Gõ \/new để làm lại/);
  connect(false); await sendMsg({ text: '/new Hi there' }); assert.deepEqual(labels(), ['☑ Telegram Anh', '☑ X Anh', '✅ Đăng 2 nơi', '🗑 Huỷ']); // no Vietnamese place: not asked
  await sendMsg({ text: '/new Xin chào' }); assert.match(sent[0].text, /Chưa có kênh tiếng Việt/);
});
test('/new: a replied message, limits and strangers', async () => {
  await sendMsg({ text: '/new@ZeroBotsAlphaBot ' + 'a'.repeat(300) }); assert.match(sent.at(-1).text, /X không nhận bài này: quá 280/); assert.deepEqual(labels(), ['☑ Telegram Anh', '✅ Đăng 1 nơi', '🗑 Huỷ']);
  await sendMsg({ text: '/new', reply_to_message: { from: { username: 'an' }, text: 'post by An' } }); assert.ok(sent.some((x) => x.text === 'post by An'));
  await sendMsg({ caption: '/new ' + 'a'.repeat(1100), photo: [{ file_id: 'f' }] }); assert.match(sent[0].text, /tối đa 1024/);
  await sendMsg({ text: '/new hi' }, 2, -200); assert.match(sent[0].text, /chỉ dùng trong nhóm/); assert.equal(sent.length, 1);
  await sendMsg({ text: '/new@OtherBot hi' }); assert.equal(sent.length, 0);
});

test('/drop: team group only, preview in the connected languages, ✅ goes through publishDrop', async () => {
  await say('/drop', 2); assert.match(sent[0].text, /Cú pháp/);
  await say('/drop', 2, -200); assert.match(sent[0].text, /channel owner/);
  await say('/drop', 2, 2); assert.match(sent[0].text, /channel owner/);
  await say('/drop ABC 230 1500 fcfs 2026-12-30 12:00', 2);
  assert.ok(sent.some((x) => x.text === 'new ABC tg_en')); assert.ok(!sent.some((x) => x.text === 'new ABC tg_vi'));
  assert.match(sent.at(-1).text, /claim ABC/); assert.match(sent.at(-1).text, /✅ sẽ đăng lên: Telegram Anh, X Anh\./); assert.equal(Object.values(store.drops)[0].status, 'pending');
  await press(btn('✅')); assert.equal(published.length, 1); assert.match(sent.at(-1).text, /Telegram Anh: đã đăng\n +https:\/\/t.me/);
  await press('d:ok:gone'); assert.match(sent.at(-1).text, /❌ đã xử lý rồi/); await press('d:ok:x', 2, -200); assert.equal(published.length, 2);
});

test('/admin: link only in a private chat, only for the owner and current team members', async () => {
  useAuth({ loginLink: async (id) => 'https://x/admin?k=' + id });
  assert.deepEqual(await Promise.all([1, 2, 3, 4, 5, 'x', undefined].map(canControl)), [true, true, false, false, false, false, false]);
  await say('/start admin', 2, 2); assert.equal(sent[0].reply_markup.inline_keyboard[0][0].url, 'https://x/admin?k=2'); assert.doesNotMatch(sent[0].text, /https/);
  await say('/admin', 3, 3); assert.match(sent[0].text, /không có quyền/); assert.equal(sent[0].reply_markup, undefined);
  await say('/admin', 1); assert.equal(sent[0].reply_markup.inline_keyboard[0][0].url, 'https://t.me/ZeroBotsAlphaBot?start=admin');
  const t = store.team; delete store.team; assert.equal(await canControl(2), false); store.team = t;
});

test('group id change is followed; /team off removes the right', async () => {
  await call({ message: { chat: { id: TEAM, type: 'group' }, migrate_to_chat_id: -1009 } }); assert.equal(store.team.chat, -1009);
  await say('/team off', 1, -1009); assert.equal(store.team, undefined);
  await say('/post', 2, -1009); assert.match(sent[0].text, /chỉ dùng trong nhóm/);
});

test('panel: button data fits Telegram, no way to turn X live from here', () => {
  const p = panel(st, KINDS, SINKS); for (const b of p.reply_markup.inline_keyboard.flat()) assert.ok(Buffer.byteLength(b.callback_data) <= 64);
  assert.doesNotMatch(JSON.stringify(p.reply_markup), /live/);
});
test('data kinds sit on their own page: one button to preview, switch only when a time is set', () => {
  const kinds = [...KINDS, { key: 'inflow', name: 'Nạp sàn', at: null, manual: true, group: 'data' }, { key: 'odd', name: 'Bất thường', at: '09:00', manual: true, group: 'data' }];
  const t = { ...st, kinds: { ...st.kinds, inflow: { on: false }, odd: { on: false, at: '09:00' } } }, labelsOf = (p) => p.reply_markup.inline_keyboard.flat().map((b) => b.text);
  const main = panel(t, kinds, SINKS), data = panel(t, kinds, SINKS, 'data');
  assert.ok(labelsOf(main).includes('📊 Bài số liệu')); assert.doesNotMatch(main.text, /Nạp sàn/); assert.ok(!labelsOf(panel(st, KINDS, SINKS)).includes('📊 Bài số liệu'));
  assert.deepEqual(labelsOf(data), ['📤 Nạp sàn', 'Bật: Bất thường', '📤 Đăng ngay', '⬅ Bảng chính', '🔄 Làm mới']); assert.match(data.text, /Nạp sàn<\/b> · đăng tay/);
});

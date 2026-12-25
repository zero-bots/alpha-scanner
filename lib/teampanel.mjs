// Posting controls in the team's Telegram group: /post opens a panel (switch each kind or place on/off, stop everything, post now),
// /new posts a free text or picture. There are four places, tg_en, tg_vi, x_en, x_vi, each with its own text and picture; everything is
// previewed first and the places are ticked before it goes out. Only the group the owner registered with /team may use it.
// lib/autopost.mjs (AP) owns what is posted, when, and the switches: KINDS, SINKS, status, setOn, preview, postNow, compose, previewDrop, publishDrop, checkX.
// Store (subs.json): team = { chat, at }, tp = { [id]: { key, preview, at } | { free: { en, vi }, at } } waiting for a button; en/vi = { text, xText, file, mime }.
const ASK = '✍ Soạn bài mới'; // first words of the question; a reply to it is the post
const MAX_IMG = 5 * 1024 * 1024; // X's limit for a picture
const LANG = { en: 'tiếng Anh', vi: 'tiếng Việt' };
export const place = (k) => `${k.net === 'x' ? 'X' : 'Telegram'} ${k.lang === 'vi' ? 'Việt' : 'Anh'}`;
export const PREVIEW_MS = 15 * 6e4; // prices move: an older preview has to be made again
const vnTime = (t) => new Date(t).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export const isTeam = (s, chat) => !!(s.team && String(s.team.chat) === String(chat));

// Two pages: 'auto' (scheduled and event posts, places, the main switch) and 'data' (figures, mostly posted by hand). KINDS[].group picks the page.
const pageOf = (k) => (k && k.group === 'data' ? 'data' : 'auto');
export function panel(st, allKinds, sinks, page = 'auto') {
  const kinds = allKinds.filter((k) => pageOf(k) === page), hasData = allKinds.some((k) => pageOf(k) === 'data');
  const T = st.targets, mark = (k) => (!(st.kinds[k.key] || {}).on ? '⚪' : st.paused ? '⏸' : '🟢');
  const row = (k) => { const x = st.kinds[k.key] || {}, at = x.at || k.at; return `${mark(k)} <b>${esc(k.name)}</b>${at ? ` · ${esc(at)}` : ''}${x.last ? `\n     lần cuối ${vnTime(x.last)}` : ''}`; };
  const spot = (k) => { const t = T[k.key] || {}; return !t.connected ? `🔌 ${place(k)}: chưa kết nối` : `${t.on ? '🟢' : '⚪'} ${place(k)}${t.name ? ` · ${esc(t.name)}` : ''}${t.mode === 'dry' ? ' · chạy thử, chưa đăng thật' : ''}`; };
  const paused = st.paused ? '⏸ <b>Đang ngừng tất cả bài tự động</b>' : '▶ Đang chạy';
  const kindKeys = kinds.map((k) => { const on = !!(st.kinds[k.key] || {}).on, sw = { text: `${on ? 'Tắt' : 'Bật'}: ${k.name}`, callback_data: `p:${on ? 'off' : 'on'}:${k.key}` };
    const now = k.manual ? { text: '📤 Đăng ngay', callback_data: `p:now:${k.key}` } : null;
    if (!(st.kinds[k.key] || {}).at && !k.at) return [{ text: `📤 ${k.name}`, callback_data: now ? now.callback_data : sw.callback_data }]; // no time chosen: nothing to switch on
    return [sw, ...(now ? [now] : [])]; });
  for (let i = 0; page === 'data' && i < kindKeys.length - 1; i++) if ([kindKeys[i], kindKeys[i + 1]].every((r) => r.length === 1 && r[0].text.length <= 22)) kindKeys[i].push(...kindKeys.splice(i + 1, 1)[0]); // two a row, long names keep the full width (phones cut them)
  if (page === 'data') return { text: ['📊 <b>Bài số liệu</b>', paused, '', ...kinds.map((k) => ((st.kinds[k.key] || {}).at || k.at ? row(k) : `▫ <b>${esc(k.name)}</b> · đăng tay${(st.kinds[k.key] || {}).last ? `\n     lần cuối ${vnTime(st.kinds[k.key].last)}` : ''}`)), '', '<i>Bấm một loại để xem trước, rồi mới chọn nơi đăng.</i>'].join('\n'),
    reply_markup: { inline_keyboard: [...kindKeys, [{ text: '⬅ Bảng chính', callback_data: 'p:show:auto' }, { text: '🔄 Làm mới', callback_data: 'p:show:data' }]] } };
  const text = ['🎛 <b>Điều khiển đăng bài</b>', paused, '', '<b>Nơi đăng</b>', ...sinks.map(spot), '', '<b>Loại bài</b>',
    ...kinds.map(row), '', '<i>🟢 đang bật · ⚪ đã tắt · ⏸ tạm ngừng · 🔌 chưa kết nối. Giờ Việt Nam.</i>'].join('\n');
  const keys = kindKeys;
  const live = sinks.filter((k) => (T[k.key] || {}).connected).map((k) => ({ text: `${T[k.key].on ? 'Ngừng' : 'Bật'} ${place(k)}`, callback_data: `p:${T[k.key].on ? 'off' : 'on'}:${k.key}` }));
  for (let i = 0; i < live.length; i += 2) keys.push(live.slice(i, i + 2));
  keys.push([{ text: '✍ Soạn bài tự chọn', callback_data: 'p:new:' }, ...(hasData ? [{ text: '📊 Bài số liệu', callback_data: 'p:show:data' }] : [])]);
  keys.push([st.paused ? { text: '▶ Chạy lại tất cả', callback_data: 'p:on:all' } : { text: '⏸ Ngừng tất cả', callback_data: 'p:off:all' }, { text: '🔄 Làm mới', callback_data: 'p:show:' }]);
  return { text, reply_markup: { inline_keyboard: keys } };
}

const line = (name, r) => (!r ? null : r.ok ? `✅ ${name}: ${r.dry ? 'lưu nháp, X chưa bật đăng thật' : 'đã đăng'}${r.note ? ` (${esc(r.note)})` : ''}` : `❌ ${name}: ${esc(r.error || 'không đăng được')}`);

export const resultLines = (sinks, r) => sinks.filter((k) => r && r[k.key]).map((k) => line(place(k), r[k.key]) + (r[k.key].url ? `\n     ${esc(r[k.key].url)}` : ''));

// Tick boxes for the places. can and picked are bit masks over SINKS, carried in the buttons, so nothing is stored per press.
export function places(id, can, picked, sinks) {
  const box = sinks.map((k, i) => ({ k, b: 1 << i })).filter(({ b }) => can & b).map(({ k, b }) => ({ text: `${picked & b ? '☑' : '☐'} ${place(k)}`, callback_data: `p:sel:${id}:${can}:${picked ^ b}` })), rows = [];
  for (let i = 0; i < box.length; i += 2) rows.push(box.slice(i, i + 2));
  const n = sinks.filter((_, i) => picked & (1 << i)).length;
  rows.push([...(n ? [{ text: `✅ Đăng ${n} nơi`, callback_data: `p:go:${id}:${can}:${picked}` }] : []), { text: '🗑 Huỷ', callback_data: 'p:no:' + id }]);
  return { inline_keyboard: rows };
}
// posts: { [sinkKey]: { text, photo?, html? } }. Shows each Telegram version as it will look, then returns the X texts and what X refuses.
export async function showPosts(ctx, chatId, posts, st) {
  const S = ctx.ap.SINKS, up = (k) => (st.targets[k.key] || {}).connected, langs = new Set(S.filter(up).map((k) => k.lang)), seen = (k) => posts[k.key] && (langs.has(k.lang) || !langs.size), bad = {}, x = [];
  for (const k of S.filter((q) => q.net === 'tg' && seen(q))) {
    const p = posts[k.key], base = { chat_id: chatId, ...(p.html ? { parse_mode: 'HTML' } : {}) };
    await ctx.api('sendMessage', { chat_id: chatId, text: `👇 ${place(k)}${up(k) ? '' : ' (chưa kết nối)'}` });
    let r = p.file ? await ctx.api(p.doc ? 'sendDocument' : 'sendPhoto', { ...base, [p.doc ? 'document' : 'photo']: p.file, ...(p.text ? { caption: p.text } : {}) })
      : p.photo ? await ctx.api('sendPhoto', { ...base, photo: p.photo, caption: p.text }) : { ok: false };
    if (!r.ok && p.text) r = await ctx.api('sendMessage', { ...base, text: (p.photo || p.file ? '⚠ Ảnh chưa tải được, đây là phần chữ:\n\n' : '') + p.text, link_preview_options: { is_disabled: true } });
    if (!r.ok) throw new Error('không gửi được bản xem trước: ' + (r.description || 'lỗi'));
  }
  for (const k of S.filter((q) => q.net === 'x' && seen(q))) { // same picture as the Telegram version of that language
    const why = posts[k.key].text ? ctx.ap.checkX(posts[k.key].text) : null; if (why) bad[k.key] = why;
    x.push(`${place(k)}${up(k) ? '' : ' (chưa kết nối)'}:\n${posts[k.key].text || '(chỉ có ảnh)'}${why ? `\n⚠ X không nhận bài này: ${why}` : ''}`);
  }
  return { bad, text: x.join('\n\n') };
}
async function offer(ctx, chatId, id, posts) {
  const st = await ctx.ap.status(), S = ctx.ap.SINKS, { bad, text } = await showPosts(ctx, chatId, posts, st);
  let can = 0, picked = 0;
  S.forEach((k, i) => { const t = st.targets[k.key] || {}; if (posts[k.key] && t.connected && !bad[k.key]) { can |= 1 << i; if (t.on) picked |= 1 << i; } });
  return ctx.api('sendMessage', { chat_id: chatId, link_preview_options: { is_disabled: true }, reply_markup: places(id, can, picked, S), text: `${text ? text + '\n\n' : ''}${can ? 'Chọn nơi đăng rồi bấm ✅.' : 'Chưa có nơi nào đăng được bài này.'}` });
}
async function keep(ctx, entry, old) {
  const now = Date.now(), id = old || now.toString(36) + Math.random().toString(36).slice(2, 6);
  await ctx.mutate((d) => { d.tp = Object.fromEntries(Object.entries(d.tp || {}).filter(([, x]) => now - x.at < PREVIEW_MS)); d.tp[id] = { ...entry, at: now }; }, 'post preview');
  return id;
}
const allowed = (ctx, s, chat, from) => isTeam(s, chat.id) || (ctx.admins.includes(String(from)) && chat.type === 'private');

// ---- /new: a free post. Text and picture come from the same message, from a reply to the bot's question, or from the message /new replies to.
const picture = (m) => (m.photo && m.photo.length ? { file: m.photo.at(-1).file_id, mime: 'image/jpeg', size: m.photo.at(-1).file_size }
  : m.document && /^image\/(png|jpeg|webp)$/.test(m.document.mime_type || '') ? { file: m.document.file_id, mime: m.document.mime_type, size: m.document.file_size } : null);
export const isDraftReply = (m, bot) => !!(m.reply_to_message && m.reply_to_message.from && String(m.reply_to_message.from.username || '').toLowerCase() === bot && (m.reply_to_message.text || '').startsWith(ASK));
// The question names the language, and carries the id of a post whose other language is already in.
const ask = (ctx, chat, lang, { id, from, reuse } = {}) => ctx.api('sendMessage', { chat_id: chat.id, reply_markup: { force_reply: true, selective: !!from }, ...(from ? { reply_parameters: { message_id: from, allow_sending_without_reply: true } } : {}),
  text: `${ASK} · bản ${LANG[lang]}${id ? ` #${id}` : ''}\n\nTrả lời tin này bằng chữ, hoặc ảnh kèm chữ.${reuse ? ' Không gửi ảnh thì dùng lại ảnh của bản trước.' : ''}${id ? '\nGõ dấu - nếu không đăng bản này.' : ''}\nMuốn bản X khác bản Telegram: thêm một dòng chỉ có --- rồi viết bản X bên dưới.` });
// letters that English posts do not use; é is left out (café)
const looksVi = (t) => /[àáãâêôìíòóõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(String(t).normalize('NFC'));
const openLangs = (st, S) => ['en', 'vi'].filter((l) => S.some((k) => k.lang === l && (st.targets[k.key] || {}).connected));
const freePosts = (free, S) => Object.fromEntries(S.filter((k) => free[k.lang]).map((k) => { const f = free[k.lang]; return [k.key, { text: k.net === 'x' ? f.xText : f.text, ...(f.file ? { file: f.file, mime: f.mime, doc: f.doc } : {}) }]; }));
export async function draft(ctx, m) {
  const chat = m.chat, say = (text) => ctx.api('sendMessage', { chat_id: chat.id, text });
  if (!allowed(ctx, (await ctx.load()).data, chat, m.from && m.from.id)) return say('Lệnh này chỉ dùng trong nhóm của team.');
  if (!ctx.ap) return say('Phần đăng bài chưa sẵn sàng.');
  const strip = (t) => String(t || '').replace(/^\/new(@\w+)?\s*/i, ''), answer = isDraftReply(m, ctx.bot);
  let src = m, body = strip(m.text || m.caption), pic = picture(m);
  if (!body && !pic && m.reply_to_message && !answer) { src = m.reply_to_message; body = strip(src.text || src.caption); pic = picture(src); }
  const langs = openLangs(await ctx.ap.status(), ctx.ap.SINKS);
  if (!langs.length) return say('Chưa có kênh nào được kết nối.');
  if (!body && !pic) return src === m ? ask(ctx, chat, langs[0], { from: m.message_id }) : say('Tin này không có chữ hay ảnh để đăng.');
  const q = answer ? /· bản (tiếng Anh|tiếng Việt)(?: #(\w+))?/.exec(m.reply_to_message.text) : null;
  const lang = q ? (q[1] === LANG.vi ? 'vi' : 'en') : looksVi(body) ? 'vi' : !body && langs.length === 1 ? langs[0] : 'en', id0 = q && q[2];
  if (!langs.includes(lang)) return say(`Chưa có kênh ${LANG[lang]} nào được kết nối, nên chưa đăng được bản này. Gửi bản ${LANG[langs[0]]} nhé.`);
  const before = id0 ? ((await ctx.load()).data.tp || {})[id0] : null;
  if (id0 && !(before && before.free)) return say('Bài đang soạn đã quá 15 phút hoặc đã huỷ. Gõ /new để làm lại.');
  const free = { ...(before ? before.free : {}) }, other = lang === 'en' ? 'vi' : 'en';
  if (!(id0 && body === '-' && !pic)) {
    if (pic && pic.size > MAX_IMG) return say('Ảnh nặng quá 5 MB, X không nhận. Gửi ảnh nhỏ hơn nhé.');
    const old = free[other];
    if (!pic && old && old.file) pic = { file: old.file, mime: old.mime, doc: old.doc };
    else if (pic) pic.doc = !src.photo;
    const [text, ...rest] = body.split(/^\s*---\s*$/m).map((x) => x.trim()), max = pic ? 1024 : 4096;
    if (text.length > max) return say(`Bản Telegram dài ${text.length} ký tự, tối đa ${max}${pic ? ' khi có ảnh' : ''}. Trả lời lại câu hỏi bằng bản ngắn hơn nhé.`);
    free[lang] = { text, xText: rest.join('\n').trim() || text, ...(pic ? { file: pic.file, mime: pic.mime, doc: !!pic.doc } : {}) };
  }
  const id = await keep(ctx, { free }, id0);
  if (!id0 && langs.includes(other)) return ask(ctx, chat, other, { id, from: m.message_id, reuse: !!pic });
  return offer(ctx, chat.id, id, freePosts(free, ctx.ap.SINKS));
}
async function dataUri(ctx, f) {
  const r = await ctx.api('getFile', { file_id: f.file });
  if (!r.ok) throw new Error('không tải được ảnh từ Telegram');
  const buf = await ctx.file(r.result.file_path);
  if (buf.length > MAX_IMG) throw new Error('ảnh nặng quá 5 MB');
  return `data:${f.mime};base64,${buf.toString('base64')}`;
}

// ctx: { api(method, body) → Telegram JSON, file(path) → Buffer, load, mutate, admins: [ids], bot: username, ap: autopost module or null }
export async function teamCmd(ctx, msg, cmd) {
  const chat = msg.chat.id, from = msg.from && msg.from.id, say = (text, extra) => ctx.api('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', ...extra });
  const group = /group$/.test(msg.chat.type || '');
  if (cmd === '/team') {
    if (!ctx.admins.includes(String(from))) return say(msg.sender_chat ? 'Bạn đang ẩn danh nên bot không nhận ra. Tắt "Ẩn danh" trong quyền quản trị rồi gõ lại /team.' : 'Chỉ chủ kênh dùng được lệnh này.');
    if (!group) return say('Thêm bot vào nhóm của team rồi gõ /team trong nhóm đó.');
    const off = /\boff\b/i.test(msg.text); let old = null;
    await ctx.mutate((s) => { old = s.team && s.team.chat; if (off) { if (!isTeam(s, chat)) return false; delete s.team; delete s.tp; } else { if (isTeam(s, chat)) return false; s.team = { chat, at: Date.now() }; delete s.tp; } }, off ? 'team off' : 'team');
    const scope = (id) => ({ scope: { type: 'chat', chat_id: id } });
    if (old && String(old) !== String(chat) && !off) await ctx.api('deleteMyCommands', scope(old));
    if (off) { if (String(old) === String(chat)) await ctx.api('deleteMyCommands', scope(chat)); return say(String(old) === String(chat) ? 'Đã gỡ quyền. Nhóm này không điều khiển được bài đăng nữa.' : 'Nhóm này chưa được cấp quyền.'); }
    await ctx.api('setMyCommands', { commands: [{ command: 'post', description: 'Bảng điều khiển đăng bài' }, { command: 'new', description: 'Soạn bài tự chọn: chữ hoặc ảnh' }, { command: 'drop', description: 'Tạo bài airdrop' }, { command: 'admin', description: 'Mở trang admin' }, { command: 'top6', description: 'Top 6 hôm nay' }, { command: 'token', description: 'Tra một coin' }], ...scope(chat) });
    return say('✅ Nhóm này giờ điều khiển được bài đăng. Mọi thành viên trong nhóm đều bấm được, nên chỉ thêm người bạn tin.\n\nGõ /post để mở bảng điều khiển, /new để soạn bài riêng. Gỡ quyền: /team off');
  }
  // /post
  const { data: s } = await ctx.load();
  if (!allowed(ctx, s, msg.chat, from)) return say('Lệnh này chỉ dùng trong nhóm của team.');
  if (!ctx.ap) return say('Phần đăng bài tự động chưa sẵn sàng.');
  const p = panel(await ctx.ap.status(), ctx.ap.KINDS, ctx.ap.SINKS);
  return say(p.text, { reply_markup: p.reply_markup });
}

// callback p:<action>:<arg>. Returns nothing; always answers the button.
export async function teamButton(ctx, q) {
  const chat = q.message.chat, by = q.from.id, [, act, arg = '', can = 0, pick = 0] = q.data.split(':');
  const answer = (text, alert) => ctx.api('answerCallbackQuery', { callback_query_id: q.id, ...(text ? { text, show_alert: !!alert } : {}) });
  const say = (text) => ctx.api('sendMessage', { chat_id: chat.id, text, parse_mode: 'HTML' });
  const { data: s } = await ctx.load();
  if (!allowed(ctx, s, chat, by)) return answer('Nhóm này không có quyền điều khiển.', true);
  if (!ctx.ap) return answer('Phần đăng bài tự động chưa sẵn sàng.', true);
  const K = ctx.ap.KINDS, S = ctx.ap.SINKS, sink = S.find((k) => k.key === arg), kind = K.find((k) => k.key === arg), who = esc(q.from.first_name || 'Thành viên');
  const redraw = async () => { const p = panel(await ctx.ap.status(), ctx.ap.KINDS, S, act === 'show' ? (arg === 'data' ? 'data' : 'auto') : pageOf(kind)); return ctx.api('editMessageText', { chat_id: chat.id, message_id: q.message.message_id, text: p.text, parse_mode: 'HTML', reply_markup: p.reply_markup }); };
  if (act === 'show') { await answer(); return redraw(); }
  if (act === 'new') { await answer(); return draft(ctx, { chat, from: q.from, message_id: undefined, text: '/new' }); }
  if (act === 'sel') { await answer(); return ctx.api('editMessageReplyMarkup', { chat_id: chat.id, message_id: q.message.message_id, reply_markup: places(arg, +can, +pick & +can, S) }); }
  if (act === 'on' || act === 'off') {
    if (!kind && arg !== 'all' && !sink) return answer();
    await ctx.ap.setOn(arg, act === 'on', by); await answer(act === 'on' ? 'Đã bật' : 'Đã tắt'); await redraw();
    return say(arg === 'all' ? `${act === 'on' ? '▶' : '⏸'} ${who} đã ${act === 'on' ? 'cho chạy lại' : 'ngừng'} tất cả bài tự động.` : `${act === 'on' ? '🟢' : '⚪'} ${who} đã ${act === 'on' ? 'bật' : 'tắt'}: ${kind ? esc(kind.name) : 'tự động đăng lên ' + place(sink)}.`);
  }
  if (act === 'now') {
    if (!kind || !kind.manual) return answer();
    await answer('Đang tạo bản xem trước…');
    const pv = await ctx.ap.preview(arg);
    if (!pv) return say(`Chưa đủ dữ liệu cho bài ${esc(kind.name)}, nên chưa đăng được. Thử lại sau nhé.`);
    const id = await keep(ctx, { key: arg, preview: pv });
    return offer(ctx, chat.id, id, pv.posts).catch((e) => say(esc(e.message)));
  }
  if (act === 'go' || act === 'no') {
    let p = null; // taken out of the store first, so two people pressing at once post it once
    await ctx.mutate((d) => { p = (d.tp && d.tp[arg]) || null; if (!p) return false; delete d.tp[arg]; }, 'post ' + act);
    await ctx.api('editMessageReplyMarkup', { chat_id: chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } });
    if (!p) return answer('Bài này đã được xử lý rồi.', true);
    if (act === 'no') { await answer('Đã huỷ'); return say(`🗑 ${who} đã huỷ bài.`); }
    if (Date.now() - p.at > PREVIEW_MS) return answer('Bản xem trước đã quá 15 phút, số liệu có thể cũ. Tạo lại bản mới nhé.', true);
    await answer('Đang đăng…');
    const to = S.filter((_, n) => +pick & +can & (1 << n)).map((k) => k.key);
    const send = async () => {
      if (!p.free) return ctx.ap.postNow(p.key, by, p.preview, to);
      const all = freePosts(p.free, S), got = new Map(), posts = {};
      for (const k of to) {
        const { text, file, mime } = all[k];
        if (file && !got.has(file)) got.set(file, await dataUri(ctx, { file, mime }));
        posts[k] = { text, ...(file ? { photo: got.get(file) } : {}) };
      }
      return ctx.ap.compose({ posts, by });
    };
    const r = await send().catch((e) => ({ error: e.message }));
    return say([`${who} đăng bài ${p.free ? 'tự chọn' : esc((K.find((k) => k.key === p.key) || {}).name || p.key)}:`, ...resultLines(S, r), typeof r.error === 'string' ? `❌ ${esc(r.error)}` : null].filter(Boolean).join('\n'));
  }
  return answer();
}

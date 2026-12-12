// POST /api/tg-channel (rewrite to /api/tg?channel=1): the GitHub feed job posts to the public Telegram
// channel through here, so the bot token never leaves Vercel. Auth: header x-cron-secret = TG_WEBHOOK_SECRET.
// Body: { chat: '@channel', text, url?, button?, buttons?: [[{text,url}]], photo?: https URL (text becomes caption), pin? }
export default async function channel(req, res) {
  const secret = process.env.TG_WEBHOOK_SECRET, token = process.env.TG_BOT_TOKEN, b = req.body || {};
  if (req.method !== 'POST' || !secret || !token || req.headers['x-cron-secret'] !== secret) return res.status(401).end();
  if (!/^@\w{5,}$|^-100\d+$/.test(String(b.chat)) || !b.text) return res.status(400).json({ error: 'chat and text required' });
  const call = (m, body) => fetch(`https://api.telegram.org/bot${token}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
  const kb = Array.isArray(b.buttons) ? b.buttons : b.url ? [[{ text: b.button || '🔎 Xem trên web', url: b.url }]] : null;
  const photo = typeof b.photo === 'string' && b.photo.startsWith('https://') ? b.photo : null;
  const msg = { chat_id: b.chat, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}),
    ...(photo ? { photo, caption: String(b.text).slice(0, 1024) } : { text: String(b.text).slice(0, 4000), disable_web_page_preview: true }) };
  const r = await call(photo ? 'sendPhoto' : 'sendMessage', msg);
  if (r.ok && b.pin) await call('pinChatMessage', { chat_id: b.chat, message_id: r.result.message_id, disable_notification: true });
  res.status(r.ok ? 200 : 502).json({ ok: r.ok, error: r.ok ? undefined : r.description });
}

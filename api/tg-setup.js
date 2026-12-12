// One-time Telegram bot setup, run on the server (TG_BOT_TOKEN is a Sensitive Vercel variable, so it cannot be pulled locally).
// POST with header x-setup-key = TG_WEBHOOK_SECRET. Returns ok/error per call; never returns the token.
import { timingSafeEqual } from 'node:crypto';
import { T } from '../lib/tgtexts.mjs';

const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network';
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { TG_BOT_TOKEN: TOKEN, TG_WEBHOOK_SECRET: SECRET } = process.env;
  if (!TOKEN || !SECRET) return res.status(500).json({ error: 'TG_BOT_TOKEN or TG_WEBHOOK_SECRET missing on the server' });
  if (!same(req.headers['x-setup-key'] || '', SECRET)) return res.status(403).json({ error: 'bad key' });
  const out = [];
  const call = async (method, body) => {
    try {
      const j = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
      out.push({ call: method + (body.language_code ? ' ' + body.language_code : ''), ok: !!j.ok, error: j.ok ? undefined : j.description });
      return j;
    } catch (e) { out.push({ call: method, ok: false, error: 'network' }); return {}; }
  };
  await call('setWebhook', { url: `${SITE}/api/tg`, secret_token: SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
  for (const [lang, t] of Object.entries(T)) {
    const lc = lang === 'en' ? {} : { language_code: lang };
    await call('setMyName', { name: t.name, ...lc });
    await call('setMyShortDescription', { short_description: t.short, ...lc });
    await call('setMyDescription', { description: t.desc, ...lc });
    await call('setMyCommands', { commands: t.cmds.map(([command, description]) => ({ command, description })), ...lc });
  }
  const w = (await call('getWebhookInfo', {})).result || {};
  return res.status(200).json({ ok: out.every((x) => x.ok), results: out, webhook: { url: w.url || null, pending: w.pending_update_count ?? null, lastError: w.last_error_message || null } });
}

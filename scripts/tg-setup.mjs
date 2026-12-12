// One-time Telegram bot setup: webhook, name, descriptions and commands (EN default + VI).
// Usage (PowerShell): $env:TG_BOT_TOKEN='...'; $env:TG_WEBHOOK_SECRET='...'; node scripts/tg-setup.mjs
// Use the same TG_WEBHOOK_SECRET as the Vercel env var. Never commit the token.
const { TG_BOT_TOKEN: TOKEN, TG_WEBHOOK_SECRET: SECRET } = process.env;
const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network';
if (!TOKEN || !SECRET) { console.error('Set TG_BOT_TOKEN and TG_WEBHOOK_SECRET first.'); process.exit(1); }

import { T } from '../lib/tgtexts.mjs';
for (const t of Object.values(T)) if (t.short.length > 120 || t.desc.length > 512) throw new Error('text too long: ' + t.short.length + '/' + t.desc.length);

async function call(method, body) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const j = await r.json();
  console.log(method, body.language_code || '', j.ok ? 'ok' : j.description);
  if (!j.ok) process.exitCode = 1;
}

await call('setWebhook', { url: `${SITE}/api/tg`, secret_token: SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
for (const [lang, t] of Object.entries(T)) {
  const lc = lang === 'en' ? {} : { language_code: lang }; // EN is the default for every other language
  await call('setMyName', { name: t.name, ...lc });
  await call('setMyShortDescription', { short_description: t.short, ...lc });
  await call('setMyDescription', { description: t.desc, ...lc });
  await call('setMyCommands', { commands: t.cmds.map(([command, description]) => ({ command, description })), ...lc });
}

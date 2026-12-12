// One-time Telegram bot setup: webhook, name, descriptions and commands (EN default + VI).
// Usage (PowerShell): $env:TG_BOT_TOKEN='...'; $env:TG_WEBHOOK_SECRET='...'; node scripts/tg-setup.mjs
// Use the same TG_WEBHOOK_SECRET as the Vercel env var. Never commit the token.
const { TG_BOT_TOKEN: TOKEN, TG_WEBHOOK_SECRET: SECRET } = process.env;
const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network';
if (!TOKEN || !SECRET) { console.error('Set TG_BOT_TOKEN and TG_WEBHOOK_SECRET first.'); process.exit(1); }

const T = {
  en: {
    name: 'ZeroBots Alpha Radar',
    short: 'Binance Alpha screener: Top 5 potential coins and 20-criteria scores. Research only, not financial advice.',
    desc: 'ZeroBots Alpha Radar scores every coin on Binance Alpha + Futures against 20 criteria: 10 core and 10 strict ones learned from past Alpha pumps.\n\n/top5 – Top 5 potential coins\n/coin SYMBOL – scores of one coin\n/criteria – the 20 criteria\n\nWeb: alpha.zerobots.network\nResearch only, not financial advice.',
    cmds: [['top5', 'Top 5 potential coins'], ['coin', 'Scores of one coin, e.g. /coin MYX'], ['criteria', 'The 20 criteria'], ['lang', 'Change language'], ['help', 'Help']],
  },
  vi: {
    name: 'ZeroBots Alpha Radar',
    short: 'Lọc coin Binance Alpha: Top 5 tiềm năng và điểm 20 tiêu chí. Chỉ để nghiên cứu, không phải lời khuyên đầu tư.',
    desc: 'ZeroBots Alpha Radar chấm mọi coin có cả Binance Alpha và Futures theo 20 tiêu chí: 10 tiêu chí gốc và 10 tiêu chí khắt khe học từ các đợt pump Alpha trước đây.\n\n/top5 – Top 5 coin tiềm năng\n/coin MÃ – điểm của một coin\n/criteria – 20 tiêu chí\n\nWeb: alpha.zerobots.network\nChỉ để nghiên cứu, không phải lời khuyên đầu tư.',
    cmds: [['top5', 'Top 5 coin tiềm năng'], ['coin', 'Điểm của một coin, ví dụ /coin MYX'], ['criteria', '20 tiêu chí'], ['lang', 'Đổi ngôn ngữ'], ['help', 'Trợ giúp']],
  },
};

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

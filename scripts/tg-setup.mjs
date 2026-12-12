// One-time Telegram bot setup: webhook, name, descriptions and commands (EN default + VI).
// Usage (PowerShell): $env:TG_BOT_TOKEN='...'; $env:TG_WEBHOOK_SECRET='...'; node scripts/tg-setup.mjs
// Use the same TG_WEBHOOK_SECRET as the Vercel env var. Never commit the token.
const { TG_BOT_TOKEN: TOKEN, TG_WEBHOOK_SECRET: SECRET } = process.env;
const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network';
if (!TOKEN || !SECRET) { console.error('Set TG_BOT_TOKEN and TG_WEBHOOK_SECRET first.'); process.exit(1); }

const T = {
  en: {
    name: 'ZeroBots Alpha Radar',
    short: 'Binance Alpha screener by ZeroBots: 20 criteria, Top 5, pump/dump history, alerts. Research only, not financial advice.',
    desc: 'Alpha Radar scans every Binance Alpha coin and scores it on 20 criteria learned from past big pumps (MYX, COAI, JCT, BTW...).\n\n/top5 today\'s Top 5 potential coins.\n/coin SYMBOL 20-criteria check, live price, pump/dump history, holders.\n/criteria how scoring works.\n/alerts coins pumping now and new Futures listings.\n\nResearch only, not financial advice.\nalpha.zerobots.network',
    cmds: [['start', 'Start / choose language'], ['top5', 'Today\'s Top 5 potential coins'], ['coin', 'Check one coin, e.g. /coin MYX'], ['criteria', 'How scoring works'], ['alerts', 'Pumping now + new Futures listings'], ['lang', 'Change language'], ['help', 'Help']],
  },
  vi: {
    name: 'ZeroBots Alpha Radar',
    short: 'Bộ lọc Binance Alpha của ZeroBots: 20 tiêu chí, Top 5, lịch sử pump/dump, cảnh báo. Không phải lời khuyên đầu tư.',
    desc: 'Alpha Radar quét mọi coin Binance Alpha và chấm theo 20 tiêu chí học từ các đợt pump lớn trước đây (MYX, COAI, JCT, BTW...).\n\n/top5 Top 5 coin tiềm năng hôm nay.\n/coin MÃ kiểm tra 20 tiêu chí, giá realtime, lịch sử pump/dump, holder.\n/criteria cách chấm điểm.\n/alerts coin đang pump và coin mới lên Futures.\n\nChỉ để nghiên cứu, không phải lời khuyên đầu tư.\nalpha.zerobots.network',
    cmds: [['start', 'Bắt đầu / chọn ngôn ngữ'], ['top5', 'Top 5 coin tiềm năng hôm nay'], ['coin', 'Kiểm tra một coin, ví dụ /coin MYX'], ['criteria', 'Cách chấm điểm'], ['alerts', 'Đang pump + mới lên Futures'], ['lang', 'Đổi ngôn ngữ'], ['help', 'Trợ giúp']],
  },
};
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

// One-time Telegram bot setup, run by "Setup Alpha Bot.cmd". Never prints secrets.
// 1. Adds TG_WEBHOOK_SECRET to Vercel Production if missing (random, piped, not shown).
// 2. Deploys production so the webhook handler sees it.
// 3. Pulls env into a temp file, runs tg-setup.mjs with it, deletes the file, prints getWebhookInfo.
import { execSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const sh = (cmd, input) => spawnSync(cmd, { shell: true, input, encoding: 'utf8', stdio: [input ? 'pipe' : 'inherit', 'pipe', 'pipe'] });
const ls = sh('npx vercel env ls production');
if (!/TG_BOT_TOKEN/.test(ls.stdout + ls.stderr)) { console.log('Chua co TG_BOT_TOKEN tren Vercel (Production). Dung lai.'); process.exit(1); }
if (!/TG_WEBHOOK_SECRET/.test(ls.stdout + ls.stderr)) {
  const r = sh('npx vercel env add TG_WEBHOOK_SECRET production', randomBytes(32).toString('hex'));
  console.log(r.status === 0 ? 'Da them TG_WEBHOOK_SECRET.' : 'Loi khi them TG_WEBHOOK_SECRET.');
  if (r.status !== 0) process.exit(1);
} else console.log('TG_WEBHOOK_SECRET da co.');

console.log('Dang deploy...');
execSync('npx vercel --prod --yes', { stdio: 'inherit' });

const dir = mkdtempSync(path.join(tmpdir(), 'zb-'));
const f = path.join(dir, 'env');
try {
  sh(`npx vercel env pull "${f}" --environment=production --yes`);
  const env = Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m[1], m[2]]));
  if (!env.TG_BOT_TOKEN || !env.TG_WEBHOOK_SECRET) throw new Error('missing TG env after pull');
  execSync('node scripts/tg-setup.mjs', { stdio: 'inherit', env: { ...process.env, TG_BOT_TOKEN: env.TG_BOT_TOKEN, TG_WEBHOOK_SECRET: env.TG_WEBHOOK_SECRET } });
  const info = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/getWebhookInfo`).then((r) => r.json());
  const w = info.result || {};
  console.log(info.ok && w.url && !w.last_error_message ? `Webhook OK: ${w.url}` : `Webhook loi: ${w.last_error_message || info.description || 'chua dat'}`);
} finally { rmSync(dir, { recursive: true, force: true }); }

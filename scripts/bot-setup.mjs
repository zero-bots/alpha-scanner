// Bot setup, run by "Setup Alpha Bot.cmd". Never prints secrets.
// 1. Reads or creates the webhook secret in alpha\.setup-key (gitignored).
// 2. Adds it to Vercel Production as TG_WEBHOOK_SECRET if not there yet (piped, not shown). 3. Deploys.
// 4. Calls /api/tg-setup on the live site, which uses TG_BOT_TOKEN on the server.
import { execSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://alpha.zerobots.network';
const FILE = '.setup-key';
const sh = (cmd, input) => spawnSync(cmd, { shell: true, input, encoding: 'utf8', stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] });

const onVercel = () => { const r = sh('npx --yes vercel env ls production'); return /\bTG_WEBHOOK_SECRET\b/.test(r.stdout + r.stderr); };
const add = (key) => {
  const r = sh('npx --yes vercel env add TG_WEBHOOK_SECRET production', key);
  console.log(r.status === 0 ? 'Da them TG_WEBHOOK_SECRET vao Vercel.' : 'Loi khi them TG_WEBHOOK_SECRET: ' + (r.stderr || '').split('\n').filter(Boolean).pop());
  if (r.status !== 0) process.exit(1);
};
let key = existsSync(FILE) ? readFileSync(FILE, 'utf8').trim() : '';
if (!key) {
  key = randomBytes(32).toString('hex');
  writeFileSync(FILE, key);
  if (onVercel()) sh('npx --yes vercel env rm TG_WEBHOOK_SECRET production --yes'); // old value unknown here: replace it so both sides match
  add(key);
} else if (!onVercel()) add(key);
else console.log('TG_WEBHOOK_SECRET da co tren Vercel.');

console.log('Dang deploy...');
execSync('npx --yes vercel --prod --yes', { stdio: 'inherit' });

console.log('Dang cai dat bot tren server...');
const r = await fetch(`${SITE}/api/tg-setup`, { method: 'POST', headers: { 'x-setup-key': key } });
const j = await r.json().catch(() => ({ error: 'HTTP ' + r.status }));
if (j.error) { console.log('LOI: ' + j.error); process.exit(1); }
for (const x of j.results) console.log((x.ok ? 'OK   ' : 'LOI  ') + x.call + (x.error ? ' - ' + x.error : ''));
console.log(j.webhook.url && !j.webhook.lastError ? 'Webhook OK: ' + j.webhook.url : 'Webhook loi: ' + (j.webhook.lastError || 'chua dat'));
if (!j.ok) process.exit(1);

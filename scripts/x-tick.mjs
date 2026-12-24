// One tick of the @BNBAlphaRadar feed. Run by .github/workflows/x-tick.yml every 10 minutes.
// State lives in x/state.json (committed back by the workflow). X_POST_MODE=dry (default) never calls X:
// would-be posts are appended to x/outbox.md and the job summary. live needs X_API_KEY/SECRET + X_ACCESS_TOKEN/SECRET.
import fs from 'node:fs';
import * as P from '../lib/xposts.mjs';
import { tweet } from '../lib/xpost.mjs';
import { xLen } from '../lib/drop.mjs';

const SITE = process.env.SITE_URL || 'https://alpharadar.org';
const LIST = 'https://www.binance.com/bapi/defi/v1/public/wallet-direct/buw/wallet/cex/alpha/all/token/list';
const MODE = process.env.X_POST_MODE === 'live' ? 'live' : 'dry';
const CAP = +process.env.X_MAX_POSTS_PER_DAY || 8;
const STATE = 'x/state.json', OUT = 'x/outbox.md';
// Telegram channel sink: free, so it is live as soon as TG_CHANNEL is set, whatever X_POST_MODE says.
const TG_CHANNEL = process.env.TG_CHANNEL, TG_CAP = 12;
// a post is done once every active sink has it (shared dedupe keys: X in st.posted, Telegram in st.tg)
const done = (st, k, xOnly) => !!(st.posted || {})[k] && (xOnly || !TG_CHANNEL || !!(st.tg || {})[k]);
const getJ = (u) => fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) }).then((r) => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });

export async function plan(now, st, src) {
  const day = now.toISOString().slice(0, 10), h = now.getUTCHours(), posts = [];
  if (st.day !== day) { st.day = day; st.count = 0; st.tgCount = 0; }
  const list = await src.list(), scan = await src.scan();
  const bySym = new Map(scan.tokens.map((t) => [t.alphaId, t]));
  // 0. approved /drop posts: time-critical, so first. The bot already put them on Telegram, so X only
  for (const d of src.outbox ? await src.outbox() : []) posts.push({ ...d, xOnly: true });
  // 1. new listings (first run only seeds the known set)
  const ids = list.map((t) => t.alphaId).filter(Boolean);
  if (st.known) {
    const known = new Set(st.known), fresh = list.filter((t) => t.alphaId && !known.has(t.alphaId) && !t.offline);
    if (fresh.length > 3) posts.push({ key: 'new:' + fresh.map((t) => t.alphaId).join(','), text: P.newListingBatch(fresh), x: P.newListingBatch(fresh, { x: true }) });
    else for (const t of fresh) posts.push({ key: 'new:' + t.alphaId, sym: t.symbol, text: P.newListing(t, bySym.get(t.alphaId)) });
  }
  st.known = [...new Set([...(st.known || []), ...ids])];
  // 2. Top 6 at 02:00 UTC (09:00 Vietnam): daily, plus weekly on Monday and monthly on the 1st
  const top = scan.top5.map((id) => bySym.get(id)).filter(Boolean);
  if (h >= 2 && top.length) {
    posts.push({ key: 'daily:' + day, text: P.top5('daily', top), x: P.top5('daily', top, { x: true }) });
    if (now.getUTCDay() === 1) posts.push({ key: 'weekly:' + day, text: P.top5('weekly', top), x: P.top5('weekly', top, { x: true }) });
    if (now.getUTCDate() === 1) posts.push({ key: 'monthly:' + day, text: P.top5('monthly', top), x: P.top5('monthly', top, { x: true }) });
  }
  // 3. occasional, at most 2 a day: movers at 07:00 UTC, upcoming airdrops at 12:00 UTC
  if (h >= 7) { const m = P.movers(scan.tokens); if (m) posts.push({ key: 'movers:' + day, text: m, x: P.movers(scan.tokens, { x: true }) }); }
  if (h >= 12) { const up = (await src.drops()).upcoming || []; const u = P.upcoming(up); if (u) posts.push({ key: 'up:' + day, text: u, x: P.upcoming(up, { x: true }) }); }
  st.posted = st.posted || {};
  return posts.filter((p) => !done(st, p.key, p.xOnly));
}

// posts: text goes to Telegram; x is the X version when it differs. A failure here must not stop the other posts
const outbox = () => fetch(SITE + '/api/tg?xoutbox=1', { method: 'POST', headers: { 'x-cron-secret': process.env.TG_CRON_SECRET || '' }, signal: AbortSignal.timeout(30000) })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((j) => j.posts || []).catch((e) => { console.log('x outbox unavailable: ' + e.message); return []; });

async function main() {
  const now = new Date();
  const st = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
  const todo = await plan(now, st, { list: () => getJ(LIST).then((j) => j.data || []), scan: () => getJ(SITE + '/api/scan'), drops: () => getJ(SITE + '/api/airdrops'), outbox });
  const keys = { key: process.env.X_API_KEY, secret: process.env.X_API_SECRET, token: process.env.X_ACCESS_TOKEN, tokenSecret: process.env.X_ACCESS_SECRET };
  let log = '';
  st.tg = st.tg || {};
  for (const p of todo) {
    if (!p.xOnly && TG_CHANNEL && !st.tg[p.key] && (st.tgCount || 0) < TG_CAP) {
      const r = await fetch(SITE + '/api/tg-channel', { method: 'POST', headers: { 'content-type': 'application/json', 'x-cron-secret': process.env.TG_CRON_SECRET || '' },
        body: JSON.stringify({ chat: TG_CHANNEL, text: p.text, url: p.sym ? `${SITE}/t/${encodeURIComponent(p.sym)}` : SITE }) }).catch((e) => ({ ok: false, status: e.message }));
      if (r.ok) { st.tg[p.key] = now.toISOString(); st.tgCount = (st.tgCount || 0) + 1; log += `tg ${p.key}\n`; } else log += `tg failed ${r.status}: ${p.key}\n`;
    }
    if (st.posted[p.key]) continue;
    const text = p.x || p.text, bad = P.xProblem(text);
    if (bad) { log += `X skipped, ${bad}: ${p.key}\n`; continue; }
    if (st.count >= CAP) { log += `cap ${CAP}/day reached, kept for tomorrow: ${p.key}\n`; break; }
    if (MODE === 'live') {
      const r = await tweet(text, keys, fetch, p.poll);
      if (r.status === 429 || r.status === 402) { log += `X ${r.status}: stop this tick\n`; break; } // rate limit / out of credits: retry next tick
      if (!r.ok) { log += `X ${r.status} ${r.body}\n`; continue; }
    }
    st.posted[p.key] = now.toISOString(); st.count++;
    log += `--- ${MODE} ${p.key} (${xLen(text)} chars)\n${text}\n${p.poll ? `[poll: ${p.poll.options.join(' / ')}]\n` : ''}\n`;
  }
  // keep 60 days of post keys
  for (const m of [st.posted, st.tg]) for (const [k, t] of Object.entries(m)) if (now - new Date(t) > 60 * 864e5) delete m[k];
  fs.mkdirSync('x', { recursive: true });
  fs.writeFileSync(STATE, JSON.stringify(st) + '\n');
  if (log) {
    fs.appendFileSync(OUT, `\n## ${now.toISOString()}\n\n\`\`\`\n${log}\`\`\`\n`);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '```\n' + log + '```\n');
  }
  console.log(log || 'nothing to post');
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) main().catch((e) => { console.error(e.message); process.exit(1); });

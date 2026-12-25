// Plain Node host (Render free, Singapore) for alpharadar.org: static files from dist/ (node scripts/dist.mjs)
// plus /api/* and /c/* through the same Vercel-style handlers (netlify/functions/api.mjs). No CDN in front on Render free,
// so public s-maxage / stale-while-revalidate responses are cached here in memory, as Vercel's edge did.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import api from './netlify/functions/api.mjs';

const ROOT = join(import.meta.dirname, 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.xml': 'application/xml', '.pdf': 'application/pdf' };

// shortcut: in-memory cache, lost on restart and per instance; fine for one free instance
const cache = new Map();
export function ttl(cc) {
  if (!/public/.test(cc || '')) return null;
  const s = /s-maxage=(\d+)/.exec(cc), w = /stale-while-revalidate=(\d+)/.exec(cc);
  return s ? { fresh: +s[1] * 1000, stale: (w ? +w[1] : 0) * 1000 } : null;
}
async function fill(key, request) {
  const r = await api(request), body = Buffer.from(await r.arrayBuffer()), t = ttl(r.headers.get('cache-control'));
  const e = { status: r.status, headers: [...r.headers], body, at: Date.now(), t };
  if (t && r.status === 200) { cache.set(key, e); if (cache.size > 2000) cache.delete(cache.keys().next().value); }
  return e;
}
const pending = new Map();
export async function apiCached(request) {
  const key = request.url;
  if (request.method !== 'GET') return fill(null, request);
  const e = cache.get(key), age = e && Date.now() - e.at;
  if (e && age < e.t.fresh) return e;
  if (e && age < e.t.fresh + e.t.stale) { if (!pending.has(key)) pending.set(key, fill(key, request).catch(() => {}).finally(() => pending.delete(key))); return e; }
  if (!pending.has(key)) pending.set(key, fill(key, request).finally(() => pending.delete(key))); // one upstream run per key
  return pending.get(key);
}

// data/*.json is rewritten daily by the GitHub jobs (snap, cexflow) on main; the VPS copy is not a git checkout, so read
// those files from GitHub (10 min cache) and fall back to the local copy when GitHub is unreachable.
export const RAW = 'https://raw.githubusercontent.com/zero-bots/alpha-scanner/main';
const dataCache = new Map();
export async function fresh(path, f = fetch) {
  const e = dataCache.get(path);
  if (e && Date.now() - e.at < 600000) return e.body;
  try {
    const r = await f(RAW + path, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return r.status === 404 ? null : e?.body ?? null;
    const body = Buffer.from(await r.arrayBuffer());
    dataCache.set(path, { body, at: Date.now() });
    return body;
  } catch { return e?.body ?? null; }
}

async function file(pathname) {
  let p = normalize(decodeURIComponent(pathname)).replace(/^([\\/])+/, '');
  if (p.startsWith('..')) return null;
  const tries = [p, p + '.html', join(p, 'index.html')];
  if (p === '' || p === '.') tries.unshift('index.html');
  if (/^(t[\\/].+|compare|tge)$/.test(p)) tries.unshift('index.html'); // vercel.json rewrites
  for (const t of tries) { const f = join(ROOT, t); try { if ((await stat(f)).isFile()) return f; } catch { /* next */ } }
  return null;
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `https://${req.headers.host || 'alpharadar.org'}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/c/')) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const request = new Request(u, { method: req.method, headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'), body: chunks.length && !/^(GET|HEAD)$/.test(req.method) ? Buffer.concat(chunks) : undefined });
      const e = await apiCached(request);
      for (const [k, v] of e.headers) if (k !== 'content-length' && k !== 'content-encoding') res.setHeader(k, v);
      res.writeHead(e.status); return res.end(e.body);
    }
    if (/^\/data\/[\w./-]+\.json$/.test(u.pathname) && !u.pathname.includes('..')) {
      const d = await fresh(u.pathname);
      if (d) { res.writeHead(200, { 'content-type': TYPES['.json'], 'cache-control': 'public, max-age=300' }); return res.end(d); }
    }
    const f = await file(u.pathname);
    if (!f) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': TYPES[extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': /\.html$/.test(f) ? 'public, max-age=0, must-revalidate' : 'public, max-age=3600' });
    res.end(req.method === 'HEAD' ? undefined : await readFile(f));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'server error' }));
  }
});
// Telegram alerts from this process every 10 minutes on the clock: GitHub's schedule really ran 35-75 minutes apart (12/2026).
const STEP = 300000, ALERT_STEP = 600000;
export const nextTick = (now, step = STEP) => (Math.floor(now / step) + 1) * step;
export function alertTimer(env, call = api) {
  if (!env.TG_BOT_TOKEN || !env.TG_WEBHOOK_SECRET || !env.ALPHA_DATA_TOKEN || env.TG_ALERT_TIMER === 'off') return null;
  let busy = false, id;
  const run = async () => {
    if (busy) return; // never overlap a slow tick
    busy = true;
    try {
      const r = await call(new Request('https://alpharadar.org/api/tg-alerts', { method: 'POST', headers: { 'x-cron-secret': env.TG_WEBHOOK_SECRET } }));
      if (r.status !== 200) console.error('alert tick', r.status);
    } catch (e) { console.error('alert tick', e.message); } finally { busy = false; }
  };
  const plan = () => { const at = nextTick(Date.now(), ALERT_STEP); id = setTimeout(() => { run(); plan(); }, at - Date.now() + 1000); };
  plan();
  return { run, stop: () => clearTimeout(id) };
}
// Scheduled posts (lib/autopost.mjs), on the same 5-minute clock: 20:00, 20:05, 22:00 Vietnam time, new tokens, airdrops and their claim reminders
export function postTimer(env, load = () => import('./lib/autopost.mjs')) {
  if (!env.TG_BOT_TOKEN || !env.ALPHA_DATA_TOKEN || env.AUTOPOST_TIMER === 'off') return null;
  let busy = false, id;
  const run = async (at) => {
    if (busy) return;
    busy = true;
    try { await (await load()).tick(at); } catch (e) { console.error('autopost tick', e.message); } finally { busy = false; }
  };
  const plan = () => { const at = nextTick(Date.now()); id = setTimeout(() => { run(at); plan(); }, at - Date.now() + 1500); };
  plan();
  return { run, stop: () => clearTimeout(id) };
}
// listen only when PORT is set (pm2/Render set it; tests import ttl without a server). pm2 hides argv[1], so no main-module check
if (process.env.PORT) server.listen(process.env.PORT || 10000, () => { console.log('alpha listening on', process.env.PORT || 10000); alertTimer(process.env); postTimer(process.env); });
export default server;

// Netlify host (Vercel team paused 2026-12-17): one function serves every /api/* route and /c/:sym with the unchanged
// Vercel-style handlers in api/*.js, through a small req/res shim. Same URLs and the same rewrites as vercel.json.
import admin from '../../api/admin.js';
import ai from '../../api/ai.js';
import airdrops from '../../api/airdrops.js';
import ask from '../../api/ask.js';
import c from '../../api/c.js';
import holders from '../../api/holders.js';
import icon from '../../api/icon.js';
import list from '../../api/list.js';
import risk from '../../api/risk.js';
import scan from '../../api/scan.js';
import tg from '../../api/tg.js';
import { GET as og } from '../../api/og.js';

const H = { admin, ai, airdrops, ask, c, holders, icon, list, risk, scan, tg };
// vercel.json rewrites
const ALIAS = { health: ['list', { health: '1' }], cgmc: ['list', { cgmc: '1' }], news: ['list', { news: '1' }], 'tg-channel': ['tg', { channel: '1' }], 'tg-alerts': ['tg', { alerts: '1' }], 'tg-setup': ['tg', { setup: '1' }] };

export function route(pathname) {
  if (pathname.startsWith('/c/')) return ['c', { t: decodeURIComponent(pathname.slice(3).split('/')[0]) }];
  const n = pathname.split('/')[2] || '';
  return ALIAS[n] || [n, {}];
}

// Vercel's Node req/res, just the parts api/*.js use: query, body, headers, method; status().json/send/end, setHeader
export async function run(fn, request, extra) {
  const u = new URL(request.url), headers = Object.fromEntries([...request.headers].map(([k, v]) => [k.toLowerCase(), v]));
  headers.host = headers.host || u.host;
  let body;
  if (request.method === 'POST') { const t = await request.text(); try { body = JSON.parse(t); } catch { body = t; } }
  const req = { method: request.method, url: u.pathname + u.search, query: { ...Object.fromEntries(u.searchParams), ...extra }, headers, body };
  return new Promise((done, fail) => {
    const out = new Headers(); let code = 200, sent = false;
    const finish = (b) => { if (!sent) { sent = true; done(new Response(b ?? null, { status: code, headers: out })); } };
    const res = {
      status(s) { code = s; return res; },
      setHeader(k, v) { out.set(k, String(v)); return res; },
      getHeader(k) { return out.get(k); },
      json(o) { if (!out.has('content-type')) out.set('content-type', 'application/json; charset=utf-8'); finish(JSON.stringify(o)); return res; },
      send(b) { if (typeof b === 'object' && b !== null && !(b instanceof Uint8Array) && !(b instanceof ArrayBuffer)) return res.json(b); finish(b); return res; },
      end(b) { finish(b); return res; },
      redirect(a, b) { const [s, l] = typeof a === 'number' ? [a, b] : [302, a]; code = s; out.set('location', l); finish(); return res; },
    };
    Promise.resolve(fn(req, res)).then(() => finish(), (e) => { if (!sent) { code = 500; finish(JSON.stringify({ error: String(e && e.message || e) })); } else fail(e); });
  });
}

// Netlify's CDN: mirror s-maxage into Netlify-CDN-Cache-Control (durable = one shared cache for all edges), so a function runs
// once per cache window instead of once per visitor
export function cdn(r) {
  const cc = r.headers.get('cache-control') || '';
  if (/s-maxage=\d+/.test(cc) && /public/.test(cc) && !r.headers.has('netlify-cdn-cache-control')) {
    const h = new Headers(r.headers); h.set('netlify-cdn-cache-control', cc.replace(/\s*max-age=\d+,?/, '').replace(/s-maxage/, 'max-age') + ', durable');
    return new Response(r.body, { status: r.status, headers: h });
  }
  return r;
}

export default async (request) => {
  const [name, extra] = route(new URL(request.url).pathname);
  if (name === 'og') return cdn(await og(request));
  const fn = H[name];
  if (!fn) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
  return cdn(await run(fn, request, extra));
};

export const config = { path: ['/api/*', '/c/*'] };

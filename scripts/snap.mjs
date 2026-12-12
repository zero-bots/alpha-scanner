// Run daily by .github/workflows/snap.yml: writes data/hist/<day>.json and updates data/hist/series.json.
import { readFile, writeFile } from 'node:fs/promises';
import { compact, addSeries, mktTotals } from '../lib/snap.mjs';
const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network';
const scan = await fetch(SITE + '/api/scan', { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(60000) }).then((r) => { if (!r.ok) throw new Error('scan ' + r.status); return r.json(); });
const day = new Date().toISOString().slice(0, 10), rows = compact(scan);
if (rows.length < 20) throw new Error('scan too small: ' + rows.length);
await writeFile(`data/hist/${day}.json`, JSON.stringify({ day, at: scan.generatedAt || Date.now(), rows }));
const read = (f, d) => readFile(f, 'utf8').then(JSON.parse).catch(() => d);
const idx = await read('data/hist/index.json', { days: [] });
idx.days = [...new Set([...idx.days, day])].sort().slice(-400);
// u11: whole-market totals (all Alpha chains) so the home page can show the change since this snapshot
const lst = await fetch(SITE + '/api/list', { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(60000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
if (lst && Array.isArray(lst.tokens) && lst.tokens.length > 50) { idx.mkt = { ...(idx.mkt || {}), [day]: mktTotals(lst.tokens) }; idx.mkt = Object.fromEntries(Object.entries(idx.mkt).sort().slice(-60)); }
await writeFile('data/hist/index.json', JSON.stringify(idx));
await writeFile('data/hist/series.json', JSON.stringify(addSeries(await read('data/hist/series.json', {}), day, rows)));
console.log('snapshot', day, rows.length);
const drops = await fetch(SITE + '/api/airdrops', { signal: AbortSignal.timeout(90000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
if (drops && !drops.stale && Array.isArray(drops.rows) && drops.rows.length) { await writeFile('data/airdrops.json', JSON.stringify(drops)); console.log('airdrops', drops.rows.length); }

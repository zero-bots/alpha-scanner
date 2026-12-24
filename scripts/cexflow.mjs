// Supply moved to exchanges (last 24 h, BSC): node scripts/cexflow.mjs → data/cexflow.json. Run by .github/workflows/cexflow.yml every 30 min.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { run, makeRpc, wallets } from '../lib/cexflow.mjs';

const OUT = new URL('../data/cexflow.json', import.meta.url);
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
const list = await (await fetch('https://alpha.zerobots.network/api/list', { signal: AbortSignal.timeout(30000) })).json();
if (!list || !Array.isArray(list.tokens) || !list.tokens.length) throw new Error('no token list');
const t0 = Date.now();
let r;
try { r = await run({ prev, tokens: list.tokens, rpc: makeRpc(), W: wallets() }); }
catch (e) { console.warn(`::warning::cexflow skipped this run, last data kept: ${e.message}`); process.exit(0); } // RPC trouble: keep data/cexflow.json, no failure e-mail
if (r.skipped) console.warn(`::warning::${r.skipped} block span(s) no longer served by the RPC nodes, skipped; ${r.hours} h of 24 covered`);
writeFileSync(OUT, JSON.stringify(r));
const top = Object.values(r.tokens).sort((a, b) => b.pct - a.pct).slice(0, 5).map((x) => `${x.sym} ${x.pct}%`).join(', ');
console.log(`blocks ${r.fromBlock}-${r.toBlock}, ${r.calls} calls, ${r.scanned} BSC tokens, ${Object.keys(r.tokens).length} with inflow, ${Math.round((Date.now() - t0) / 1000)} s. Top: ${top}`);

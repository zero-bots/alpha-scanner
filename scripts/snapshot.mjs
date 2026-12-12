import { writeFile, mkdir } from 'node:fs/promises';
import { scan } from '../lib/scan.mjs';
const d = await scan(fetch, { concurrency: 8 });
await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(new URL('../data/snapshot.json', import.meta.url), JSON.stringify(d));
console.log('tokens', d.tokens.length, 'full', d.counts.full, 'took', d.tookMs, 'ms', 'status', JSON.stringify(d.status));
console.log(d.tokens.slice(0, 15).map((t) => `${t.symbol} ${t.score}/10 mc=${(t.mc/1e6).toFixed(1)}M vol/mc=${Math.round((t.volToMc||0)*100)}% pumps=${t.hist?t.hist.pumps.length:'?'} ${t.histSrc}`).join('\n'));

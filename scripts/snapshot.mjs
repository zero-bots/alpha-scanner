import { writeFile, mkdir } from 'node:fs/promises';
import { scan } from '../lib/scan.mjs';
const d = await scan(fetch, { concurrency: 8 });
await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(new URL('../data/snapshot.json', import.meta.url), JSON.stringify(d));
console.log('tokens', d.tokens.length, 'full', d.counts.full, 'took', d.tookMs, 'ms', 'status', JSON.stringify(d.status));
console.log(d.top5.join(" "));console.log(d.tokens.slice(0, 12).map((t) => `${t.symbol} ${t.score}+${t.strictScore}=${t.total}/20 pot=${t.pot.s} mc=${(t.mc/1e6).toFixed(1)}M oi=${t.oiUsd?(t.oiUsd/1e6).toFixed(1):"?"}M ls=${t.lsRatio} fr=${t.funding} ${t.strict.map(c=>c.s[0]).join("")}`).join("\n"));

// AI notes for the Top 6 (EN + VI) from Claude. Env: ANTHROPIC_API_KEY. Without it: { ai: false } and the page shows rule-based text.
import Anthropic from '@anthropic-ai/sdk';
const AKEY = process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KE; // the Vercel variable may be named ANTHROPIC_API_KE

const SITE = process.env.SITE_URL || 'https://alpha.zerobots.network';
const MAX_PER_DAY = 30;
// shortcut: per-instance counter (the CDN cache below is the real limiter); use a KV store for a hard global cap.
let day = '', calls = 0;

const schema = {
  type: 'object', additionalProperties: false, required: ['coins'],
  properties: { coins: { type: 'array', items: {
    type: 'object', additionalProperties: false, required: ['symbol', 'en', 'vi'],
    properties: { symbol: { type: 'string' }, en: { type: 'string' }, vi: { type: 'string' } },
  } } },
};

const SYSTEM = `You write short research notes for ZeroBots Alpha Radar, a Binance Alpha screener.
For each coin you get its screening data as JSON. Write 3–4 sentences in English ("en") and the same meaning in natural Vietnamese ("vi"):
why it fits the screen, the main risks, and what would invalidate the setup.
Use only the numbers given. Never promise or predict a pump or a price. End each note with "Not financial advice." / "Không phải lời khuyên đầu tư."`;

export const compact = (t) => ({
  symbol: t.symbol, chain: t.chain, mcUsd: t.mc, core10: t.score, strict10: t.strictScore, total20: t.total,
  failed: [...Object.entries(t.checks).filter(([, c]) => c.s !== 'pass').map(([k]) => k), ...t.strict.map((c, i) => c.s !== 'pass' ? 'S' + (i + 1) : null).filter(Boolean)],
  potential: t.pot, pumps: t.hist ? t.hist.pumps.length : null, dumps: t.hist ? t.hist.dumps.length : null,
  holders: t.holders, top10Pct: t.top10, oiUsd: t.oiUsd, fundingRate: t.funding, longShort: t.lsRatio,
  ch7Pct: t.hist ? t.hist.ch7 : null, ch30Pct: t.hist ? t.hist.ch30 : null, belowAthPct: t.hist ? -t.hist.fromAth : null,
  volToMc: t.volToMc, liquidityUsd: t.liquidity,
});

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (!AKEY) { res.setHeader('Cache-Control', 'public, s-maxage=600'); return res.status(200).json({ ai: false }); }
  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) { day = today; calls = 0; }
  if (calls >= MAX_PER_DAY) { res.setHeader('Cache-Control', 'public, s-maxage=600'); return res.status(200).json({ ai: false, reason: 'daily cap' }); }
  try {
    const d = await fetch(SITE + '/api/scan').then((r) => r.json());
    const top = (d.top5 || []).map((id) => d.tokens.find((t) => t.alphaId === id)).filter(Boolean);
    calls++;
    const client = new Anthropic({ apiKey: AKEY });
    const r = await client.messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 8000, // room for thinking + EN and VI notes for 5 coins
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      system: SYSTEM,
      messages: [{ role: 'user', content: JSON.stringify(top.map(compact)) }],
    });
    if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Error('stop: ' + r.stop_reason);
    const text = r.content.find((b) => b.type === 'text');
    const out = JSON.parse(text.text);
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ ai: true, model: 'claude-haiku-5-5', updatedAt: new Date().toISOString(), coins: out.coins });
  } catch (e) {
    console.error('ai', e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e.message);
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    return res.status(200).json({ ai: false, reason: 'error' });
  }
}

// "Ask" box: turns a plain-language request ("under 50M, OI rising, not pumped") into a screener filter.
// Claude only picks values for the whitelisted keys below; clean() re-checks every value before it is returned.
import Anthropic from '@anthropic-ai/sdk';
const AKEY = process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KE; // the Vercel variable may be named ANTHROPIC_API_KE

export const NUM = {
  mcMin: 'market cap at least, $M', mcMax: 'market cap at most, $M', vmMin: '24h volume / MC at least, %',
  t10Min: 'top 10 wallets hold at least, %', athMin: 'at least this % below all-time high', pMax: 'past pumps at most (count)',
  ageMin: 'days of price history at least', holdMin: 'holders at least', potMin: 'potential score at least (0-100)',
  devMax: 'dev wallet holds at most, %', bsMax: 'bundler + sniper hold at most, %', fundMax: 'funding rate at most, % per interval',
  oi3Min: 'open interest change over 3 days at least, %', likeMin: 'similarity to past big pumps at least (0-100)', mcRankMax: 'market-cap rank at most',
};
export const SCREENS = ['liqBig', 'liqSmall', 'thin', 'deep', 'anom', 'newA', 'newF', 'tge', 'squeeze', 'whale', 'dist', 'float', 'traded', 'smart', 'g1', 'l1', 'g24', 'l24', 'g7', 'l7', 'never', 'top5'];
export const SORTS = ['total', 'score', 'strict', 'pot', 'vm', 'oi', 'fund', 'mcA', 'mcD', 'ch', 'ch7', 'ch30', 'ath', 'rec', 'new', 'vol', 't10', 'mcr', 'oi1', 'oi3', 'like', 'liq'];
// Optional plain-typed fields (no nullable unions: the API caps union-typed parameters at 16).
const schema = {
  type: 'object', additionalProperties: false, required: ['note'],
  properties: {
    ...Object.fromEntries(Object.keys(NUM).map((k) => [k, { type: 'number' }])),
    min: { type: 'integer' }, np: { type: 'boolean' }, chain: { type: 'string' }, scr: { type: 'string' }, sort: { type: 'string' }, asc: { type: 'boolean' },
    note: { type: 'string' },
  },
};
const SYSTEM = `You turn a user's request into a filter for a Binance Alpha crypto screener. Set only the fields the request asks for and leave out every other field.
Numeric filters (leave out = off):\n${Object.entries(NUM).map(([k, d]) => `- ${k}: ${d}`).join('\n')}
- min: total score at least (0-20). np: true = exclude coins that pumped then crashed. chain: "BSC", "Ethereum", "Solana" or "Base".
- scr: one preset screen: liqBig liqSmall (biggest/smallest liquidity), thin (liquidity <2% of MC), deep (>10%), anom (anomalies),
  newA (new on Alpha <7d), newF (new on Futures <30d), tge, squeeze (negative funding + OI rising), whale (top10 >80%), dist (top10 <40%),
  float (low circulating supply), traded (most futures volume vs MC), smart (smart money holds), g1/l1 g24/l24 g7/l7 (gainers/losers 1h/24h/7d), never (never pumped), top5.
- sort: one of ${SORTS.join(' ')} ; asc true for ascending.
"OI rising" = oi3Min 0. "under 50M" = mcMax 50. "not pumped" = np true.
note: one short sentence, in the user's language, saying what you applied. Never give investment advice.`;

export function clean(o) {
  const f = {};
  for (const k of Object.keys(NUM)) if (typeof o[k] === 'number' && isFinite(o[k])) f[k] = o[k];
  if (Number.isInteger(o.min) && o.min >= 0 && o.min <= 20) f.min = o.min;
  if (o.np === true) f.np = 1;
  if (['BSC', 'Ethereum', 'Solana', 'Base'].includes(o.chain)) f.chain = o.chain;
  if (SCREENS.includes(o.scr)) f.scr = o.scr;
  if (SORTS.includes(o.sort)) { f.sort = o.sort; if (o.asc === true) f.asc = 1; }
  return f;
}

// shortcut: per-instance memory; a KV store would make the cache and the 20/day limit global.
const cache = new Map(), hits = new Map();
let day = '';
const LIMIT = 20;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const q = String((req.body && req.body.q) || (req.query && req.query.q) || '').trim().slice(0, 200);
  if (q.length < 2) return res.status(400).json({ error: 'empty' });
  if (!AKEY) return res.status(200).json({ ai: false });
  const key = q.toLowerCase().replace(/\s+/g, ' ');
  if (cache.has(key)) return res.status(200).json(cache.get(key));
  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) { day = today; hits.clear(); }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const n = (hits.get(ip) || 0) + 1;
  if (n > LIMIT) return res.status(429).json({ error: 'limit' });
  hits.set(ip, n);
  try {
    const r = await new Anthropic({ apiKey: AKEY }).messages.create({
      model: 'claude-haiku-5-5', max_tokens: 3000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      system: SYSTEM, messages: [{ role: 'user', content: q }],
    });
    if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Error('stop: ' + r.stop_reason);
    const o = JSON.parse(r.content.find((b) => b.type === 'text').text);
    const out = { ai: true, f: clean(o), note: String(o.note || '').slice(0, 200) };
    if (cache.size > 500) cache.clear();
    cache.set(key, out);
    return res.status(200).json(out);
  } catch (e) {
    console.error('ask', e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e.message);
    return res.status(200).json({ ai: false, error: 'failed' });
  }
}

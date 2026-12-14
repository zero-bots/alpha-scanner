// Saved screener filters for the Telegram bot. The web page encodes its filter into a /start payload
// (Telegram allows 64 chars of [A-Za-z0-9_-]): "f-" + segments joined by "_", each a key letter + number
// ("p" = decimal point, "m" = minus), "s" = no pump-and-crash, "t"/"u" + digits = must-pass core/strict criteria.
// pass() mirrors the numeric part of the web page's pass() in index.html: change both together.
import { pumpedBefore } from './scan.mjs';

export const FKEYS = { a: 'min', b: 'mcMin', c: 'mcMax', d: 'vmMin', e: 't10Min', f: 'athMin', g: 'pMax', h: 'ageMin', i: 'holdMin', j: 'potMin', k: 'devMax', l: 'bsMax', n: 'fundMax', o: 'oi3Min', q: 'likeMin', r: 'mcRankMax' };
const num = (s) => +s.replace(/p/g, '.').replace(/^m/, '-');

export function decode(code) {
  if (!/^[a-z0-9_]{1,62}$/.test(code || '')) return null;
  const F = { must: [], smust: [] };
  for (const seg of code.split('_')) {
    const k = seg[0], v = seg.slice(1);
    if (k === 's' && !v) F.np = 1;
    else if ((k === 't' || k === 'u') && /^\d{1,10}$/.test(v)) F[k === 't' ? 'must' : 'smust'] = [...new Set([...v].map(Number))];
    else if (FKEYS[k] && /^m?\d+(p\d+)?$/.test(v) && isFinite(num(v))) F[FKEYS[k]] = num(v);
    else return null;
  }
  return F;
}

export function pass(t, F) {
  const h = t.hist, mc = (t.mc || 0) / 1e6, H = t.hold || {};
  if (F.min != null && (t.total || 0) < F.min) return false;
  if (F.np && pumpedBefore(t) !== false) return false;
  for (const k of F.must) if (!t.checks || t.checks['c' + (k + 1)].s !== 'pass') return false;
  for (const k of F.smust) if (!t.strict || !t.strict[k] || t.strict[k].s !== 'pass') return false;
  if (F.mcMin != null && mc < F.mcMin) return false;
  if (F.mcMax != null && mc > F.mcMax) return false;
  if (F.vmMin != null && (t.volToMc || 0) * 100 < F.vmMin) return false;
  if (F.t10Min != null && (t.top10 == null || t.top10 <= F.t10Min)) return false;
  if (F.athMin != null && (!h || -h.fromAth < F.athMin)) return false;
  if (F.pMax != null && (!h || h.pumps.length > F.pMax)) return false;
  if (F.ageMin != null && (!h || h.days < F.ageMin)) return false;
  if (F.holdMin != null && (t.holders == null || t.holders < F.holdMin)) return false;
  if (F.potMin != null && (!t.pot || t.pot.s < F.potMin)) return false;
  if (F.devMax != null && (H.devHoldingPercent == null || H.devHoldingPercent > F.devMax)) return false;
  if (F.bsMax != null && ((H.bundlerHoldingPercent == null && H.sniperHoldingPercent == null) || (H.bundlerHoldingPercent || 0) + (H.sniperHoldingPercent || 0) > F.bsMax)) return false;
  if (F.fundMax != null && (t.funding == null || t.funding * 100 > F.fundMax)) return false;
  if (F.oi3Min != null && (t.oiCh3d == null || t.oiCh3d < F.oi3Min)) return false;
  if (F.likeMin != null && (!t.like || t.like.score < F.likeMin)) return false;
  if (F.mcRankMax != null && (!t.mcRank || t.mcRank > F.mcRankMax)) return false;
  return true;
}

// short readable form for bot messages, e.g. "MC ≤ 50M · Top 10 > 90%"
const LB = { min: ['Score ≥ ', '/20'], mcMin: ['MC ≥ $', 'M'], mcMax: ['MC ≤ $', 'M'], vmMin: ['Vol/MC ≥ ', '%'], t10Min: ['Top 10 > ', '%'], athMin: ['≥ ', '% under ATH'], pMax: ['Pumps ≤ ', ''], ageMin: ['Age ≥ ', 'd'], holdMin: ['Holders ≥ ', ''], potMin: ['Potential ≥ ', ''], devMax: ['Dev ≤ ', '%'], bsMax: ['Bundlers+snipers ≤ ', '%'], fundMax: ['Funding ≤ ', '%'], oi3Min: ['OI 3d ≥ ', '%'], likeMin: ['Looks-like ≥ ', ''], mcRankMax: ['MC rank ≤ #', ''] };
export function label(F) {
  const o = Object.entries(LB).filter(([k]) => F[k] != null).map(([k, [a, b]]) => a + F[k] + b);
  if (F.np) o.push('no pump-and-crash');
  if (F.must.length) o.push('core ' + F.must.map((k) => k + 1).join(','));
  if (F.smust.length) o.push('strict S' + F.smust.map((k) => k + 1).join(',S'));
  return o.join(' · ') || 'all coins';
}
